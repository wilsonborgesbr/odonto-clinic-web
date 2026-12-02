import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { normalizeEmail, onlyDigits } from '../../lib/utils';
import { clinicaDisponivelQuery, useClinicaDisponivel } from '../../services/authService';
import {
  CAMPOS,
  DO_SERVIDOR,
  MSG_CODIGO_OCUPADO,
  VALORES_INICIAIS,
  ehCodigoEmUso,
  erroFormatoCodigo,
  limpaCodigo,
  regra,
  resumoDe,
  sugereCodigo,
} from './validacaoRegistro';
import type { Campo, Erros, EstadoCodigo, Valores } from './validacaoRegistro';

export type Enviando = 'verificando' | 'criando' | null;

/** Estado e regras do formulário de cadastro: validação por campo, checagem ao vivo do código e envio. */
export const useFormRegistro = () => {
  const { registerClinica } = useAuth();
  const qc = useQueryClient();
  const [v, setV] = useState<Valores>(VALORES_INICIAIS);
  const [erros, setErros] = useState<Erros>({});
  const [resumo, setResumo] = useState('');
  const [codigoEditado, setCodigoEditado] = useState(false);
  const [codigoConsulta, setCodigoConsulta] = useState<string | null>(null);
  /** Código que o servidor recusou (outra pessoa o pegou entre a checagem e o envio, ou a checagem não respondeu). */
  const [codigoRecusado, setCodigoRecusado] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<Enviando>(null);
  const [criada, setCriada] = useState<{ email: string; codigo: string } | null>(null);
  const refs = useRef<Partial<Record<Campo, HTMLInputElement | null>>>({});

  // Consulta o código 500 ms depois da última tecla, só quando o formato já está certo
  const formatoOk = !erroFormatoCodigo(v.codigo);
  useEffect(() => {
    if (!formatoOk) {
      setCodigoConsulta(null);
      return;
    }
    const t = window.setTimeout(() => setCodigoConsulta(v.codigo), 500);
    return () => window.clearTimeout(t);
  }, [v.codigo, formatoOk]);
  const disponivelQ = useClinicaDisponivel(formatoOk ? codigoConsulta : null);

  const estadoCodigo: EstadoCodigo = !formatoOk
    ? 'vazio'
    : v.codigo === codigoRecusado
      ? 'ocupado'
      : codigoConsulta !== v.codigo || disponivelQ.isFetching
        ? 'verificando'
        : disponivelQ.data
          ? disponivelQ.data.disponivel
            ? 'livre'
            : 'ocupado'
          : disponivelQ.isError
            ? 'desconhecido'
            : 'verificando';

  const erroDe = (campo: Campo) =>
    campo === 'codigo' && !erros.codigo && estadoCodigo === 'ocupado' ? MSG_CODIGO_OCUPADO : erros[campo];

  const valida = (campo: Campo, valores: Valores) =>
    setErros((e) => ({ ...e, [campo]: regra(campo, valores) || undefined }));

  const muda = (campo: Campo, valor: string) => {
    const novos = { ...v, [campo]: valor };
    setV(novos);
    // Enquanto corrige, o erro some assim que o campo fica certo
    if (erros[campo]) valida(campo, novos);
    if (campo === 'senha' && novos.senha2 && erros.senha2) valida('senha2', novos);
  };

  const sai = (campo: Campo) => {
    // Ao sair do campo, só reclama se a pessoa já digitou algo
    if (v[campo]) valida(campo, v);
    if (campo === 'senha' && v.senha2) valida('senha2', v);
    // Ao sair do nome da clínica, sugere o código (só se a pessoa ainda não escreveu um)
    if (campo === 'clinica' && v.clinica.trim() && !codigoEditado) {
      const sugestao = sugereCodigo(v.clinica.trim());
      if (sugestao !== v.codigo) {
        setV((atual) => ({ ...atual, codigo: sugestao }));
        setErros((e) => ({ ...e, codigo: undefined }));
      }
    }
  };

  const mudaCodigo = (el: HTMLInputElement) => {
    const bruto = el.value;
    const pos = limpaCodigo(bruto.slice(0, el.selectionStart ?? bruto.length)).length;
    const novo = limpaCodigo(bruto);
    setCodigoEditado(novo !== '');
    muda('codigo', novo);
    if (novo !== bruto) requestAnimationFrame(() => el.setSelectionRange(pos, pos));
  };

  const confere = (): boolean => {
    const novos: Erros = {};
    for (const c of CAMPOS) {
      const msg = regra(c, v) || (c === 'codigo' && estadoCodigo === 'ocupado' ? MSG_CODIGO_OCUPADO : '');
      if (msg) novos[c] = msg;
    }
    setErros(novos);
    const ruins = CAMPOS.filter((c) => novos[c]);
    if (ruins.length) {
      setResumo(resumoDe(ruins.length));
      refs.current[ruins[0]]?.focus();
      return false;
    }
    setResumo('');
    return true;
  };

  const marcaCodigoOcupado = () => {
    setCodigoRecusado(v.codigo);
    setErros((e) => ({ ...e, codigo: MSG_CODIGO_OCUPADO }));
    setResumo(resumoDe(1));
    refs.current.codigo?.focus();
  };

  /** Erro do servidor: por campo quando ele diz qual; código duplicado pelo texto; o resto vai para o resumo. */
  const mostraErroDoServidor = (err: unknown) => {
    if (!(err instanceof ApiError)) {
      setResumo('Não foi possível criar a conta. Tente novamente.');
      return;
    }
    const doForm: Erros = {};
    const outros: string[] = [];
    for (const [chave, msg] of Object.entries(err.fieldErrors())) {
      const campo = DO_SERVIDOR[chave];
      if (campo) doForm[campo] = msg;
      else outros.push(msg);
    }
    const comErro = CAMPOS.filter((c) => doForm[c]);
    if (comErro.length) {
      setErros((atual) => ({ ...atual, ...doForm }));
      if (doForm.codigo) setCodigoRecusado(v.codigo);
      refs.current[comErro[0]]?.focus();
      setResumo(outros.join(' ') || resumoDe(comErro.length));
      return;
    }
    if (err.status === 400 && ehCodigoEmUso(err.friendlyMessage())) {
      marcaCodigoOcupado();
      return;
    }
    setResumo(err.friendlyMessage());
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando || !confere()) return;
    // Enviou antes de a checagem terminar: espera o resultado. Se ela falhar, o backend confere no envio.
    if (estadoCodigo !== 'livre') {
      setEnviando('verificando');
      try {
        const r = await qc.fetchQuery(clinicaDisponivelQuery(v.codigo));
        if (!r.disponivel) {
          setEnviando(null);
          marcaCodigoOcupado();
          return;
        }
      } catch {
        /* sem a checagem: segue, e o servidor responde no envio */
      }
    }
    setEnviando('criando');
    try {
      await registerClinica({
        clinicaCodigo: v.codigo,
        clinicaNome: v.clinica.trim(),
        adminNome: v.nome.trim(),
        adminEmail: normalizeEmail(v.email),
        adminPassword: v.senha,
        telefone: onlyDigits(v.whatsapp),
      });
      setCriada({ email: normalizeEmail(v.email), codigo: v.codigo });
    } catch (err) {
      setEnviando(null);
      mostraErroDoServidor(err);
    }
  };

  const registrar = (campo: Campo) => (el: HTMLInputElement | null) => {
    refs.current[campo] = el;
  };

  return { v, erroDe, estadoCodigo, resumo, enviando, criada, muda, mudaCodigo, sai, enviar, registrar };
};

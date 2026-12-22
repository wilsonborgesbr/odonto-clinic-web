import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { rotaPagamento } from '../../lib/assinatura';
import { normalizeEmail, onlyDigits } from '../../lib/utils';
import { clinicaDisponivelQuery } from '../../services/authService';
import { useChecagemCodigo } from './useChecagemCodigo';
import {
  DO_SERVIDOR,
  MSG_CODIGO_OCUPADO,
  VALORES_INICIAIS,
  camposDo,
  contaParaAssinar,
  ehCodigoEmUso,
  limpaCodigo,
  regra,
  resumoDe,
  sugereCodigo,
} from './validacaoRegistro';
import type { Campo, Erros, Modo, Valores } from './validacaoRegistro';
import type { CicloAssinatura, PlanoAssinatura } from '../../types';

export type Enviando = 'verificando' | 'criando' | null;

export interface InicioRegistro {
  modo: Modo;
  plano: PlanoAssinatura;
  ciclo: CicloAssinatura;
  /** E-mail já digitado no login (conta sem clínica ativa que vai criar a própria). */
  email?: string;
  /** Veio do login com a senha conferida: o e-mail já tem conta, então o cadastro pede a senha dela. */
  contaExistente?: boolean;
}

const MSG_SENHA_CONTA = 'Informe a senha da sua conta Bokka.';

/**
 * Estado e regras do formulário de cadastro: validação por campo, checagem ao vivo do código e envio. No modo "assinar",
 * depois de criar a conta (que já entra logada) segue para /assinatura/pagamento com o plano e os dados de cobrança.
 */
export const useFormRegistro = (inicio: InicioRegistro) => {
  const { registerClinica } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [modo, setModo] = useState<Modo>(inicio.modo);
  const [plano, setPlano] = useState<PlanoAssinatura>(inicio.plano);
  const [ciclo, setCiclo] = useState<CicloAssinatura>(inicio.ciclo);
  const [v, setV] = useState<Valores>(() => ({ ...VALORES_INICIAIS, email: inicio.email ?? '' }));
  const [erros, setErros] = useState<Erros>({});
  const [resumo, setResumo] = useState('');
  const [codigoEditado, setCodigoEditado] = useState(false);
  /** Código que o servidor recusou (outra pessoa o pegou entre a checagem e o envio, ou a checagem não respondeu). */
  const [codigoRecusado, setCodigoRecusado] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<Enviando>(null);
  const [criada, setCriada] = useState<{ email: string; codigo: string } | null>(null);
  const refs = useRef<Partial<Record<Campo, HTMLInputElement | null>>>({});

  /**
   * E-mail com conta no Bokka (docs/contrato-conta-unica.md, seção 6): a clínica só é criada com a senha dessa conta.
   * Então o campo vira "Senha da sua conta Bokka", sem confirmação (não é uma senha nova).
   */
  const [contaExistente, setContaExistente] = useState(inicio.contaExistente === true);
  const estadoCodigo = useChecagemCodigo(v.codigo, codigoRecusado);
  const campos = camposDo(modo).filter((c) => !(contaExistente && c === 'senha2'));
  const regraDoForm = (campo: Campo, valores: Valores) =>
    contaExistente && campo === 'senha' ? (valores.senha ? '' : MSG_SENHA_CONTA) : regra(campo, valores);

  const mudaModo = (novo: Modo) => {
    setModo(novo);
    // O CPF/CNPJ só existe para assinar: o erro dele não volta sozinho ao trocar de modo
    setErros((e) => ({ ...e, documento: undefined }));
    setResumo('');
  };

  const erroDe = (campo: Campo) =>
    campo === 'codigo' && !erros.codigo && estadoCodigo === 'ocupado' ? MSG_CODIGO_OCUPADO : erros[campo];

  const valida = (campo: Campo, valores: Valores) =>
    setErros((e) => ({ ...e, [campo]: regraDoForm(campo, valores) || undefined }));

  const muda = (campo: Campo, valor: string) => {
    const novos = { ...v, [campo]: valor };
    setV(novos);
    // Outro e-mail pode não ter conta: volta a pedir uma senha nova (o servidor avisa de novo se tiver)
    if (campo === 'email' && contaExistente && valor.trim().toLowerCase() !== v.email.trim().toLowerCase()) {
      setContaExistente(false);
      setErros((e) => ({ ...e, senha: undefined }));
    }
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
    for (const c of campos) {
      const msg = regraDoForm(c, v) || (c === 'codigo' && estadoCodigo === 'ocupado' ? MSG_CODIGO_OCUPADO : '');
      if (msg) novos[c] = msg;
    }
    setErros(novos);
    const ruins = campos.filter((c) => novos[c]);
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
    const porCampo = err.fieldErrors();
    // 400 em adminPassword = o e-mail já tem conta e a senha não confere: dali em diante é a senha da conta
    if (err.status === 400 && porCampo.adminPassword) {
      setContaExistente(true);
      setV((atual) => ({ ...atual, senha: '', senha2: '' }));
    }
    for (const [chave, msg] of Object.entries(porCampo)) {
      const campo = DO_SERVIDOR[chave];
      if (campo) doForm[campo] = msg;
      else outros.push(msg);
    }
    const comErro = campos.filter((c) => doForm[c]);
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
      const email = normalizeEmail(v.email);
      await registerClinica({
        clinicaCodigo: v.codigo,
        clinicaNome: v.clinica.trim(),
        adminNome: v.nome.trim(),
        adminEmail: email,
        adminPassword: v.senha,
        telefone: onlyDigits(v.whatsapp),
      });
      if (modo === 'assinar') {
        navigate(rotaPagamento(plano, ciclo), { replace: true, state: contaParaAssinar(v) });
        return;
      }
      setCriada({ email, codigo: v.codigo });
    } catch (err) {
      setEnviando(null);
      mostraErroDoServidor(err);
    }
  };

  const registrar = (campo: Campo) => (el: HTMLInputElement | null) => {
    refs.current[campo] = el;
  };

  return { v, erroDe, estadoCodigo, resumo, enviando, criada, muda, mudaCodigo, sai, enviar, registrar,
    modo, mudaModo, plano, setPlano, ciclo, setCiclo, contaExistente };
};

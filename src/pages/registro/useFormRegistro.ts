import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { rotaPagamento } from '../../lib/assinatura';
import { normalizeEmail, onlyDigits } from '../../lib/utils';
import { DO_SERVIDOR, MSG_CADASTRO_409, VALORES_INICIAIS, camposDo, contaParaAssinar, regra, resumoDe } from './validacaoRegistro';
import type { Campo, Erros, Modo, Valores } from './validacaoRegistro';
import type { CicloAssinatura, PlanoAssinatura } from '../../types';

export type Enviando = 'criando' | null;

export interface InicioRegistro {
  modo: Modo;
  plano: PlanoAssinatura;
  ciclo: CicloAssinatura;
  /** E-mail já digitado no login (conta sem clínica ativa que vai criar a própria). */
  email?: string;
  /** Veio do login com a senha conferida: o e-mail já tem conta, então o cadastro pede a senha dela. */
  contaExistente?: boolean;
  /** Nome da pessoa logada (outro local na mesma conta). */
  nome?: string;
  /** Logado, cadastrando outro local na própria conta: o e-mail é o da conta e não muda. */
  novoLocal?: boolean;
}

const MSG_SENHA_CONTA = 'Informe a senha da sua conta Bokka.';

/**
 * Estado e regras do formulário de cadastro: validação por campo e envio. O código da clínica não é pedido: o servidor o
 * gera a partir do nome (docs/contrato-conta-unica.md, seção 6). No modo "assinar",
 * depois de criar a conta (que já entra logada) segue para /assinatura/pagamento com o plano e os dados de cobrança.
 */
export const useFormRegistro = (inicio: InicioRegistro) => {
  const { registerClinica } = useAuth();
  const navigate = useNavigate();
  const [modo, setModo] = useState<Modo>(inicio.modo);
  const [plano, setPlano] = useState<PlanoAssinatura>(inicio.plano);
  const [ciclo, setCiclo] = useState<CicloAssinatura>(inicio.ciclo);
  const [v, setV] = useState<Valores>(() => ({ ...VALORES_INICIAIS, email: inicio.email ?? '', nome: inicio.nome ?? '' }));
  const [erros, setErros] = useState<Erros>({});
  const [resumo, setResumo] = useState('');
  const [enviando, setEnviando] = useState<Enviando>(null);
  const [criada, setCriada] = useState<{ email: string } | null>(null);
  const refs = useRef<Partial<Record<Campo, HTMLInputElement | null>>>({});

  /**
   * E-mail com conta no Bokka (docs/contrato-conta-unica.md, seção 6): a clínica só é criada com a senha dessa conta.
   * Então o campo vira "Senha da sua conta Bokka", sem confirmação (não é uma senha nova).
   */
  const [contaExistente, setContaExistente] = useState(inicio.contaExistente === true);
  const campos = camposDo(modo).filter((c) => !(contaExistente && c === 'senha2'));
  const regraDoForm = (campo: Campo, valores: Valores) =>
    contaExistente && campo === 'senha' ? (valores.senha ? '' : MSG_SENHA_CONTA) : regra(campo, valores);

  const mudaModo = (novo: Modo) => {
    setModo(novo);
    // O CPF/CNPJ só existe para assinar: o erro dele não volta sozinho ao trocar de modo
    setErros((e) => ({ ...e, documento: undefined }));
    setResumo('');
  };

  const erroDe = (campo: Campo) => erros[campo];

  const valida = (campo: Campo, valores: Valores) =>
    setErros((e) => ({ ...e, [campo]: regraDoForm(campo, valores) || undefined }));

  const muda = (campo: Campo, valor: string) => {
    // Outro local na própria conta: o e-mail é o da sessão e não muda (além do readOnly, contra preenchimento automático)
    if (campo === 'email' && inicio.novoLocal) return;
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
  };

  const confere = (): boolean => {
    const novos: Erros = {};
    for (const c of campos) {
      const msg = regraDoForm(c, v);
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

  /** Erro do servidor: por campo quando ele diz qual; o resto vai para o resumo. */
  const mostraErroDoServidor = (err: unknown) => {
    if (!(err instanceof ApiError)) {
      setResumo('Não foi possível criar a conta. Tente novamente.');
      return;
    }
    const doForm: Erros = {};
    const outros: string[] = [];
    // 409: conflito no servidor (outro cadastro com o mesmo e-mail em andamento, código gerado sem vaga etc.).
    // Nada a corrigir no formulário: mostra o texto do servidor e, sem texto, a mensagem padrão de tentar de novo.
    if (err.status === 409) {
      const doServidor = typeof err.payload?.mensagem === 'string' ? err.payload.mensagem.trim() : '';
      setResumo(doServidor || MSG_CADASTRO_409);
      return;
    }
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
      refs.current[comErro[0]]?.focus();
      setResumo(outros.join(' ') || resumoDe(comErro.length));
      return;
    }
    // Erro sem campo do formulário (ex.: 400 neutro do cadastro, "Atualize a página e tente novamente."): vai inteiro ao resumo
    setResumo(outros.join(' ') || err.friendlyMessage());
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando || !confere()) return;
    setEnviando('criando');
    try {
      const email = normalizeEmail(inicio.novoLocal && inicio.email ? inicio.email : v.email);
      await registerClinica({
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
      setCriada({ email });
    } catch (err) {
      setEnviando(null);
      mostraErroDoServidor(err);
    }
  };

  const registrar = (campo: Campo) => (el: HTMLInputElement | null) => {
    refs.current[campo] = el;
  };

  return { v, erroDe, resumo, enviando, criada, muda, sai, enviar, registrar,
    modo, mudaModo, plano, setPlano, ciclo, setCiclo, contaExistente, novoLocal: inicio.novoLocal === true };
};

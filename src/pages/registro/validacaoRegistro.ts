import { ehCpf, limparDocumento, validarDocumento } from '../../lib/assinatura';
import type { ContaRecemCriada } from '../../lib/assinatura';
import { normalizeEmail, onlyDigits } from '../../lib/utils';

/** Regras, máscaras e textos do cadastro (esboço docs/landing-esbocos/cadastro.html). */

/** "teste": 7 dias grátis. "assinar": cria a conta e segue direto para o pagamento do plano. */
export type Modo = 'teste' | 'assinar';
export type Campo = 'nome' | 'email' | 'whatsapp' | 'clinica' | 'documento' | 'senha' | 'senha2';
const TODOS: Campo[] = ['nome', 'email', 'whatsapp', 'clinica', 'documento', 'senha', 'senha2'];
/** Campos do formulário em cada modo, na ordem da tela. O CPF/CNPJ só entra para assinar (vai para a cobrança). */
export const camposDo = (modo: Modo): Campo[] => (modo === 'assinar' ? TODOS : TODOS.filter((c) => c !== 'documento'));
export type Valores = Record<Campo, string>;
export type Erros = Partial<Record<Campo, string>>;

export const VALORES_INICIAIS: Valores = {
  nome: '',
  email: '',
  whatsapp: '',
  clinica: '',
  documento: '',
  senha: '',
  senha2: '',
};
/**
 * 409 do cadastro sem mensagem do servidor (docs/contrato-conta-unica.md, seção 6). Com mensagem (ex.: outro
 * cadastro com o mesmo e-mail em andamento), vale a do servidor. Tentar de novo resolve.
 */
export const MSG_CADASTRO_409 = 'Não foi possível concluir o cadastro agora. Tente novamente.';

/** Campo do backend → campo do formulário. */
export const DO_SERVIDOR: Record<string, Campo> = {
  adminNome: 'nome',
  adminEmail: 'email',
  telefone: 'whatsapp',
  clinicaNome: 'clinica',
  adminPassword: 'senha',
};

/** (11) 91234-5678 enquanto digita; aceita colar com +55. */
export const mascaraWhatsapp = (v: string) => {
  let d = onlyDigits(v);
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  d = d.slice(0, 11);
  if (!d) return '';
  if (d.length < 3) return `(${d}`;
  const ddd = d.slice(0, 2);
  const n = d.slice(2);
  if (n.length <= 4) return `(${ddd}) ${n}`;
  const k = n.length > 8 ? 5 : 4;
  return `(${ddd}) ${n.slice(0, k)}-${n.slice(k)}`;
};

/** Mensagem de erro do campo ('' quando está certo). */
export const regra = (campo: Campo, v: Valores): string => {
  switch (campo) {
    case 'nome':
      return v.nome.trim() ? '' : 'Digite seu nome.';
    case 'email':
      return !v.email.trim()
        ? 'Digite seu e-mail.'
        : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())
          ? ''
          : 'Confira o e-mail. Exemplo: nome@email.com';
    case 'whatsapp': {
      const d = onlyDigits(v.whatsapp);
      return !d
        ? 'Digite seu WhatsApp com DDD.'
        : d.length === 10 || d.length === 11
          ? ''
          : 'Confira o número: DDD e mais 8 ou 9 dígitos.';
    }
    case 'clinica':
      return v.clinica.trim() ? '' : 'Digite o nome da clínica ou do consultório.';
    case 'documento':
      return validarDocumento(v.documento) ?? '';
    case 'senha':
      return !v.senha ? 'Crie uma senha.' : v.senha.length >= 6 ? '' : 'A senha precisa ter pelo menos 6 caracteres.';
    case 'senha2':
      return !v.senha2
        ? 'Confirme a senha.'
        : v.senha2 === v.senha
          ? ''
          : 'As senhas não conferem. Digite a mesma senha nos dois campos.';
  }
};

export const resumoDe = (n: number) =>
  n === 1 ? 'Corrija 1 campo destacado abaixo.' : `Corrija os ${n} campos destacados abaixo.`;

/** O que vai para /assinatura depois de criar a conta para assinar. Cobrança em nome da pessoa (CPF) ou da clínica (CNPJ). */
export const contaParaAssinar = (v: Valores): ContaRecemCriada => {
  const email = normalizeEmail(v.email);
  return {
    email,
    cobranca: {
      nome: ehCpf(v.documento) ? v.nome.trim() : v.clinica.trim(),
      cpfCnpj: limparDocumento(v.documento),
      email,
      telefone: onlyDigits(v.whatsapp),
    },
  };
};

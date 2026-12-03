import { ehCpf, limparDocumento, validarDocumento } from '../../lib/assinatura';
import type { ContaRecemCriada } from '../../lib/assinatura';
import { normalizeEmail, onlyDigits } from '../../lib/utils';

/** Regras, máscaras e textos do cadastro (esboço docs/landing-esbocos/cadastro.html). */

/** "teste": 7 dias grátis. "assinar": cria a conta e segue direto para o pagamento do plano. */
export type Modo = 'teste' | 'assinar';
export type Campo = 'nome' | 'email' | 'whatsapp' | 'clinica' | 'codigo' | 'documento' | 'senha' | 'senha2';
const TODOS: Campo[] = ['nome', 'email', 'whatsapp', 'clinica', 'codigo', 'documento', 'senha', 'senha2'];
/** Campos do formulário em cada modo, na ordem da tela. O CPF/CNPJ só entra para assinar (vai para a cobrança). */
export const camposDo = (modo: Modo): Campo[] => (modo === 'assinar' ? TODOS : TODOS.filter((c) => c !== 'documento'));
export type Valores = Record<Campo, string>;
export type Erros = Partial<Record<Campo, string>>;
export type EstadoCodigo = 'vazio' | 'verificando' | 'livre' | 'ocupado' | 'desconhecido';

export const VALORES_INICIAIS: Valores = {
  nome: '',
  email: '',
  whatsapp: '',
  clinica: '',
  codigo: '',
  documento: '',
  senha: '',
  senha2: '',
};
export const MSG_CODIGO_OCUPADO = 'Esse código já existe, escolha outro.';

/** Campo do backend → campo do formulário. */
export const DO_SERVIDOR: Record<string, Campo> = {
  adminNome: 'nome',
  adminEmail: 'email',
  telefone: 'whatsapp',
  clinicaNome: 'clinica',
  clinicaCodigo: 'codigo',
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

const semAcento = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** O que o campo do código aceita: minúsculas sem acento, números e hífens (espaço, ponto e _ viram hífen). */
export const limpaCodigo = (v: string) =>
  semAcento(v).toLowerCase().replace(/[\s_.]+/g, '-').replace(/[^a-z0-9-]/g, '').slice(0, 40);

/** Sugestão a partir do nome da clínica, já no formato aceito pelo backend (4 a 40, sem hífen nas pontas). */
export const sugereCodigo = (nome: string) => {
  let c = semAcento(nome)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  if (c.length < 4) c = (c ? `${c}-` : '') + 'clinica';
  return c;
};

/** Erro só do formato do código (sem a consulta ao servidor). */
export const erroFormatoCodigo = (v: string) =>
  !v
    ? 'Crie um código para a clínica.'
    : v.length < 4
      ? 'O código precisa ter de 4 a 40 caracteres.'
      : /^-|-$/.test(v)
        ? 'Comece e termine com letra ou número.'
        : '';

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
    case 'codigo':
      return erroFormatoCodigo(v.codigo);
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

/** O backend responde código duplicado como texto (sem o campo); esta é a forma de reconhecer. */
export const ehCodigoEmUso = (mensagem: string) => /c[oó]digo.*(em uso|j[aá] existe)/i.test(mensagem);

/** O que vai para /assinatura depois de criar a conta para assinar. Cobrança em nome da pessoa (CPF) ou da clínica (CNPJ). */
export const contaParaAssinar = (v: Valores): ContaRecemCriada => {
  const email = normalizeEmail(v.email);
  return {
    email,
    codigo: v.codigo,
    cobranca: {
      nome: ehCpf(v.documento) ? v.nome.trim() : v.clinica.trim(),
      cpfCnpj: limparDocumento(v.documento),
      email,
      telefone: onlyDigits(v.whatsapp),
    },
  };
};

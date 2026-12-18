import { ApiError } from './api';
import { maskCnpj, maskCpf, onlyDigits, validateCnpj, validateCpf } from './utils';
import type { BadgeTone } from '../components/ui/Badge';
import type { AssinaturaResumoDTO, CicloAssinatura, PlanoAssinatura, PlanoAssinaturaDTO, StatusAssinatura } from '../types';

export const ROTA_ASSINATURA = '/assinatura';
/** Página de contratação: resumo do pedido e dados de cobrança, antes da fatura do Asaas. */
export const ROTA_PAGAMENTO = '/assinatura/pagamento';
/** /assinatura e as páginas dentro dela: continuam abertas com o acesso pausado (é por elas que se paga). */
export const ehRotaDeAssinatura = (pathname: string) =>
  pathname === ROTA_ASSINATURA || pathname.startsWith(`${ROTA_ASSINATURA}/`);

/**
 * 403 de recurso fora do plano contratado (Estoque e Google Agenda no Start, limite de dentistas e usuários). O backend
 * marca com `codigo: 'FORA_DO_PLANO'`; o texto ("... faz parte do plano Pro ...") fica de reserva para um backend
 * anterior ao campo.
 */
export const ehForaDoPlano = (erro: unknown): erro is ApiError =>
  erro instanceof ApiError &&
  erro.status === 403 &&
  (erro.payload?.codigo === 'FORA_DO_PLANO' ||
    (typeof erro.payload?.mensagem === 'string' && /faz parte do plano/i.test(erro.payload.mensagem)));

export const STATUS_ASSINATURA: Record<StatusAssinatura, { rotulo: string; tom: BadgeTone }> = {
  CORTESIA: { rotulo: 'Cortesia', tom: 'success' },
  TRIAL: { rotulo: 'Teste grátis', tom: 'info' },
  TRIAL_EXPIRADO: { rotulo: 'Teste encerrado', tom: 'danger' },
  ATIVA: { rotulo: 'Ativa', tom: 'success' },
  INADIMPLENTE: { rotulo: 'Pagamento pendente', tom: 'warning' },
  SUSPENSA: { rotulo: 'Suspensa', tom: 'danger' },
  CANCELAMENTO_AGENDADO: { rotulo: 'Cancelamento agendado', tom: 'warning' },
  CANCELADA: { rotulo: 'Cancelada', tom: 'danger' },
};

/** Nome para mostrar quando só se tem o código (resumo e faturas); o catálogo traz o mesmo nome. */
export const NOME_PLANO: Record<PlanoAssinatura, string> = { START: 'Start', PRO: 'Pro', MASTER: 'Master' };

export const CICLO_ROTULO: Record<CicloAssinatura, string> = { MENSAL: 'mensal', ANUAL: 'anual' };

/** Status das cobranças do Asaas; o que não estiver aqui aparece como "Em processamento". */
const STATUS_FATURA: Record<string, { rotulo: string; tom: BadgeTone }> = {
  PENDING: { rotulo: 'Aguardando pagamento', tom: 'warning' },
  OVERDUE: { rotulo: 'Vencida', tom: 'danger' },
  CONFIRMED: { rotulo: 'Paga', tom: 'success' },
  RECEIVED: { rotulo: 'Paga', tom: 'success' },
  RECEIVED_IN_CASH: { rotulo: 'Paga', tom: 'success' },
  REFUNDED: { rotulo: 'Estornada', tom: 'neutral' },
  REFUND_REQUESTED: { rotulo: 'Estorno solicitado', tom: 'neutral' },
  REFUND_IN_PROGRESS: { rotulo: 'Estorno em andamento', tom: 'neutral' },
  DELETED: { rotulo: 'Cancelada', tom: 'neutral' },
  CHARGEBACK_REQUESTED: { rotulo: 'Contestada', tom: 'danger' },
  CHARGEBACK_DISPUTE: { rotulo: 'Contestada', tom: 'danger' },
  AWAITING_CHARGEBACK_REVERSAL: { rotulo: 'Contestada', tom: 'danger' },
};

export const statusFatura = (status: string | null) =>
  (status && STATUS_FATURA[status]) || { rotulo: 'Em processamento', tom: 'neutral' as BadgeTone };

/** Fatura que ainda pode ser paga pelo link. */
export const faturaEmAberto = (status: string | null) => status === 'PENDING' || status === 'OVERDUE';

const FORMA_PAGAMENTO: Record<string, string> = {
  PIX: 'Pix',
  BOLETO: 'Boleto',
  CREDIT_CARD: 'Cartão de crédito',
  DEBIT_CARD: 'Cartão de débito',
};

/** UNDEFINED = o cliente ainda não escolheu (escolhe na página do Asaas). */
export const formaPagamento = (billingType: string | null) =>
  (billingType && FORMA_PAGAMENTO[billingType]) || 'A escolher';

/** "1 dia" / "3 dias". */
export const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

/** Só abre links https do próprio Asaas (a fatura hospedada). */
export const linkDeFaturaSeguro = (url: string | null | undefined): url is string => {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && (u.hostname === 'asaas.com' || u.hostname.endsWith('.asaas.com'));
  } catch {
    return false;
  }
};

/** Até 11 dígitos é CPF; com mais, ou com letra (CNPJ alfanumérico), é CNPJ. */
export const ehCpf = (v: string) => !/[A-Za-z]/.test(v) && onlyDigits(v).length <= 11;
export const mascararDocumento = (v: string) => (ehCpf(v) ? maskCpf(v) : maskCnpj(v));
/** Mensagem de erro do CPF/CNPJ, ou undefined quando está certo. */
export const validarDocumento = (v: string): string | undefined => {
  if (!v.trim()) return 'Informe o CPF ou CNPJ.';
  return ehCpf(v) ? validateCpf(v, { required: true }) : validateCnpj(v, { required: true });
};
/** Formato que o backend recebe: só letras maiúsculas e números. */
export const limparDocumento = (v: string) => v.replace(/[.\-/\s]/g, '').toUpperCase();

const PLANOS_VALIDOS: readonly PlanoAssinatura[] = ['START', 'PRO', 'MASTER'];
const CICLOS_VALIDOS: readonly CicloAssinatura[] = ['MENSAL', 'ANUAL'];
/** Plano vindo da URL (?plano=pro), sem diferenciar maiúsculas; null se não for um plano do catálogo. */
export const planoDaUrl = (v: string | null): PlanoAssinatura | null =>
  PLANOS_VALIDOS.find((p) => p === (v ?? '').toUpperCase()) ?? null;
export const cicloDaUrl = (v: string | null): CicloAssinatura | null =>
  CICLOS_VALIDOS.find((c) => c === (v ?? '').toUpperCase()) ?? null;

/** Dados de cobrança já digitados no cadastro, para o formulário do Asaas abrir preenchido. */
export interface DadosCobranca {
  nome: string;
  cpfCnpj: string;
  email: string;
  telefone: string;
}

/** O que o cadastro ("Assinar agora") passa para a página de pagamento no state da navegação (fora da URL: tem CPF/CNPJ). */
export interface ContaRecemCriada {
  cobranca: DadosCobranca;
  email: string;
  codigo: string;
}

export const rotaPagamento = (plano: PlanoAssinatura, ciclo: CicloAssinatura) =>
  `${ROTA_PAGAMENTO}?plano=${plano.toLowerCase()}&ciclo=${ciclo.toLowerCase()}`;

const limite = (n: number | null, singular: string, plural: string, ilimitado: string) => {
  if (n === null) return ilimitado;
  return n === 1 ? `1 ${singular}` : `Até ${n} ${plural}`;
};

export interface RecursoPlano {
  texto: string;
  /** Detalhe em letra menor, abaixo do texto. */
  nota?: string;
  incluso: boolean;
}

const NOTA_RELATORIOS_ESSENCIAIS = 'Faturamento e inadimplência resumidos e painel de produtividade.';
const NOTA_RELATORIOS_AVANCADOS =
  'Fluxo de caixa detalhado e projetado, DRE gerencial com lucro e margem de rentabilidade, faturamento por forma e origem com taxas, inadimplência por faixa de atraso e produtividade por dentista.';

/**
 * O que cada plano inclui, na ordem dos cards e do resumo do pedido. Mesmos itens do site (bokka-site/planos.html),
 * sem os itens "Em breve". A NFS-e segue a régua da conta Asaas da clínica, como no PlanoEnum do backend.
 */
export const recursosDoPlano = (p: PlanoAssinaturaDTO): RecursoPlano[] => {
  const avancados = p.relatoriosAvancados ?? false;
  return [
    { texto: limite(p.limiteDentistas, 'dentista ativo', 'dentistas ativos', 'Dentistas ilimitados'), incluso: true },
    { texto: limite(p.limiteUsuarios, 'usuário', 'usuários', 'Usuários ilimitados'), incluso: true },
    { texto: 'Agenda, prontuário, odontograma e anamnese', incluso: true },
    { texto: 'Controle de receitas e despesas', incluso: true },
    // Os avançados já trazem a versão completa dos essenciais
    ...(avancados ? [] : [{ texto: 'Relatórios essenciais', nota: NOTA_RELATORIOS_ESSENCIAIS, incluso: true }]),
    { texto: 'Relatórios avançados', nota: NOTA_RELATORIOS_AVANCADOS, incluso: avancados },
    // As comissões ficam na área de relatórios avançados, como no site
    { texto: 'Comissões de dentistas parceiros', incluso: avancados },
    { texto: 'Controle de estoque, com aviso de mínimo e validade', incluso: p.estoque },
    { texto: 'Sincronização com o Google Agenda, por dentista', incluso: p.googleAgenda },
    { texto: 'Cobrança de pacientes por Pix, boleto e cartão de crédito, via Asaas', incluso: p.asaasFinanceiro },
    { texto: 'Emissão de nota fiscal de serviço (NFS-e) via Asaas', incluso: p.asaasFinanceiro },
  ];
};

/** Plano e ciclo que a clínica já paga: não se contrata de novo (para pagar em atraso, usa-se a fatura). */
export const ehPlanoAtual = (a: AssinaturaResumoDTO, plano: PlanoAssinatura, ciclo: CicloAssinatura) =>
  (a.status === 'ATIVA' || a.status === 'INADIMPLENTE') && a.plano === plano && a.ciclo === ciclo;

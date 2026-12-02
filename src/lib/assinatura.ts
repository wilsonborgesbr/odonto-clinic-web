import { ApiError } from './api';
import type { BadgeTone } from '../components/ui/Badge';
import type { CicloAssinatura, PlanoAssinatura, StatusAssinatura } from '../types';

export const ROTA_ASSINATURA = '/assinatura';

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

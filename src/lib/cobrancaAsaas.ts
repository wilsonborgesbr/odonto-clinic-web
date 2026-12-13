import type { RecebimentoContaReceber, StatusCobrancaAsaas, TipoCobrancaAsaas } from '../types';
import { formatDate } from './utils';

const TIPOS: Record<TipoCobrancaAsaas, { nome: string; aguardando: string; vencida: string }> = {
  PIX: { nome: 'Pix', aguardando: 'Aguardando Pix', vencida: 'Pix vencido' },
  BOLETO: { nome: 'Boleto', aguardando: 'Aguardando boleto', vencida: 'Boleto vencido' },
  CREDIT_CARD: { nome: 'Cartão de crédito', aguardando: 'Aguardando cartão', vencida: 'Link do cartão vencido' },
};

// Um tipo que esta versão da tela ainda não conhece não pode aparecer como Pix nem como boleto
const DESCONHECIDO = { nome: 'Cobrança', aguardando: 'Aguardando pagamento', vencida: 'Cobrança vencida' };

export const nomeTipoCobranca = (tipo: TipoCobrancaAsaas): string => (TIPOS[tipo] ?? DESCONHECIDO).nome;
/** Selos da parcela: "Aguardando Pix", "Boleto vencido". */
export const seloAguardando = (tipo: TipoCobrancaAsaas): string => (TIPOS[tipo] ?? DESCONHECIDO).aguardando;
export const seloVencida = (tipo: TipoCobrancaAsaas): string => (TIPOS[tipo] ?? DESCONHECIDO).vencida;

/** Esperando o paciente pagar: só nessas o Asaas tem código (Pix, boleto) ou link de cartão valendo. */
export const aguardandoPagamento = (status: StatusCobrancaAsaas): boolean => status === 'PENDENTE' || status === 'VENCIDA';

/** "a receber em 10/01": o paciente já pagou, mas o dinheiro ainda não caiu (cartão: cerca de 32 dias). */
export const textoCreditoPrevisto = (dia: string): string => `a receber em ${formatDate(dia).slice(0, 5)}`;

/**
 * O crédito que falta cair numa conta a receber. Mais de um dia previsto (dois pagamentos no cartão): mostra a partir do
 * primeiro. null quando tudo já caiu ou não há o que cair.
 */
export const creditoPrevistoDaConta = (recebimentos: RecebimentoContaReceber[] | null | undefined): string | null => {
  const dias = new Set<string>();
  for (const r of recebimentos ?? []) if (!r.estornadoEm && r.creditoPrevistoEm) dias.add(r.creditoPrevistoEm);
  if (dias.size === 0) return null;
  const primeiro = [...dias].sort()[0];
  return dias.size === 1 ? textoCreditoPrevisto(primeiro) : `a receber a partir de ${formatDate(primeiro).slice(0, 5)}`;
};

/** Devolvido ao paciente em estornos parciais. Só para mostrar: `valor` e `valorLiquido` do recebimento já vêm sem ele. */
export const devolvidoDaConta = (recebimentos: RecebimentoContaReceber[] | null | undefined): number => {
  let centavos = 0;
  for (const r of recebimentos ?? []) if (!r.estornadoEm) centavos += Math.round((r.valorDevolvido ?? 0) * 100);
  return centavos / 100;
};

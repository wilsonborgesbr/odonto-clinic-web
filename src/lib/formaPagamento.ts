import type { FormaPagamentoEnum } from '../types';

/** Nome de cada forma de pagamento, igual em todo o app (formulários, baixa e relatórios). */
export const NOME_FORMA_PAGAMENTO: Record<FormaPagamentoEnum, string> = {
  DINHEIRO: 'Dinheiro',
  PIX: 'Pix',
  CARTAO_CREDITO: 'Cartão de crédito',
  CARTAO_DEBITO: 'Cartão de débito',
  CONVENIO: 'Convênio',
  BOLETO: 'Boleto',
  TRANSFERENCIA: 'Transferência',
};

/** Opções para os campos de seleção, na ordem acima. */
export const OPCOES_FORMA_PAGAMENTO = (Object.keys(NOME_FORMA_PAGAMENTO) as FormaPagamentoEnum[]).map((value) => ({
  value,
  label: NOME_FORMA_PAGAMENTO[value],
}));

export const ehFormaPagamento = (v: string | null | undefined): v is FormaPagamentoEnum =>
  !!v && Object.prototype.hasOwnProperty.call(NOME_FORMA_PAGAMENTO, v);

import { deCentavos, paraCentavos } from '../../../lib/dinheiro';
import type {
  DescontoOrcamento,
  FormaPagamentoEnum,
  ItemOrcamento,
  ItemOrcamentoRequest,
  Orcamento,
  RascunhoOrcamentoRequest,
  TipoDesconto,
} from '../../../types';

export interface ItemEstado extends ItemOrcamentoRequest {
  /** Identificação na tela; o id do servidor só existe depois de gravado. */
  chave: string;
  dentistaNome?: string | null;
  convenioNome?: string | null;
}

export interface EstadoEditor {
  itens: ItemEstado[];
  descontoTipo: TipoDesconto;
  percentual: string;
  descontoReais: number | undefined;
  entrada: number | undefined;
  vencimentoEntrada: string;
  numeroParcelas: number;
  primeiroVencimento: string;
  forma: FormaPagamentoEnum | '';
  validade: string;
  previsaoInicio: string;
  previsaoTermino: string;
  observacoes: string;
  exibirDocumentoClinica: boolean;
}

let sequencia = 0;
export const novaChave = () => `item-${++sequencia}`;

const itemDoServidor = (i: ItemOrcamento): ItemEstado => ({
  chave: i.id,
  id: i.id,
  nomeProcedimento: i.nomeProcedimento,
  descricao: i.descricao,
  dente: i.dente,
  faces: i.faces,
  regiao: i.regiao,
  dentistaId: i.dentistaId,
  convenioId: i.convenioId,
  valorCentavos: i.valorCentavos,
  procedimentoOrigemId: i.procedimentoOrigemId,
  dentistaNome: i.dentistaNome,
  convenioNome: i.convenioNome,
});

const textoPercentual = (centesimos: number) => (centesimos / 100).toLocaleString('pt-BR', { useGrouping: false });

export const estadoDe = (o: Orcamento): EstadoEditor => ({
  itens: o.itens.map(itemDoServidor),
  descontoTipo: o.desconto?.tipo ?? 'PERCENTUAL',
  percentual: o.desconto?.tipo === 'PERCENTUAL' && o.desconto.valor ? textoPercentual(o.desconto.valor) : '',
  descontoReais: o.desconto?.tipo === 'VALOR' && o.desconto.valor ? deCentavos(o.desconto.valor) : undefined,
  entrada: o.pagamento?.entradaCentavos ? deCentavos(o.pagamento.entradaCentavos) : undefined,
  vencimentoEntrada: o.pagamento?.vencimentoEntrada ?? '',
  numeroParcelas: o.pagamento?.numeroParcelas ?? 1,
  primeiroVencimento: o.pagamento?.primeiroVencimento ?? '',
  forma: o.pagamento?.formaPagamento ?? '',
  validade: o.validade ?? '',
  previsaoInicio: o.previsaoInicio ?? '',
  previsaoTermino: o.previsaoTermino ?? '',
  observacoes: o.observacoes ?? '',
  exibirDocumentoClinica: o.exibirDocumentoClinica,
});

export const estadoNovo = (validade: string, observacoes: string, exibirDocumentoClinica: boolean): EstadoEditor => ({
  itens: [],
  descontoTipo: 'PERCENTUAL',
  percentual: '',
  descontoReais: undefined,
  entrada: undefined,
  vencimentoEntrada: '',
  numeroParcelas: 1,
  primeiroVencimento: '',
  forma: '',
  validade,
  previsaoInicio: '',
  previsaoTermino: '',
  observacoes,
  exibirDocumentoClinica,
});

/** "5", "7,5" ou "12.25" em centésimos de ponto; null quando o texto não é um percentual. */
export const lerPercentual = (texto: string): number | null => {
  const t = texto.trim().replace(',', '.');
  if (!t) return 0;
  return /^\d{1,3}(\.\d{0,2})?$/.test(t) ? paraCentavos(Number(t)) : null;
};

export const descontoDe = (e: EstadoEditor): DescontoOrcamento | null => {
  const valor = e.descontoTipo === 'PERCENTUAL' ? (lerPercentual(e.percentual) ?? 0) : paraCentavos(e.descontoReais);
  return valor > 0 ? { tipo: e.descontoTipo, valor } : null;
};

export const corpoDe = (e: EstadoEditor, pacienteId: string, revisao?: number): RascunhoOrcamentoRequest => ({
  pacienteId,
  revisao,
  itens: e.itens.map((i) => ({
    id: i.id,
    nomeProcedimento: i.nomeProcedimento,
    descricao: i.descricao,
    dente: i.dente,
    faces: i.faces,
    regiao: i.regiao,
    dentistaId: i.dentistaId,
    convenioId: i.convenioId,
    valorCentavos: i.valorCentavos,
    procedimentoOrigemId: i.procedimentoOrigemId,
  })),
  desconto: descontoDe(e),
  pagamento: {
    entradaCentavos: paraCentavos(e.entrada),
    vencimentoEntrada: e.entrada ? e.vencimentoEntrada || null : null,
    numeroParcelas: e.numeroParcelas,
    primeiroVencimento: e.primeiroVencimento || null,
    formaPagamento: e.forma || null,
  },
  validade: e.validade || null,
  previsaoInicio: e.previsaoInicio || null,
  previsaoTermino: e.previsaoTermino || null,
  observacoes: e.observacoes.trim() || null,
  exibirDocumentoClinica: e.exibirDocumentoClinica,
});

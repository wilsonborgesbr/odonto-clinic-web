import { deCentavos, paraCentavos } from './dinheiro';
import { dividirParcelas } from './parcelamento';
import type { DescontoOrcamento } from '../types';

/**
 * Prévia das regras de dinheiro do orçamento, em centavos: espelho de util/CalculoOrcamento no backend (seção 4 de
 * docs/plano-orcamento-paciente.md). O servidor tem a palavra final.
 */
export const MAXIMO_DE_ITENS = 50;
export const VALOR_MAXIMO_DO_ITEM = 10_000_000;
export const MAXIMO_DE_PARCELAS = 60;
/** Percentual em centésimos de ponto: 5% = 500. */
export const CEM_POR_CENTO = 10_000;

export class ErroCalculo extends Error {
  campo: string;
  constructor(campo: string, mensagem: string) {
    super(mensagem);
    this.name = 'ErroCalculo';
    this.campo = campo;
  }
}

export interface ItemCalculo {
  id: string;
  valorCentavos: number;
  convenio: boolean;
}

export interface ItemCalculado extends ItemCalculo {
  descontoCentavos: number;
  liquidoCentavos: number;
}

export interface ValoresOrcamento {
  itens: ItemCalculado[];
  subtotalCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  totalConvenioCentavos: number;
}

export interface PagamentoCalculo {
  entradaCentavos: number;
  vencimentoEntrada: string | null;
  numeroParcelas: number;
  primeiroVencimento: string | null;
}

export interface Vencimento {
  /** 0 é a entrada. */
  parcela: number;
  parcelas: number;
  vencimento: string;
  valorCentavos: number;
  divisao: { itemId: string; valorCentavos: number; parcelaDoItem: number; parcelasDoItem: number }[];
}

const valorDoDesconto = (desconto: DescontoOrcamento | null, subtotal: number): number => {
  if (!desconto) return 0;
  if (desconto.valor < 0) throw new ErroCalculo('desconto.valor', 'O desconto não pode ser negativo.');
  const maior = new ErroCalculo('desconto.valor', 'O desconto não pode ser maior que o subtotal.');
  if (desconto.tipo === 'PERCENTUAL') {
    if (desconto.valor > CEM_POR_CENTO) throw maior;
    // Meio centavo para cima
    return Math.floor((subtotal * desconto.valor + CEM_POR_CENTO / 2) / CEM_POR_CENTO);
  }
  if (desconto.valor > subtotal) throw maior;
  return desconto.valor;
};

/**
 * Proporcional ao valor, arredondado para baixo; os centavos restantes vão para os itens com maior fração, na ordem da
 * lista em caso de empate.
 */
const ratear = (itens: ItemCalculo[], desconto: number, subtotal: number): number[] => {
  const rateio = itens.map(() => 0);
  if (desconto === 0) return rateio;
  const fracao = itens.map(() => 0);
  let restante = desconto;
  itens.forEach((item, i) => {
    if (item.convenio) return;
    const produto = desconto * item.valorCentavos;
    fracao[i] = produto % subtotal;
    rateio[i] = (produto - fracao[i]) / subtotal;
    restante -= rateio[i];
  });
  itens
    .map((_, i) => i)
    .sort((a, b) => fracao[b] - fracao[a] || a - b)
    .slice(0, restante)
    .forEach((i) => rateio[i]++);
  return rateio;
};

/** Subtotal, desconto e total consideram só os itens particulares; os de convênio são somados à parte. */
export const calcularValores = (itens: ItemCalculo[], desconto: DescontoOrcamento | null): ValoresOrcamento => {
  if (itens.length === 0) throw new ErroCalculo('itens', 'Informe ao menos um item.');
  if (itens.length > MAXIMO_DE_ITENS) {
    throw new ErroCalculo('itens', `O orçamento aceita no máximo ${MAXIMO_DE_ITENS} itens.`);
  }
  itens.forEach((item, i) => {
    if (item.valorCentavos < 0 || item.valorCentavos > VALOR_MAXIMO_DO_ITEM) {
      throw new ErroCalculo(`itens[${i}].valorCentavos`, 'O valor deve ficar entre R$ 0,00 e R$ 100.000,00.');
    }
  });
  const soma = (convenio: boolean) =>
    itens.reduce((s, i) => (i.convenio === convenio ? s + i.valorCentavos : s), 0);
  const subtotal = soma(false);
  const desc = valorDoDesconto(desconto, subtotal);
  const rateio = ratear(itens, desc, subtotal);
  return {
    itens: itens.map((item, i) => ({
      ...item,
      descontoCentavos: rateio[i],
      liquidoCentavos: item.valorCentavos - rateio[i],
    })),
    subtotalCentavos: subtotal,
    descontoCentavos: desc,
    totalCentavos: subtotal - desc,
    totalConvenioCentavos: soma(true),
  };
};

/** Como LocalDate.plusMonths: o dia que não existe no mês vira o último dia dele. */
export const somarMeses = (iso: string, meses: number): string => {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const ultimoDia = new Date(Date.UTC(ano, mes - 1 + meses + 1, 0)).getUTCDate();
  return new Date(Date.UTC(ano, mes - 1 + meses, Math.min(dia, ultimoDia))).toISOString().slice(0, 10);
};

/** Parcelas do saldo pela mesma regra das demais parcelas do sistema; nenhuma pode dar zero. */
export const dividirSaldo = (saldoCentavos: number, parcelas: number): number[] => {
  const centavos = dividirParcelas(deCentavos(saldoCentavos), parcelas).map(paraCentavos);
  if (centavos.some((c) => c < 1)) {
    throw new ErroCalculo(
      'pagamento.numeroParcelas',
      'O saldo é pequeno para este número de parcelas. Reduza as parcelas.',
    );
  }
  return centavos;
};

/** Vencimentos e a divisão de cada um entre os procedimentos, em sequência. Total zero não gera vencimento. */
export const planejar = (itens: ItemCalculado[], pagamento: PagamentoCalculo): Vencimento[] => {
  const aPagar = itens.filter((i) => !i.convenio && i.liquidoCentavos > 0);
  const total = aPagar.reduce((s, i) => s + i.liquidoCentavos, 0);
  if (total === 0) return [];
  const { entradaCentavos: entrada, numeroParcelas: n, vencimentoEntrada, primeiroVencimento } = pagamento;
  if (entrada < 0) throw new ErroCalculo('pagamento.entradaCentavos', 'A entrada não pode ser negativa.');
  if (entrada >= total) {
    throw new ErroCalculo(
      'pagamento.entradaCentavos',
      'A entrada deve ser menor que o total. Para pagamento único, use uma parcela sem entrada.',
    );
  }
  if (entrada > 0 && !vencimentoEntrada) {
    throw new ErroCalculo('pagamento.vencimentoEntrada', 'Informe o vencimento da entrada.');
  }
  if (n < 1 || n > MAXIMO_DE_PARCELAS) {
    throw new ErroCalculo('pagamento.numeroParcelas', `O número de parcelas deve ficar entre 1 e ${MAXIMO_DE_PARCELAS}.`);
  }
  if (!primeiroVencimento) {
    throw new ErroCalculo('pagamento.primeiroVencimento', 'Informe o primeiro vencimento.');
  }

  const prestacoes = [
    ...(entrada > 0 ? [{ parcela: 0, vencimento: vencimentoEntrada!, valorCentavos: entrada }] : []),
    ...dividirSaldo(total - entrada, n).map((valorCentavos, i) => ({
      parcela: i + 1,
      vencimento: somarMeses(primeiroVencimento, i),
      valorCentavos,
    })),
  ];

  let item = 0;
  let faltaNoItem = aPagar[0].liquidoCentavos;
  const fatias = prestacoes.map((p) => {
    const doVencimento: { item: number; valorCentavos: number }[] = [];
    let resta = p.valorCentavos;
    while (resta > 0) {
      if (faltaNoItem === 0) faltaNoItem = aPagar[++item].liquidoCentavos;
      const parte = Math.min(resta, faltaNoItem);
      doVencimento.push({ item, valorCentavos: parte });
      resta -= parte;
      faltaNoItem -= parte;
    }
    return doVencimento;
  });

  const contas = aPagar.map((_, i) => fatias.flat().filter((f) => f.item === i).length);
  const numero = aPagar.map(() => 0);
  return prestacoes.map((p, v) => ({
    ...p,
    parcelas: n,
    divisao: fatias[v].map((f) => ({
      itemId: aPagar[f.item].id,
      valorCentavos: f.valorCentavos,
      parcelaDoItem: ++numero[f.item],
      parcelasDoItem: contas[f.item],
    })),
  }));
};

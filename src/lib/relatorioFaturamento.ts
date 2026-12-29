import { notaDeExcluidos } from './caixa';
import type { CelulaRelatorio, ColunaRelatorio, EstiloLinha, ItemResumo, RelatorioTabular } from './exportacao';
import { inteiro, rotuloPeriodo, rotuloPonto, textoComparacao } from './relatorios';
import { formatCurrency } from './utils';
import { NOME_FORMA_PAGAMENTO } from './formaPagamento';
import type { FormaPagamentoEnum, OrigemRelatorio, RelatorioFaturamentoDTO } from '../types';

export const NOME_FORMA = NOME_FORMA_PAGAMENTO;

export const FORMAS_PAGAMENTO = Object.keys(NOME_FORMA) as FormaPagamentoEnum[];

/** Baixa antiga que não informou a forma. */
export const nomeForma = (forma: FormaPagamentoEnum | null): string => (forma ? NOME_FORMA[forma] : 'Não informada');

export const NOME_ORIGEM: Record<OrigemRelatorio, string> = {
  ASAAS: 'Cobrança pelo Asaas',
  MANUAL: 'Baixa manual',
};

export const ehForma = (v: string | null): v is FormaPagamentoEnum => !!v && v in NOME_FORMA;
export const ehOrigem = (v: string | null): v is OrigemRelatorio => v === 'ASAAS' || v === 'MANUAL';

/** Nenhum recebimento no período (estornos sozinhos não contam: são só informativos). */
export const faturamentoVazio = (d: RelatorioFaturamentoDTO): boolean => d.totais.recebimentos === 0;

/** Plano sem os campos avançados (Start). */
export const faturamentoResumido = (d: RelatorioFaturamentoDTO): boolean => d.modo === 'RESUMIDO';

const filtrosAplicados = (d: RelatorioFaturamentoDTO): string[] => [
  ...(d.formaPagamento ? [`só ${NOME_FORMA[d.formaPagamento].toLowerCase()}`] : []),
  ...(d.origem ? [`só ${NOME_ORIGEM[d.origem].toLowerCase()}`] : []),
];

/**
 * Faturamento em uma tabela com seções: a série (por mês ou por dia) com o total, depois as quebras por forma de
 * pagamento e por origem. No modo resumido, só recebimentos e receita líquida. Os estornos vão no contexto: não
 * entram nem saem da receita.
 */
export const montarRelatorioFaturamento = (
  d: RelatorioFaturamentoDTO,
  nomeClinica: string | undefined,
  agora: Date = new Date(),
): RelatorioTabular => {
  const resumido = faturamentoResumido(d);
  const periodo = rotuloPeriodo(d.periodo);
  const comparacao = textoComparacao(d.periodoAnterior);

  const colunas: ColunaRelatorio[] = [
    { titulo: 'Descrição', tipo: 'texto' },
    { titulo: 'Recebimentos', tipo: 'inteiro' },
    ...(resumido
      ? []
      : ([
          { titulo: 'Receita bruta (R$)', tipo: 'moeda' },
          { titulo: 'Taxas (R$)', tipo: 'moeda' },
        ] as ColunaRelatorio[])),
    { titulo: 'Receita líquida (R$)', tipo: 'moeda' },
    ...(resumido ? [] : ([{ titulo: 'Participação (%)', tipo: 'percentual' }] as ColunaRelatorio[])),
  ];

  const linhas: CelulaRelatorio[][] = [];
  const estilos: EstiloLinha[] = [];
  const vazia = (): CelulaRelatorio[] => colunas.map(() => null);
  const secao = (titulo: string) => {
    linhas.push([titulo, ...vazia().slice(1)]);
    estilos.push('secao');
  };
  const linha = (
    descricao: string,
    recebimentos: number,
    bruta: number | null,
    taxas: number | null,
    liquida: number,
    participacao: number | null | undefined,
    estilo: EstiloLinha = 'normal',
  ) => {
    linhas.push(
      resumido
        ? [descricao, recebimentos, liquida]
        : [descricao, recebimentos, bruta, taxas, liquida, participacao === undefined ? null : (participacao ?? 'Não se aplica')],
    );
    estilos.push(estilo);
  };

  secao(d.granularidade === 'DIA' ? 'Por dia' : 'Por mês');
  d.serie.forEach((p) =>
    linha(rotuloPonto(p, d.granularidade), p.recebimentos, p.receitaBruta, p.taxas, p.receitaLiquida, undefined),
  );
  linha(
    'Total do período',
    d.totais.recebimentos,
    d.totais.receitaBruta,
    d.totais.taxas,
    d.totais.receitaLiquida,
    undefined,
    'subtotal',
  );
  if (d.anterior && d.periodoAnterior) {
    linha(
      `Período comparado (${rotuloPeriodo(d.periodoAnterior)})`,
      d.anterior.recebimentos,
      d.anterior.receitaBruta,
      d.anterior.taxas,
      d.anterior.receitaLiquida,
      undefined,
    );
  }
  if (d.porForma && d.porForma.length > 0) {
    secao('Por forma de pagamento');
    d.porForma.forEach((f) =>
      linha(nomeForma(f.forma), f.recebimentos, f.receitaBruta, f.taxas, f.receitaLiquida, f.participacao),
    );
  }
  if (d.porOrigem && d.porOrigem.length > 0) {
    secao('Por origem');
    d.porOrigem.forEach((o) =>
      linha(NOME_ORIGEM[o.origem], o.recebimentos, o.receitaBruta, o.taxas, o.receitaLiquida, o.participacao),
    );
  }

  const e = d.estornos;
  const estornos =
    e && (e.totais > 0 || e.parciais > 0)
      ? `Estornos, só informativos e fora da receita: ${inteiro(e.totais)} ${
          e.totais === 1 ? 'estornado por inteiro ou contestado' : 'estornados por inteiro ou contestados'
        } no cartão (${formatCurrency(e.valorTotais)}) e ${inteiro(e.parciais)} ${
          e.parciais === 1 ? 'devolvido' : 'devolvidos'
        } em parte (${formatCurrency(e.valorParciais)})`
      : null;

  const resumoLista: ItemResumo[] = [
    { rotulo: 'Receita líquida', valor: d.totais.receitaLiquida, tipo: 'moeda' },
    ...(resumido
      ? []
      : ([{ rotulo: 'Taxas', valor: d.totais.taxas, tipo: 'moeda' }] as ItemResumo[])),
    { rotulo: 'Recebimentos', valor: d.totais.recebimentos, tipo: 'inteiro' },
    { rotulo: 'Pacientes pagantes', valor: d.totais.pacientesPagantes, tipo: 'inteiro' },
    { rotulo: 'Valor médio', valor: d.totais.ticketMedio, tipo: 'moeda' },
  ];

  return {
    titulo: 'Faturamento',
    contexto: [periodo, comparacao, ...filtrosAplicados(d), estornos].filter(Boolean).join(' · '),
    periodo,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Receita líquida',
    resumoValor: d.totais.receitaLiquida,
    resumoTipo: 'moeda',
    resumoLista,
    colunas,
    linhas,
    estiloLinha: estilos,
    orientacao: resumido ? 'portrait' : 'landscape',
    aba: 'Faturamento',
    nota: notaDeExcluidos(d.podeIncluirPacientesExcluidos),
    tituloDocumento: `Faturamento · ${periodo}`,
  };
};

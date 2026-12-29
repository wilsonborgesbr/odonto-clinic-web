import { notaDeExcluidos } from './caixa';
import type { CelulaRelatorio, ColunaRelatorio, EstiloLinha, RelatorioTabular } from './exportacao';
import {
  percentual,
  rotuloPeriodo,
  textoComparacao,
  type SentidoVariacao,
} from './relatorios';
import { categoriaPagarLabel } from '../pages/financeiro/ContaPagarForm';
import type { RelatorioDreDTO, ResultadoDre } from '../types';

/** Uma linha do demonstrativo. Dinheiro em `valor`; a margem vem em `percentual` (0 a 100). */
export interface LinhaDre {
  id: string;
  rotulo: string;
  estilo: EstiloLinha;
  /** Dinheiro (null na linha de seção e na margem). */
  valor: number | null;
  anterior: number | null;
  /** Só na linha da margem: valor e anterior em porcentagem. */
  margem?: { atual: number | null; anterior: number | null };
  /** Participação na receita líquida (só as categorias de despesa); null = "Não se aplica". */
  participacao?: number | null;
  variacao: number | null;
  sentido: SentidoVariacao;
  /** Variação em pontos percentuais (margem). */
  pontos?: boolean;
}

const MENOS = '(−)';
const IGUAL = '(=)';

/** Demonstrativo na ordem do DRE: receita, taxas, receita líquida, despesas por categoria, resultado e margem. */
export const linhasDre = (d: RelatorioDreDTO): LinhaDre[] => {
  const a: ResultadoDre = d.atual;
  const ant = d.anterior;
  const v = d.variacao;
  const despesaAnterior = (categoria: string) => ant?.despesas.find((x) => x.categoria === categoria)?.valor ?? null;
  return [
    {
      id: 'receita-bruta',
      rotulo: 'Receita bruta',
      estilo: 'normal',
      valor: a.receitaBruta,
      anterior: ant?.receitaBruta ?? null,
      variacao: v?.receitaBruta ?? null,
      sentido: 'maior',
    },
    {
      id: 'taxas',
      rotulo: `${MENOS} Taxas de recebimento`,
      estilo: 'normal',
      valor: a.taxasRecebimento,
      anterior: ant?.taxasRecebimento ?? null,
      variacao: v?.taxasRecebimento ?? null,
      sentido: 'menor',
    },
    {
      id: 'receita-liquida',
      rotulo: `${IGUAL} Receita líquida`,
      estilo: 'subtotal',
      valor: a.receitaLiquida,
      anterior: ant?.receitaLiquida ?? null,
      variacao: v?.receitaLiquida ?? null,
      sentido: 'maior',
    },
    {
      id: 'secao-despesas',
      rotulo: `${MENOS} Despesas operacionais`,
      estilo: 'secao',
      valor: null,
      anterior: null,
      variacao: null,
      sentido: 'neutro',
    },
    ...a.despesas.map<LinhaDre>((x) => ({
      id: `despesa-${x.categoria}`,
      rotulo: categoriaPagarLabel[x.categoria] ?? x.categoria,
      estilo: 'normal',
      valor: x.valor,
      anterior: ant ? despesaAnterior(x.categoria) : null,
      participacao: x.percentualReceita,
      variacao: null,
      sentido: 'menor',
    })),
    {
      id: 'total-despesas',
      rotulo: `${IGUAL} Total de despesas`,
      estilo: 'subtotal',
      valor: a.totalDespesas,
      anterior: ant?.totalDespesas ?? null,
      variacao: v?.totalDespesas ?? null,
      sentido: 'menor',
    },
    {
      id: 'resultado',
      rotulo: `${IGUAL} Resultado`,
      estilo: 'destaque',
      valor: a.resultado,
      anterior: ant?.resultado ?? null,
      variacao: v?.resultado ?? null,
      sentido: 'maior',
    },
    {
      id: 'margem',
      rotulo: 'Margem (resultado sobre a receita líquida)',
      estilo: 'normal',
      valor: null,
      anterior: null,
      margem: { atual: a.margem, anterior: ant ? ant.margem : null },
      variacao: v?.margem ?? null,
      sentido: 'maior',
      pontos: true,
    },
  ];
};

/** Sem nenhum dinheiro entrando nem saindo no período. */
export const dreVazio = (d: RelatorioDreDTO): boolean =>
  d.atual.receitaBruta === 0 && d.atual.taxasRecebimento === 0 && d.atual.totalDespesas === 0;

const nfPontos = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * Variação na exportação: número (vira porcentagem no Excel e não leva o apóstrofo que o CSV põe em texto iniciado
 * por "+"). A margem, em pontos percentuais, vai por extenso. Categorias e a linha de seção não têm variação.
 */
const variacaoCelula = (l: LinhaDre): CelulaRelatorio => {
  if (l.estilo === 'secao' || l.participacao !== undefined) return null;
  if (l.variacao == null) return 'Não se aplica';
  if (!l.pontos) return l.variacao;
  if (l.variacao === 0) return 'Sem variação';
  return `${l.variacao > 0 ? 'Aumento' : 'Queda'} de ${nfPontos.format(Math.abs(l.variacao))} p.p.`;
};

/**
 * Margem na exportação, como texto numa coluna de dinheiro. A negativa vai por extenso: "-12,0%" levaria o apóstrofo
 * da proteção contra fórmula no CSV e no Excel.
 */
const margemCelula = (m: number | null): CelulaRelatorio =>
  m == null ? 'Não se aplica' : m < 0 ? `Negativa de ${percentual(Math.abs(m))}` : percentual(m);

export const montarRelatorioDre = (
  d: RelatorioDreDTO,
  nomeClinica: string | undefined,
  agora: Date = new Date(),
): RelatorioTabular => {
  const comparando = !!d.anterior;
  const periodo = rotuloPeriodo(d.periodo);
  const comparacao = textoComparacao(d.periodoAnterior);
  const colunas: ColunaRelatorio[] = [
    { titulo: 'Conta', tipo: 'texto' },
    { titulo: 'Valor (R$)', tipo: 'moeda' },
    { titulo: '% da receita líquida', tipo: 'percentual' },
    ...(comparando
      ? ([
          { titulo: 'Período comparado (R$)', tipo: 'moeda' },
          { titulo: 'Variação (%)', tipo: 'percentual' },
        ] as ColunaRelatorio[])
      : []),
  ];
  const linhas = linhasDre(d);
  const celulas: CelulaRelatorio[][] = linhas.map((l) => {
    // A margem é porcentagem numa coluna de dinheiro: vai como texto ("59,5%" ou "Não se aplica")
    const valor: CelulaRelatorio = l.margem ? margemCelula(l.margem.atual) : l.valor;
    const pct: CelulaRelatorio = l.participacao === undefined ? null : (l.participacao ?? 'Não se aplica');
    const base: CelulaRelatorio[] = [l.rotulo.replace(/−/g, '-'), valor, pct];
    if (!comparando) return base;
    const anterior: CelulaRelatorio = l.margem ? margemCelula(l.margem.anterior) : l.anterior;
    return [...base, anterior, variacaoCelula(l)];
  });

  return {
    titulo: 'DRE gerencial',
    contexto: `Regime de caixa · ${periodo}${comparacao ? ` · ${comparacao}` : ''}`,
    periodo,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Resultado',
    resumoValor: d.atual.resultado,
    resumoTipo: 'moeda',
    resumoLista: [
      { rotulo: 'Receita líquida', valor: d.atual.receitaLiquida, tipo: 'moeda' },
      { rotulo: 'Despesas', valor: d.atual.totalDespesas, tipo: 'moeda' },
      { rotulo: 'Resultado', valor: d.atual.resultado, tipo: 'moeda' },
      { rotulo: 'Margem', valor: d.atual.margem, tipo: 'percentual' },
    ],
    colunas,
    linhas: celulas,
    estiloLinha: linhas.map((l) => l.estilo),
    aba: 'DRE',
    nota: notaDeExcluidos(d.podeIncluirPacientesExcluidos),
    tituloDocumento: `DRE gerencial por regime de caixa · ${periodo}`,
  };
};

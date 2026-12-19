import type { CelulaRelatorio, RelatorioTabular } from './exportacao';
import { dataBr } from './produtividade';
import { inteiro } from './relatorios';
import type { CategoriaEstoqueEnum, FaixaValidadeEstoque, ItemEstoqueRelatorio, RelatorioEstoqueDTO } from '../types';

/** Nomes completos das categorias (os mesmos do formulário de estoque). */
export const NOME_CATEGORIA_ESTOQUE: Record<CategoriaEstoqueEnum, string> = {
  DESCARTAVEL: 'Descartável',
  MEDICAMENTO: 'Medicamento',
  INSTRUMENTO: 'Instrumento',
  ANESTESICO: 'Anestésico',
  MATERIAL_RESTAURADOR: 'Material restaurador',
  MATERIAL_PROTESE: 'Material de prótese',
  EPI: 'EPI',
  LIMPEZA: 'Limpeza',
  OUTRO: 'Outro',
};

export const nomeCategoria = (c: CategoriaEstoqueEnum | null): string => (c ? NOME_CATEGORIA_ESTOQUE[c] : 'Outro');

export const NOME_FAIXA_VALIDADE: Record<FaixaValidadeEstoque, string> = {
  VENCIDO: 'Vencidos',
  ATE_30: 'Vencem em até 30 dias',
  '31_60': 'Vencem em 31 a 60 dias',
  '61_90': 'Vencem em 61 a 90 dias',
};

export const estoqueVazio = (d: RelatorioEstoqueDTO): boolean => d.totais.itens === 0;

const plural = (n: number, um: string, varios: string) => `${inteiro(n)} ${n === 1 ? um : varios}`;

/** "Vencido há 3 dias", "Vence hoje", "Vence em 12 dias" ou "Sem validade". */
export const textoValidade = (i: ItemEstoqueRelatorio): string => {
  const d = i.diasParaVencer;
  if (d == null) return 'Sem validade';
  if (d < 0) return `Vencido há ${plural(-d, 'dia', 'dias')}`;
  if (d === 0) return 'Vence hoje';
  return `Vence em ${plural(d, 'dia', 'dias')}`;
};

/** A unidade vem do cadastro como foi digitada, no singular ou no plural: por isso fica entre parênteses, "2 (caixa)". */
export const textoQuantidade = (q: number | null, unidade: string | null): string =>
  unidade ? `${inteiro(q ?? 0)} (${unidade})` : inteiro(q ?? 0);

const ABAIXO = 'Abaixo do mínimo';

/**
 * Itens que pedem atenção numa tabela só: os abaixo do mínimo (do mais crítico para o menos) e depois os vencidos e a
 * vencer em até 90 dias que ainda não estavam na lista. Cada lista vem com até 200 itens do backend.
 */
export const itensDeAtencao = (d: RelatorioEstoqueDTO): { item: ItemEstoqueRelatorio; situacao: string }[] => {
  const validade = new Map(d.validadeProxima.itens.map((i) => [i.id, i]));
  const abaixo = d.abaixoDoMinimo.itens.map((i) => ({
    item: i,
    situacao: validade.has(i.id) ? `${ABAIXO}; ${textoValidade(i).toLowerCase()}` : ABAIXO,
  }));
  const ids = new Set(d.abaixoDoMinimo.itens.map((i) => i.id));
  const resto = d.validadeProxima.itens.filter((i) => !ids.has(i.id)).map((i) => ({ item: i, situacao: textoValidade(i) }));
  return [...abaixo, ...resto];
};

export const montarRelatorioEstoque = (
  d: RelatorioEstoqueDTO,
  nomeClinica: string | undefined,
  agora: Date = new Date(),
): RelatorioTabular => {
  const hoje = dataBr(d.hoje);
  const cortes = [
    ...(d.abaixoDoMinimo.total > d.abaixoDoMinimo.itens.length
      ? [`abaixo do mínimo: os primeiros ${inteiro(d.abaixoDoMinimo.itens.length)} de ${inteiro(d.abaixoDoMinimo.total)}`]
      : []),
    ...(d.validadeProxima.total > d.validadeProxima.itens.length
      ? [`validade: os primeiros ${inteiro(d.validadeProxima.itens.length)} de ${inteiro(d.validadeProxima.total)}`]
      : []),
  ];
  const linhas: CelulaRelatorio[][] = itensDeAtencao(d).map(({ item: i, situacao }) => [
    i.nomeMaterial,
    nomeCategoria(i.categoria),
    situacao,
    i.quantidadeAtual ?? 0,
    i.quantidadeMinima ?? 0,
    i.unidadeMedida ?? '',
    i.dataValidade,
    i.valorImobilizado,
  ]);
  return {
    titulo: 'Estoque e validade',
    contexto: [
      `Situação em ${hoje}`,
      'itens abaixo do mínimo, vencidos e a vencer em até 90 dias',
      ...cortes,
    ].join(' · '),
    periodo: `Situação em ${hoje}`,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Valor imobilizado',
    resumoValor: d.totais.valorImobilizado,
    resumoTipo: 'moeda',
    resumoLista: [
      { rotulo: 'Valor imobilizado', valor: d.totais.valorImobilizado, tipo: 'moeda' },
      { rotulo: 'Abaixo do mínimo', valor: d.totais.abaixoDoMinimo, tipo: 'inteiro' },
      { rotulo: 'Vencidos', valor: d.totais.vencidos, tipo: 'inteiro' },
      { rotulo: 'Vencem em 90 dias', valor: d.totais.aVencerEm90Dias, tipo: 'inteiro' },
    ],
    colunas: [
      { titulo: 'Material', tipo: 'texto' },
      { titulo: 'Categoria', tipo: 'texto' },
      { titulo: 'Situação', tipo: 'texto' },
      { titulo: 'Quantidade atual', tipo: 'inteiro' },
      { titulo: 'Quantidade mínima', tipo: 'inteiro' },
      { titulo: 'Unidade', tipo: 'texto' },
      { titulo: 'Validade', tipo: 'data' },
      { titulo: 'Valor imobilizado (R$)', tipo: 'moeda' },
    ],
    linhas,
    orientacao: 'landscape',
    aba: 'Estoque',
    tituloDocumento: `Estoque e validade · ${hoje}`,
  };
};

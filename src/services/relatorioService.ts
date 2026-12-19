import { keepPreviousData, useQuery, type QueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  ComparacaoRelatorio,
  FiltroFaixaAtraso,
  FormaPagamentoEnum,
  GranularidadeRelatorio,
  OrigemRelatorio,
  RelatorioDreDTO,
  RelatorioFaturamentoDTO,
  RelatorioFluxoCaixaDTO,
  MesesSemConsulta,
  RelatorioEstoqueDTO,
  RelatorioInadimplenciaDTO,
  RelatorioOrigemPacientesDTO,
  RelatorioProcedimentosDTO,
  RelatorioProdutividadeDentistasDTO,
  RelatorioRetencaoDTO,
} from '../types';

/** Período e comparação (docs/contrato-modulo-relatorios.md, seção 1). */
export interface ParamsPeriodoRelatorio {
  de: string;
  ate: string;
  comparar?: ComparacaoRelatorio;
  /** Só com comparar=CUSTOM. */
  compDe?: string;
  compAte?: string;
}

export interface ParamsProdutividadeDentistas extends ParamsPeriodoRelatorio {
  dentistaId?: string;
}

export interface ParamsFaturamento extends ParamsPeriodoRelatorio {
  granularidade?: GranularidadeRelatorio;
  formaPagamento?: FormaPagamentoEnum;
  origem?: OrigemRelatorio;
}

export interface ParamsFluxoCaixa {
  de: string;
  ate: string;
  granularidade?: GranularidadeRelatorio;
  incluirPrevisto?: boolean;
}

export type ParamsDre = ParamsPeriodoRelatorio;

export interface ParamsInadimplencia {
  /** Data de corte; sem ela, hoje. */
  ate?: string;
  faixa?: FiltroFaixaAtraso;
  pagina?: number;
  tamanho?: number;
}

/** Fase 2: só o período, sem comparação nem série (teto de 60 meses). */
export interface ParamsPeriodoSimples {
  de: string;
  ate: string;
}

export interface ParamsRetencao extends ParamsPeriodoSimples {
  semConsultaHa?: MesesSemConsulta;
  pagina?: number;
  tamanho?: number;
}

/** Tira compDe e compAte fora do CUSTOM (o backend os ignora; assim a chave do cache também não muda à toa). */
const periodo = <T extends ParamsPeriodoRelatorio>(p: T): T => {
  if (p.comparar === 'CUSTOM') return p;
  const { compDe: _de, compAte: _ate, ...resto } = p;
  void _de;
  void _ate;
  return resto as T;
};

export const relatorioService = {
  produtividadeDentistas: async (p: ParamsProdutividadeDentistas) =>
    (await api.get<RelatorioProdutividadeDentistasDTO>('/api/relatorios/produtividade/dentistas', { params: periodo(p) }))
      .data,
  faturamento: async (p: ParamsFaturamento) =>
    (await api.get<RelatorioFaturamentoDTO>('/api/relatorios/faturamento', { params: periodo(p) })).data,
  fluxoCaixa: async (p: ParamsFluxoCaixa) =>
    (await api.get<RelatorioFluxoCaixaDTO>('/api/relatorios/fluxo-caixa', { params: p })).data,
  dre: async (p: ParamsDre) => (await api.get<RelatorioDreDTO>('/api/relatorios/dre', { params: periodo(p) })).data,
  inadimplencia: async (p: ParamsInadimplencia) =>
    (await api.get<RelatorioInadimplenciaDTO>('/api/relatorios/inadimplencia', { params: p })).data,
  procedimentos: async (p: ParamsPeriodoSimples) =>
    (await api.get<RelatorioProcedimentosDTO>('/api/relatorios/procedimentos', { params: p })).data,
  retencao: async (p: ParamsRetencao) =>
    (await api.get<RelatorioRetencaoDTO>('/api/relatorios/retencao', { params: p })).data,
  origemPacientes: async (p: ParamsPeriodoSimples) =>
    (await api.get<RelatorioOrigemPacientesDTO>('/api/relatorios/origem-pacientes', { params: p })).data,
  estoque: async () => (await api.get<RelatorioEstoqueDTO>('/api/relatorios/estoque')).data,
};

export const relatorioKeys = {
  all: ['relatorios'] as const,
  produtividadeDentistas: (p: ParamsProdutividadeDentistas) =>
    [...relatorioKeys.all, 'produtividade-dentistas', periodo(p)] as const,
  faturamento: (p: ParamsFaturamento) => [...relatorioKeys.all, 'faturamento', periodo(p)] as const,
  fluxoCaixa: (p: ParamsFluxoCaixa) => [...relatorioKeys.all, 'fluxo-caixa', p] as const,
  dre: (p: ParamsDre) => [...relatorioKeys.all, 'dre', periodo(p)] as const,
  inadimplencia: (p: ParamsInadimplencia) => [...relatorioKeys.all, 'inadimplencia', p] as const,
  procedimentos: (p: ParamsPeriodoSimples) => [...relatorioKeys.all, 'procedimentos', p] as const,
  retencao: (p: ParamsRetencao) => [...relatorioKeys.all, 'retencao', p] as const,
  origemPacientes: (p: ParamsPeriodoSimples) => [...relatorioKeys.all, 'origem-pacientes', p] as const,
  estoque: () => [...relatorioKeys.all, 'estoque'] as const,
};

/**
 * Depois de mexer em conta a receber ou a pagar (aqui ou por outro usuário), os relatórios financeiros (DRE, fluxo,
 * faturamento, inadimplência e a receita da origem de pacientes) ficam velhos. Os demais da Fase 2 vão junto: são
 * baratos e também mudam com procedimentos gerados pela cobrança. A produtividade por dentista só depende da agenda.
 */
export const invalidarRelatoriosFinanceiros = (qc: QueryClient) =>
  qc.invalidateQueries({
    predicate: (q) => q.queryKey[0] === relatorioKeys.all[0] && q.queryKey[1] !== 'produtividade-dentistas',
  });

/** Relatórios alimentados por um cadastro fora do financeiro (pacientes, agenda, procedimentos, estoque e dentistas). */
export type FonteRelatorio =
  | 'procedimentos'
  | 'retencao'
  | 'origem-pacientes'
  | 'estoque'
  | 'produtividade-dentistas'
  | 'comissoes'
  | 'comissoes-fechamentos'
  | 'comissoes-configuracao'
  | 'comissoes-procedimento'
  | 'comissoes-diarias'
  | 'dentistas-faturamento';

/**
 * Invalida só os relatórios que dependem do cadastro que mudou, no mesmo molde de `invalidarRelatoriosFinanceiros`:
 * paciente → origem e retenção; agendamento → retenção e produtividade por dentista; procedimento → procedimentos e
 * comissões; estoque → estoque; dentista → comissões e faturamento por dentista.
 */
export const invalidarRelatorios = (qc: QueryClient, fontes: readonly FonteRelatorio[]) =>
  qc.invalidateQueries({
    predicate: (q) => q.queryKey[0] === relatorioKeys.all[0] && fontes.some((f) => f === q.queryKey[1]),
  });

/**
 * Opções comuns: ao trocar o filtro, o relatório anterior fica na tela (esmaecido) até chegar o novo. Cada tela tem o
 * próprio estado de erro (inclusive 400 de período e 403 fora do plano), então a falha não derruba a página.
 */
export const opcoesRelatorio = (enabled: boolean) => ({
  enabled,
  placeholderData: keepPreviousData,
  retry: false,
  throwOnError: false,
  staleTime: 30_000,
});

export const useRelatorioProdutividadeDentistas = (p: ParamsProdutividadeDentistas, enabled = true) =>
  useQuery({
    queryKey: relatorioKeys.produtividadeDentistas(p),
    queryFn: () => relatorioService.produtividadeDentistas(p),
    ...opcoesRelatorio(enabled),
  });

export const useRelatorioFaturamento = (p: ParamsFaturamento, enabled = true) =>
  useQuery({
    queryKey: relatorioKeys.faturamento(p),
    queryFn: () => relatorioService.faturamento(p),
    ...opcoesRelatorio(enabled),
  });

export const useRelatorioFluxoCaixa = (p: ParamsFluxoCaixa, enabled = true) =>
  useQuery({
    queryKey: relatorioKeys.fluxoCaixa(p),
    queryFn: () => relatorioService.fluxoCaixa(p),
    ...opcoesRelatorio(enabled),
  });

export const useRelatorioDre = (p: ParamsDre, enabled = true) =>
  useQuery({
    queryKey: relatorioKeys.dre(p),
    queryFn: () => relatorioService.dre(p),
    ...opcoesRelatorio(enabled),
  });

export const useRelatorioInadimplencia = (p: ParamsInadimplencia, enabled = true) =>
  useQuery({
    queryKey: relatorioKeys.inadimplencia(p),
    queryFn: () => relatorioService.inadimplencia(p),
    ...opcoesRelatorio(enabled),
  });

export const useRelatorioProcedimentos = (p: ParamsPeriodoSimples, enabled = true) =>
  useQuery({
    queryKey: relatorioKeys.procedimentos(p),
    queryFn: () => relatorioService.procedimentos(p),
    ...opcoesRelatorio(enabled),
  });

export const useRelatorioRetencao = (p: ParamsRetencao, enabled = true) =>
  useQuery({
    queryKey: relatorioKeys.retencao(p),
    queryFn: () => relatorioService.retencao(p),
    ...opcoesRelatorio(enabled),
  });

export const useRelatorioOrigemPacientes = (p: ParamsPeriodoSimples, enabled = true) =>
  useQuery({
    queryKey: relatorioKeys.origemPacientes(p),
    queryFn: () => relatorioService.origemPacientes(p),
    ...opcoesRelatorio(enabled),
  });

export const useRelatorioEstoque = (enabled = true) =>
  useQuery({
    queryKey: relatorioKeys.estoque(),
    queryFn: () => relatorioService.estoque(),
    ...opcoesRelatorio(enabled),
  });

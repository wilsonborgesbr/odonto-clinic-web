import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { apuracaoMudou, ehConflito } from '../lib/relatorioComissoes';
import type {
  AjusteComissaoProcedimentoRequest,
  BaseComissao,
  ComissaoProcedimentoDTO,
  ConfiguracaoComissaoDTO,
  CriarFechamentoComissaoRequest,
  CatalogoProcedimentosDTO,
  DentistaComissaoDTO,
  DiariaDentista,
  EditarDiariaRequest,
  FechamentoComissaoDTO,
  LancarDiariaRequest,
  LancarDiariasLoteDTO,
  LancarDiariasLoteRequest,
  ListaDiariasDTO,
  ListaFechamentosComissaoDTO,
  ListaSugestoesDiariaDTO,
  PagarFechamentoComissaoRequest,
  RegraComissao,
  RegrasDentistaDTO,
  RelatorioComissoesDTO,
  RelatorioFaturamentoDentistasDTO,
  SalvarRemuneracaoRequest,
  StatusFechamentoComissao,
} from '../types';
import { contaPagarKeys, contaReceberKeys } from './financeiroService';
import {
  invalidarRelatorios,
  invalidarRelatoriosFinanceiros,
  opcoesRelatorio,
  relatorioKeys,
  type ParamsPeriodoSimples,
} from './relatorioService';

// Fase 3 dos relatórios: comissões de dentistas parceiros e faturamento por dentista (contrato, seções 14 a 23).

export interface ParamsComissoes extends ParamsPeriodoSimples {
  /** Com ele, a resposta traz os itens a fechar e os ajustes pendentes do dentista. */
  dentistaId?: string;
}

/** Diárias e sugestões: período como nos relatórios e dentista opcional (seção 26). */
export interface ParamsDiarias extends ParamsPeriodoSimples {
  dentistaId?: string;
}

export interface ParamsFechamentos {
  dentistaId?: string;
  status?: StatusFechamentoComissao;
  pagina?: number;
  tamanho?: number;
}

const BASE = '/api/relatorios';

export const comissaoService = {
  apuracao: async (p: ParamsComissoes) =>
    (await api.get<RelatorioComissoesDTO>(`${BASE}/comissoes`, { params: p })).data,
  fechamentos: async (p: ParamsFechamentos) =>
    (await api.get<ListaFechamentosComissaoDTO>(`${BASE}/comissoes/fechamentos`, { params: p })).data,
  fechamento: async (id: string) =>
    (await api.get<FechamentoComissaoDTO>(`${BASE}/comissoes/fechamentos/${id}`)).data,
  fechar: async (corpo: CriarFechamentoComissaoRequest) =>
    (await api.post<FechamentoComissaoDTO>(`${BASE}/comissoes/fechamentos`, corpo)).data,
  pagar: async (id: string, corpo: PagarFechamentoComissaoRequest) =>
    (await api.post<FechamentoComissaoDTO>(`${BASE}/comissoes/fechamentos/${id}/pagar`, corpo)).data,
  cancelar: async (id: string) =>
    (await api.post<FechamentoComissaoDTO>(`${BASE}/comissoes/fechamentos/${id}/cancelar`)).data,
  configuracao: async () => (await api.get<ConfiguracaoComissaoDTO>(`${BASE}/comissoes/configuracao`)).data,
  catalogoProcedimentos: async () =>
    (await api.get<CatalogoProcedimentosDTO>(`${BASE}/comissoes/catalogo-procedimentos`)).data,
  salvarRegras: async (dentistaId: string, regras: RegraComissao[]) =>
    (await api.put<RegrasDentistaDTO>(`${BASE}/comissoes/dentistas/${dentistaId}/regras`, { regras })).data,
  salvarBase: async (baseComissao: BaseComissao) =>
    (await api.put<ConfiguracaoComissaoDTO>(`${BASE}/comissoes/configuracao`, { baseComissao })).data,
  salvarPercentualDentista: async (dentistaId: string, percentualComissaoPadrao: number | null) =>
    (await api.put<DentistaComissaoDTO>(`${BASE}/comissoes/dentistas/${dentistaId}`, { percentualComissaoPadrao })).data,
  procedimento: async (id: string) =>
    (await api.get<ComissaoProcedimentoDTO>(`${BASE}/comissoes/procedimentos/${id}`)).data,
  salvarAjusteProcedimento: async (id: string, corpo: AjusteComissaoProcedimentoRequest) =>
    (await api.put<ComissaoProcedimentoDTO>(`${BASE}/comissoes/procedimentos/${id}`, corpo))
      .data,
  salvarRemuneracao: async (dentistaId: string, corpo: SalvarRemuneracaoRequest) =>
    (await api.put<DentistaComissaoDTO>(`${BASE}/comissoes/dentistas/${dentistaId}/remuneracao`, corpo)).data,
  diarias: async (p: ParamsDiarias) =>
    (await api.get<ListaDiariasDTO>(`${BASE}/comissoes/diarias`, { params: p })).data,
  sugestoesDiarias: async (p: ParamsDiarias) =>
    (await api.get<ListaSugestoesDiariaDTO>(`${BASE}/comissoes/diarias/sugestoes`, { params: p })).data,
  lancarDiaria: async (corpo: LancarDiariaRequest) =>
    (await api.post<DiariaDentista>(`${BASE}/comissoes/diarias`, corpo)).data,
  lancarDiariasLote: async (corpo: LancarDiariasLoteRequest) =>
    (await api.post<LancarDiariasLoteDTO>(`${BASE}/comissoes/diarias/lote`, corpo)).data,
  editarDiaria: async (id: string, corpo: EditarDiariaRequest) =>
    (await api.put<DiariaDentista>(`${BASE}/comissoes/diarias/${id}`, corpo)).data,
  excluirDiaria: async (id: string) => {
    await api.delete(`${BASE}/comissoes/diarias/${id}`);
  },
  faturamentoDentistas: async (p: ParamsPeriodoSimples) =>
    (await api.get<RelatorioFaturamentoDentistasDTO>(`${BASE}/dentistas/faturamento`, { params: p })).data,
};

/** Tudo sob `relatorios`: a invalidação dos relatórios financeiros (contas a receber e a pagar) alcança estas chaves. */
export const comissaoKeys = {
  apuracao: (p: ParamsComissoes) => [...relatorioKeys.all, 'comissoes', p] as const,
  fechamentos: (p: ParamsFechamentos) => [...relatorioKeys.all, 'comissoes-fechamentos', 'lista', p] as const,
  fechamento: (id: string) => [...relatorioKeys.all, 'comissoes-fechamentos', 'detalhe', id] as const,
  configuracao: () => [...relatorioKeys.all, 'comissoes-configuracao'] as const,
  catalogo: () => [...relatorioKeys.all, 'comissoes-catalogo'] as const,
  procedimento: (id: string) => [...relatorioKeys.all, 'comissoes-procedimento', id] as const,
  faturamentoDentistas: (p: ParamsPeriodoSimples) => [...relatorioKeys.all, 'dentistas-faturamento', p] as const,
  diarias: (p: ParamsDiarias) => [...relatorioKeys.all, 'comissoes-diarias', 'lista', p] as const,
  sugestoesDiarias: (p: ParamsDiarias) => [...relatorioKeys.all, 'comissoes-diarias', 'sugestoes', p] as const,
};

// ---------------------------------------------------------------- consultas

export const useApuracaoComissoes = (p: ParamsComissoes, enabled = true) =>
  useQuery({
    queryKey: comissaoKeys.apuracao(p),
    queryFn: () => comissaoService.apuracao(p),
    ...opcoesRelatorio(enabled),
  });

export const useFechamentosComissao = (p: ParamsFechamentos, enabled = true) =>
  useQuery({
    queryKey: comissaoKeys.fechamentos(p),
    queryFn: () => comissaoService.fechamentos(p),
    ...opcoesRelatorio(enabled),
  });

export const useFechamentoComissao = (id: string | null) =>
  useQuery({
    queryKey: comissaoKeys.fechamento(id ?? ''),
    queryFn: () => comissaoService.fechamento(id ?? ''),
    enabled: !!id,
    retry: false,
    throwOnError: false,
    staleTime: 30_000,
  });

/** Catálogo fixo de procedimentos por especialidade (seção 30): muda só com nova versão do sistema. */
export const useCatalogoProcedimentos = (enabled = true) =>
  useQuery({
    queryKey: comissaoKeys.catalogo(),
    queryFn: comissaoService.catalogoProcedimentos,
    enabled,
    staleTime: Infinity,
    retry: false,
    throwOnError: false,
  });

export const useConfiguracaoComissao = (enabled = true) =>
  useQuery({
    queryKey: comissaoKeys.configuracao(),
    queryFn: comissaoService.configuracao,
    enabled,
    retry: false,
    throwOnError: false,
    staleTime: 60_000,
  });

export const useComissaoProcedimento = (id: string | undefined, enabled = true) =>
  useQuery({
    queryKey: comissaoKeys.procedimento(id ?? ''),
    queryFn: () => comissaoService.procedimento(id ?? ''),
    enabled: enabled && !!id,
    retry: false,
    throwOnError: false,
    staleTime: 30_000,
  });

export const useFaturamentoDentistas = (p: ParamsPeriodoSimples, enabled = true) =>
  useQuery({
    queryKey: comissaoKeys.faturamentoDentistas(p),
    queryFn: () => comissaoService.faturamentoDentistas(p),
    ...opcoesRelatorio(enabled),
  });

export const useDiarias = (p: ParamsDiarias, enabled = true) =>
  useQuery({
    queryKey: comissaoKeys.diarias(p),
    queryFn: () => comissaoService.diarias(p),
    ...opcoesRelatorio(enabled),
  });

export const useSugestoesDiarias = (p: ParamsDiarias, enabled = true) =>
  useQuery({
    queryKey: comissaoKeys.sugestoesDiarias(p),
    queryFn: () => comissaoService.sugestoesDiarias(p),
    ...opcoesRelatorio(enabled),
  });

// ---------------------------------------------------------------- mutações

/**
 * Conflito: outro pedido mudou a apuração ou o fechamento ao mesmo tempo; as listas também ficaram velhas. No fechar,
 * vale também o 400 de regra (outra aba fechou antes: "nada a fechar").
 */
const invalidarNoConflito = (qc: QueryClient, erro: unknown, mudou: (e: unknown) => boolean = ehConflito) => {
  if (mudou(erro)) {
    void invalidarRelatorios(qc, ['comissoes', 'comissoes-fechamentos', 'comissoes-diarias']);
  }
};

/** Fechar ou cancelar mexe na apuração (já fechada e a fechar) e na lista de fechamentos. */
export const useFecharComissao = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: comissaoService.fechar,
    onSuccess: () => invalidarRelatorios(qc, ['comissoes', 'comissoes-fechamentos', 'comissoes-diarias']),
    onError: (e) => invalidarNoConflito(qc, e, apuracaoMudou),
  });
};

export const useCancelarFechamento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: comissaoService.cancelar,
    onSuccess: (f) => {
      qc.setQueryData(comissaoKeys.fechamento(f.id), f);
      // Cancelar libera as diárias (voltam a ABERTA)
      return invalidarRelatorios(qc, ['comissoes', 'comissoes-fechamentos', 'comissoes-diarias']);
    },
    onError: (e) => invalidarNoConflito(qc, e),
  });
};

/** Pagar lança a conta a pagar do repasse (categoria COMISSAO): o financeiro e o DRE mudam junto. */
export const usePagarFechamento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, corpo }: { id: string; corpo: PagarFechamentoComissaoRequest }) => comissaoService.pagar(id, corpo),
    onSuccess: (f) => {
      qc.setQueryData(comissaoKeys.fechamento(f.id), f);
      return Promise.all([qc.invalidateQueries({ queryKey: contaPagarKeys.all }), invalidarRelatoriosFinanceiros(qc)]);
    },
    onError: (e) => invalidarNoConflito(qc, e),
  });
};

/** A base, os percentuais e o modelo de repasse mudam o repasse de tudo que ainda não foi fechado. */
const FONTES_CONFIGURACAO = [
  'comissoes',
  'comissoes-configuracao',
  'comissoes-procedimento',
  'comissoes-diarias',
  'dentistas-faturamento',
] as const;

export const useSalvarBaseComissao = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: comissaoService.salvarBase,
    onSuccess: (config) => {
      qc.setQueryData(comissaoKeys.configuracao(), config);
      return invalidarRelatorios(qc, FONTES_CONFIGURACAO);
    },
  });
};

export const useSalvarPercentualDentista = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ dentistaId, percentual }: { dentistaId: string; percentual: number | null }) =>
      comissaoService.salvarPercentualDentista(dentistaId, percentual),
    onSuccess: () => invalidarRelatorios(qc, FONTES_CONFIGURACAO),
  });
};

/** O percentual do procedimento vai também para as contas a receber dele. */
export const useSalvarAjusteProcedimento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, corpo }: { id: string; corpo: AjusteComissaoProcedimentoRequest }) =>
      comissaoService.salvarAjusteProcedimento(id, corpo),
    onSuccess: (r) => {
      qc.setQueryData(comissaoKeys.procedimento(r.procedimentoId), r);
      return Promise.all([
        qc.invalidateQueries({ queryKey: contaReceberKeys.all }),
        invalidarRelatorios(qc, ['comissoes', 'dentistas-faturamento']),
      ]);
    },
  });
};

/** O modelo e o valor da diária mudam a apuração, as sugestões (só para quem recebe diária) e o faturamento. */
export const useSalvarRemuneracao = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ dentistaId, corpo }: { dentistaId: string; corpo: SalvarRemuneracaoRequest }) =>
      comissaoService.salvarRemuneracao(dentistaId, corpo),
    onSuccess: () => invalidarRelatorios(qc, FONTES_CONFIGURACAO),
  });
};

/** Lançar, editar ou excluir diária muda a lista, as sugestões, a apuração e o faturamento por dentista. */
const FONTES_DIARIAS = ['comissoes', 'comissoes-diarias', 'dentistas-faturamento'] as const;

const opcoesDiaria = (qc: QueryClient) => ({
  onSuccess: () => invalidarRelatorios(qc, FONTES_DIARIAS),
  // 409 (já existe diária no dia, ou diária entrou num fechamento): a lista na tela ficou velha
  onError: (e: unknown) => {
    if (ehConflito(e)) void invalidarRelatorios(qc, FONTES_DIARIAS);
  },
});

export const useLancarDiaria = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: comissaoService.lancarDiaria, ...opcoesDiaria(qc) });
};

export const useLancarDiariasLote = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: comissaoService.lancarDiariasLote, ...opcoesDiaria(qc) });
};

export const useEditarDiaria = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, corpo }: { id: string; corpo: EditarDiariaRequest }) => comissaoService.editarDiaria(id, corpo),
    ...opcoesDiaria(qc),
  });
};

export const useExcluirDiaria = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: comissaoService.excluirDiaria, ...opcoesDiaria(qc) });
};

/** As regras mudam o resumo da configuração e o que a ficha do procedimento diz que a regra daria (seção 33). */
export const useSalvarRegras = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ dentistaId, regras }: { dentistaId: string; regras: RegraComissao[] }) =>
      comissaoService.salvarRegras(dentistaId, regras),
    onSuccess: () => invalidarRelatorios(qc, FONTES_CONFIGURACAO),
  });
};

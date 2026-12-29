import { useMemo } from 'react';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { api } from '../lib/api';
import { semDerrubar } from '../lib/erros';
import type { OpcoesConsulta } from '../lib/erros';
import type {
  ExclusaoPacienteRequest,
  ExclusaoPacienteResposta,
  Paciente,
  PacienteListagemDTO,
  PacienteResumo,
  PageResponse,
  ResumoExclusaoPaciente,
  PendenciaGoogle,
} from '../types';
import { cadastroKeys } from './cadastroService';
import { invalidarRelatorios } from './relatorioService';

// Ids por requisição em GET /api/pacientes/resumo. O backend aceita até 200, mas 200 ObjectIds
// na query string (~5 KB+) somados ao JWT podem estourar o limite de 8 KB de header do Tomcat.
const RESUMO_MAX_IDS = 50;

export interface ListarPacientesParams {
  pagina?: number;
  tamanho?: number;
  /** Ordenação, ex.: 'createdAt,desc'. */
  ordem?: string;
  nome?: string;
  /** Só cadastros a partir deste dia (YYYY-MM-DD). */
  desde?: string;
}

export const pacienteService = {
  listar: async (params: ListarPacientesParams = {}) => {
    const { data } = await api.get<PageResponse<PacienteListagemDTO>>('/api/pacientes', {
      params: {
        pagina: params.pagina,
        tamanho: params.tamanho,
        ordem: params.ordem,
        nome: params.nome?.trim() || undefined,
        desde: params.desde,
      },
    });
    return data;
  },
  buscarPorId: async (id: string) => {
    const { data } = await api.get<Paciente>(`/api/pacientes/${id}`);
    return data;
  },
  resumo: async (ids: string[]) => {
    const { data } = await api.get<PacienteResumo[]>('/api/pacientes/resumo', {
      params: { ids: ids.join(',') },
    });
    return data;
  },
  criar: async (p: Paciente) => (await api.post<Paciente>('/api/pacientes', p)).data,
  atualizar: async (id: string, p: Paciente) =>
    (await api.put<Paciente>(`/api/pacientes/${id}`, p)).data,
  listarInativas: async ({ pagina, tamanho, nome }: { pagina: number; tamanho: number; nome?: string }) =>
    (await api.get<PageResponse<PacienteListagemDTO>>('/api/pacientes/inativas', {
      params: { page: pagina, size: tamanho, nome: nome || undefined },
    })).data,
  reativar: async (id: string) => (await api.patch<Paciente>(`/api/pacientes/${id}/reativar`)).data,
  eventosPendentes: async () =>
    (await api.get<PendenciaGoogle[]>('/api/pacientes/exclusoes/pendentes')).data,
  resolverEvento: async ({ exclusaoId, eventoId }: { exclusaoId: string; eventoId: string }) => {
    await api.post(`/api/pacientes/exclusoes/${exclusaoId}/eventos/${encodeURIComponent(eventoId)}/resolvido`);
  },
  resumoExclusao: async (id: string) =>
    (await api.get<ResumoExclusaoPaciente>(`/api/pacientes/${id}/exclusao/resumo`)).data,
  excluir: async (id: string, dados: ExclusaoPacienteRequest) =>
    (await api.post<ExclusaoPacienteResposta>(`/api/pacientes/${id}/exclusao`, dados)).data,
};

export const pacienteKeys = {
  all: ['pacientes'] as const,
  lists: () => [...pacienteKeys.all, 'list'] as const,
  list: (p: ListarPacientesParams) => [...pacienteKeys.lists(), p] as const,
  details: () => [...pacienteKeys.all, 'detail'] as const,
  detail: (id: string) => [...pacienteKeys.details(), id] as const,
  nomes: () => [...pacienteKeys.all, 'nomes'] as const,
  nomesBloco: (ids: string[]) => [...pacienteKeys.nomes(), ids] as const,
  resumoExclusao: (id: string) => [...pacienteKeys.all, 'exclusao', id] as const,
  // Dentro de lists(): o que atualiza a lista atualiza também as inativas
  inativas: (p: object) => [...pacienteKeys.lists(), 'inativas', p] as const,
  eventosPendentes: () => [...pacienteKeys.all, 'eventos-pendentes'] as const,
};

export const usePacientes = (
  params: ListarPacientesParams,
  options?: OpcoesConsulta,
) =>
  useQuery({
    queryKey: pacienteKeys.list(params),
    queryFn: () => pacienteService.listar(params),
    placeholderData: (prev) => prev,
    enabled: options?.enabled ?? true,
    ...semDerrubar(options?.auxiliar),
  });

const combineNomes = (results: UseQueryResult<PacienteResumo[]>[]) => {
  const nomes = new Map<string, string>();
  // Resumo completo (celular e versão da foto) para a agenda, sem GET do cadastro por agendamento
  const resumos = new Map<string, PacienteResumo>();
  results.forEach((r) =>
    r.data?.forEach((p) => {
      nomes.set(p.id, p.nomeCompleto);
      resumos.set(p.id, p);
    }),
  );
  return {
    nomes,
    resumos,
    isLoading: results.some((r) => r.isLoading),
    isError: results.some((r) => r.isError),
  };
};

/**
 * Resolve id → nome de paciente só para os ids informados (GET /api/pacientes/resumo).
 * Os ids são deduplicados e ordenados, então a chave de cache não depende da ordem em que
 * chegam; acima de 50 ids a busca é dividida em blocos (uma requisição por bloco).
 */
export const usePacienteNomes = (
  ids: ReadonlyArray<string | null | undefined>,
  options?: OpcoesConsulta,
) => {
  const idsKey = ids.filter(Boolean).join(',');
  const blocos = useMemo(() => {
    const unicos = [...new Set(idsKey ? idsKey.split(',') : [])].sort();
    const out: string[][] = [];
    for (let i = 0; i < unicos.length; i += RESUMO_MAX_IDS) {
      out.push(unicos.slice(i, i + RESUMO_MAX_IDS));
    }
    return out;
  }, [idsKey]);

  return useQueries({
    queries: blocos.map((bloco) => ({
      queryKey: pacienteKeys.nomesBloco(bloco),
      queryFn: () => pacienteService.resumo(bloco),
      placeholderData: (prev: PacienteResumo[] | undefined) => prev,
      enabled: options?.enabled ?? true,
      ...semDerrubar(options?.auxiliar),
    })),
    combine: combineNomes,
  });
};

export const usePaciente = (id: string | undefined) =>
  useQuery({
    queryKey: pacienteKeys.detail(id ?? ''),
    queryFn: () => pacienteService.buscarPorId(id!),
    enabled: !!id,
  });

export const useCriarPaciente = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: pacienteService.criar,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: pacienteKeys.lists() });
      qc.invalidateQueries({ queryKey: cadastroKeys.pendencias() });
      void invalidarRelatorios(qc, ['origem-pacientes', 'retencao']);
    },
  });
};

export const useAtualizarPaciente = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, paciente }: { id: string; paciente: Paciente }) =>
      pacienteService.atualizar(id, paciente),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: cadastroKeys.pendencias() });
      qc.invalidateQueries({ queryKey: pacienteKeys.lists() });
      qc.invalidateQueries({ queryKey: pacienteKeys.detail(vars.id) });
      qc.invalidateQueries({ queryKey: pacienteKeys.nomes() });
      void invalidarRelatorios(qc, ['origem-pacientes', 'retencao']);
    },
  });
};

/** O que será apagado. Sempre lido de novo ao abrir a janela. */
export const useResumoExclusaoPaciente = (id: string, ativo: boolean) =>
  useQuery({
    queryKey: pacienteKeys.resumoExclusao(id),
    queryFn: () => pacienteService.resumoExclusao(id),
    enabled: ativo,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

/** Exclusão definitiva (docs/contrato-exclusao-paciente.md). O resto do que há em memória é descartado pela janela. */
export const useExcluirPaciente = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dados }: { id: string; dados: ExclusaoPacienteRequest }) => pacienteService.excluir(id, dados),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: pacienteKeys.lists() });
    },
  });
};

/** Fichas marcadas como inativas antes da exclusão definitiva (só proprietário e sócio). */
export const useFichasInativas = (
  params: { pagina: number; tamanho: number; nome?: string },
  enabled: boolean,
) =>
  useQuery({
    queryKey: pacienteKeys.inativas(params),
    queryFn: () => pacienteService.listarInativas(params),
    placeholderData: (prev) => prev,
    enabled,
    ...semDerrubar(true),
  });

export const useReativarPaciente = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: pacienteService.reativar,
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: pacienteKeys.lists() });
      qc.invalidateQueries({ queryKey: pacienteKeys.detail(id) });
      qc.invalidateQueries({ queryKey: cadastroKeys.pendencias() });
      void invalidarRelatorios(qc, ['origem-pacientes', 'retencao']);
    },
  });
};

export const useEventosGooglePendentes = (enabled: boolean) =>
  useQuery({
    queryKey: pacienteKeys.eventosPendentes(),
    queryFn: pacienteService.eventosPendentes,
    enabled,
    ...semDerrubar(true),
  });

export const useResolverEventoGoogle = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: pacienteService.resolverEvento,
    onSettled: () => qc.invalidateQueries({ queryKey: pacienteKeys.eventosPendentes() }),
  });
};

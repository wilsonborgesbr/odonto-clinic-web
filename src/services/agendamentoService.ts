import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { semDerrubar } from '../lib/erros';
import type { OpcoesConsulta } from '../lib/erros';
import { produtividadeKeys } from './produtividadeService';
import { invalidarRelatorios } from './relatorioService';
import type { Agendamento, PageResponse, ProcedimentoAprovado } from '../types';

export interface ListarAgendamentosParams {
  pagina?: number;
  tamanho?: number;
  ordem?: string;
  /** Dia inicial (AAAA-MM-DD, inclusivo), no calendário da clínica. */
  de?: string;
  /** Dia final (AAAA-MM-DD, inclusivo). */
  ate?: string;
}

export const agendamentoService = {
  listar: async (params: ListarAgendamentosParams = {}) => {
    const { data } = await api.get<PageResponse<Agendamento>>('/api/agendamentos', {
      params: {
        pagina: params.pagina,
        tamanho: params.tamanho,
        ordem: params.ordem,
        de: params.de,
        ate: params.ate,
      },
    });
    return data;
  },
  buscarPorId: async (id: string) =>
    (await api.get<Agendamento>(`/api/agendamentos/${id}`)).data,
  listarPorPaciente: async (pacienteId: string) =>
    (await api.get<Agendamento[]>(`/api/agendamentos/paciente/${pacienteId}`)).data,
  listarPorDentista: async (dentistaId: string) =>
    (await api.get<Agendamento[]>(`/api/agendamentos/dentista/${dentistaId}`)).data,
  criar: async (a: Agendamento) => (await api.post<Agendamento>('/api/agendamentos', a)).data,
  atualizar: async (id: string, a: Agendamento) =>
    (await api.put<Agendamento>(`/api/agendamentos/${id}`, a)).data,
  excluir: async (id: string) => {
    await api.delete(`/api/agendamentos/${id}`);
  },
  /** Registra que a confirmação foi enviada pelo WhatsApp; devolve o agendamento atualizado. */
  marcarConfirmacaoEnviada: async (id: string) =>
    (await api.post<Agendamento>(`/api/agendamentos/${id}/confirmacao-enviada`)).data,
};

/** Procedimentos de orçamento aprovado que ainda pedem consulta. A recepção acessa; não traz valor. */
export const useProcedimentosAprovados = (pacienteId: string | undefined) =>
  useQuery({
    queryKey: [...agendamentoKeys.all, 'aprovados', pacienteId ?? ''],
    queryFn: async () =>
      (await api.get<ProcedimentoAprovado[]>('/api/agendamentos/procedimentos-aprovados', { params: { pacienteId } })).data,
    enabled: !!pacienteId,
    // Se falhar, o formulário continua aberto e avisa, com nova tentativa
    throwOnError: false,
    retry: 1,
  });

export const agendamentoKeys = {
  all: ['agendamentos'] as const,
  lists: () => [...agendamentoKeys.all, 'list'] as const,
  list: (p: ListarAgendamentosParams) => [...agendamentoKeys.lists(), p] as const,
  detail: (id: string) => [...agendamentoKeys.all, 'detail', id] as const,
  byPaciente: (pid: string) => [...agendamentoKeys.all, 'byPaciente', pid] as const,
  byDentista: (did: string) => [...agendamentoKeys.all, 'byDentista', did] as const,
};

export const useAgendamentos = (
  params: ListarAgendamentosParams,
  options?: OpcoesConsulta,
) =>
  useQuery({
    queryKey: agendamentoKeys.list(params),
    queryFn: () => agendamentoService.listar(params),
    placeholderData: (prev) => prev,
    enabled: options?.enabled ?? true,
    ...semDerrubar(options?.auxiliar),
  });

export const useAgendamento = (id: string | undefined) =>
  useQuery({
    queryKey: agendamentoKeys.detail(id ?? ''),
    queryFn: () => agendamentoService.buscarPorId(id!),
    enabled: !!id,
  });

export const useAgendamentosPorPaciente = (
  pacienteId: string | undefined,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: agendamentoKeys.byPaciente(pacienteId ?? ''),
    queryFn: () => agendamentoService.listarPorPaciente(pacienteId!),
    enabled: !!pacienteId && (options?.enabled ?? true),
  });

export const useAgendamentosPorDentista = (
  dentistaId: string | undefined,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: agendamentoKeys.byDentista(dentistaId ?? ''),
    queryFn: () => agendamentoService.listarPorDentista(dentistaId!),
    enabled: !!dentistaId && (options?.enabled ?? true),
  });

export const useCriarAgendamento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: agendamentoService.criar,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: agendamentoKeys.all });
      qc.invalidateQueries({ queryKey: produtividadeKeys.all });
      void invalidarRelatorios(qc, ['retencao', 'produtividade-dentistas', 'comissoes-diarias']);
    },
  });
};

export const useAtualizarAgendamento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, agendamento }: { id: string; agendamento: Agendamento }) =>
      agendamentoService.atualizar(id, agendamento),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: agendamentoKeys.all });
      qc.invalidateQueries({ queryKey: produtividadeKeys.all });
      void invalidarRelatorios(qc, ['retencao', 'produtividade-dentistas', 'comissoes-diarias']);
    },
  });
};

export const useExcluirAgendamento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: agendamentoService.excluir,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: agendamentoKeys.all });
      qc.invalidateQueries({ queryKey: produtividadeKeys.all });
      void invalidarRelatorios(qc, ['retencao', 'produtividade-dentistas', 'comissoes-diarias']);
    },
  });
};

export const useMarcarConfirmacaoEnviada = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: agendamentoService.marcarConfirmacaoEnviada,
    onSuccess: () => qc.invalidateQueries({ queryKey: agendamentoKeys.all }),
  });
};

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api } from '../lib/api';
import { semDerrubar } from '../lib/erros';
import { invalidarRelatoriosFinanceiros } from './relatorioService';
import type { OpcoesConsulta } from '../lib/erros';
import type {
  ContaPagar,
  ContaReceber,
  RegistrarRecebimentoRequest,
  StatusFinanceiroEnum,
  VersaoFinanceiroDTO,
} from '../types';

// ============ CONTAS A RECEBER ============

export const contaReceberService = {
  listar: async () => (await api.get<ContaReceber[]>('/api/contas-receber')).data,
  buscarPorId: async (id: string) =>
    (await api.get<ContaReceber>(`/api/contas-receber/${id}`)).data,
  buscarPorPaciente: async (pacienteId: string) =>
    (await api.get<ContaReceber[]>(`/api/contas-receber/paciente/${pacienteId}`)).data,
  buscarPorStatus: async (status: StatusFinanceiroEnum) =>
    (await api.get<ContaReceber[]>(`/api/contas-receber/status/${status}`)).data,
  criar: async (c: ContaReceber) =>
    (await api.post<ContaReceber>('/api/contas-receber', c)).data,
  atualizar: async (id: string, c: ContaReceber) =>
    (await api.put<ContaReceber>(`/api/contas-receber/${id}`, c)).data,
  /** Baixa manual com corpo JSON: a forma usada fica gravada no recebimento (o contrato antigo, ?valor=, não a guardava). */
  registrarPagamento: async (id: string, corpo: RegistrarRecebimentoRequest) =>
    (await api.patch<ContaReceber>(`/api/contas-receber/${id}/pagamento`, corpo)).data,
  excluir: async (id: string) => {
    await api.delete(`/api/contas-receber/${id}`);
  },
};

export const contaReceberKeys = {
  all: ['contas-receber'] as const,
  lists: () => [...contaReceberKeys.all, 'list'] as const,
  byPaciente: (pid: string) => [...contaReceberKeys.all, 'byPaciente', pid] as const,
  byStatus: (s: StatusFinanceiroEnum) => [...contaReceberKeys.all, 'byStatus', s] as const,
  detail: (id: string) => [...contaReceberKeys.all, 'detail', id] as const,
};

export const useContasReceber = (options?: OpcoesConsulta) =>
  useQuery({
    queryKey: contaReceberKeys.lists(),
    queryFn: contaReceberService.listar,
    enabled: options?.enabled ?? true,
    ...semDerrubar(options?.auxiliar),
  });

export const useContasReceberPorPaciente = (pacienteId: string | undefined, options?: OpcoesConsulta) =>
  useQuery({
    queryKey: contaReceberKeys.byPaciente(pacienteId ?? ''),
    queryFn: () => contaReceberService.buscarPorPaciente(pacienteId!),
    enabled: !!pacienteId && (options?.enabled ?? true),
    ...semDerrubar(options?.auxiliar),
  });

export const useCriarContaReceber = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: contaReceberService.criar,
    onSuccess: () =>
      Promise.all([qc.invalidateQueries({ queryKey: contaReceberKeys.all }), invalidarRelatoriosFinanceiros(qc)]),
  });
};

export const useAtualizarContaReceber = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, conta }: { id: string; conta: ContaReceber }) =>
      contaReceberService.atualizar(id, conta),
    onSuccess: () =>
      Promise.all([qc.invalidateQueries({ queryKey: contaReceberKeys.all }), invalidarRelatoriosFinanceiros(qc)]),
  });
};

export const useRegistrarPagamento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, corpo }: { id: string; corpo: RegistrarRecebimentoRequest }) =>
      contaReceberService.registrarPagamento(id, corpo),
    onSuccess: () =>
      Promise.all([qc.invalidateQueries({ queryKey: contaReceberKeys.all }), invalidarRelatoriosFinanceiros(qc)]),
  });
};

export const useExcluirContaReceber = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: contaReceberService.excluir,
    onSuccess: () =>
      Promise.all([qc.invalidateQueries({ queryKey: contaReceberKeys.all }), invalidarRelatoriosFinanceiros(qc)]),
  });
};

// ============ CONTAS A PAGAR ============

export const contaPagarService = {
  listar: async () => (await api.get<ContaPagar[]>('/api/contas-pagar')).data,
  buscarPorId: async (id: string) => (await api.get<ContaPagar>(`/api/contas-pagar/${id}`)).data,
  buscarPorStatus: async (status: StatusFinanceiroEnum) =>
    (await api.get<ContaPagar[]>(`/api/contas-pagar/status/${status}`)).data,
  criar: async (c: ContaPagar) => (await api.post<ContaPagar>('/api/contas-pagar', c)).data,
  atualizar: async (id: string, c: ContaPagar) =>
    (await api.put<ContaPagar>(`/api/contas-pagar/${id}`, c)).data,
  excluir: async (id: string) => {
    await api.delete(`/api/contas-pagar/${id}`);
  },
};

export const contaPagarKeys = {
  all: ['contas-pagar'] as const,
  lists: () => [...contaPagarKeys.all, 'list'] as const,
  detail: (id: string) => [...contaPagarKeys.all, 'detail', id] as const,
};

export const useContasPagar = (options?: OpcoesConsulta) =>
  useQuery({
    queryKey: contaPagarKeys.lists(),
    queryFn: contaPagarService.listar,
    enabled: options?.enabled ?? true,
    ...semDerrubar(options?.auxiliar),
  });

export const useCriarContaPagar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: contaPagarService.criar,
    onSuccess: () =>
      Promise.all([qc.invalidateQueries({ queryKey: contaPagarKeys.all }), invalidarRelatoriosFinanceiros(qc)]),
  });
};

export const useAtualizarContaPagar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, conta }: { id: string; conta: ContaPagar }) =>
      contaPagarService.atualizar(id, conta),
    onSuccess: () =>
      Promise.all([qc.invalidateQueries({ queryKey: contaPagarKeys.all }), invalidarRelatoriosFinanceiros(qc)]),
  });
};

export const useExcluirContaPagar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: contaPagarService.excluir,
    onSuccess: () =>
      Promise.all([qc.invalidateQueries({ queryKey: contaPagarKeys.all }), invalidarRelatoriosFinanceiros(qc)]),
  });
};

// ============ VERSÃO DO FINANCEIRO ============

export const financeiroVersaoService = {
  versao: async () => (await api.get<VersaoFinanceiroDTO>('/api/financeiro/versao')).data,
};

export const financeiroVersaoKeys = {
  versao: () => ['financeiro', 'versao'] as const,
};

/** Recusa que não passa sozinha (sem permissão, plano, rota ausente): parar de perguntar. */
const recusaDefinitiva = (erro: unknown) => erro instanceof ApiError && erro.status >= 400 && erro.status < 500;

/**
 * Número que sobe a cada mudança nas contas da clínica (de qualquer usuário ou do Asaas). Lido a cada 10 s só com a aba
 * visível (o React Query pausa em segundo plano); é uma leitura por id no banco, sem ir ao Asaas.
 */
export const useVersaoFinanceiro = (enabled = true) =>
  useQuery({
    queryKey: financeiroVersaoKeys.versao(),
    queryFn: financeiroVersaoService.versao,
    enabled,
    retry: false,
    refetchInterval: (query) => (recusaDefinitiva(query.state.error) ? false : 10_000),
    // Ao voltar para a aba, confere na hora em vez de esperar o próximo intervalo
    staleTime: 0,
    refetchOnWindowFocus: true,
    ...semDerrubar(true),
  });

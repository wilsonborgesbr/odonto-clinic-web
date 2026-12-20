import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { odontogramaKeys } from './odontogramaService';
import { contaReceberKeys } from './financeiroService';
import { invalidarRelatorios, invalidarRelatoriosFinanceiros } from './relatorioService';
import { asaasFinanceiroKeys } from './asaasFinanceiroService';
import type {
  ContaReceber,
  NomeProcedimentoEnum,
  Procedimento,
  ValorSugeridoDTO,
  VincularOdontogramaRequest,
  VincularOdontogramaResponse,
} from '../types';

export const procedimentoService = {
  /** Valor da tabela do convênio (convenioId ausente: o do paciente). Campos de valor nulos fora da tabela. */
  valorSugerido: async (p: { pacienteId: string; nomeProcedimento: NomeProcedimentoEnum; convenioId?: string; particular?: boolean }) =>
    (await api.get<ValorSugeridoDTO>('/api/procedimentos/valor-sugerido', { params: p })).data,
  vincularOdontograma: async (id: string, req: VincularOdontogramaRequest) =>
    (await api.post<VincularOdontogramaResponse>(`/api/procedimentos/${id}/vincular-odontograma`, req)).data,
  listarPorPaciente: async (pacienteId: string) =>
    (await api.get<Procedimento[]>(`/api/procedimentos/paciente/${pacienteId}`)).data,
  buscarPorId: async (id: string) => (await api.get<Procedimento>(`/api/procedimentos/${id}`)).data,
  criar: async (p: Procedimento) => (await api.post<Procedimento>('/api/procedimentos', p)).data,
  atualizar: async (id: string, p: Procedimento) =>
    (await api.put<Procedimento>(`/api/procedimentos/${id}`, p)).data,
  excluir: async (id: string) => {
    await api.delete(`/api/procedimentos/${id}`);
  },
  /** Contas a receber de um procedimento que ainda não tem nenhuma (mesma regra do cadastro: uma por parcela). */
  gerarContasReceber: async ({ id, dataPrimeiroVencimento }: { id: string; dataPrimeiroVencimento: string }) =>
    (await api.post<ContaReceber[]>(`/api/procedimentos/${encodeURIComponent(id)}/contas-receber`, { dataPrimeiroVencimento }))
      .data,
};

export const procedimentoKeys = {
  all: ['procedimentos'] as const,
  byPaciente: (pid: string) => [...procedimentoKeys.all, 'byPaciente', pid] as const,
  detail: (id: string) => [...procedimentoKeys.all, 'detail', id] as const,
};

/**
 * Busca o valor sugerido ao escolher o procedimento ou o convênio: pela cache do React Query, sem efeito na tela.
 * Devolve null se a busca falhar (o campo de valor continua livre).
 */
export const useBuscarValorSugerido = () => {
  const qc = useQueryClient();
  return useCallback(
    async (p: { pacienteId: string; nomeProcedimento: NomeProcedimentoEnum; convenioId?: string; particular?: boolean }) => {
      try {
        return await qc.fetchQuery({
          queryKey: [...procedimentoKeys.all, 'valor-sugerido', p] as const,
          queryFn: () => procedimentoService.valorSugerido(p),
          staleTime: 60_000,
        });
      } catch {
        return null;
      }
    },
    [qc],
  );
};

export const useProcedimentosPorPaciente = (pacienteId: string | undefined) =>
  useQuery({
    queryKey: procedimentoKeys.byPaciente(pacienteId ?? ''),
    queryFn: () => procedimentoService.listarPorPaciente(pacienteId!),
    enabled: !!pacienteId,
  });

/** Relatórios que dependem do procedimento (o tipo, o status, o valor e o dentista). */
const FONTES_PROCEDIMENTO = [
  'procedimentos',
  'comissoes',
  'comissoes-procedimento',
  'dentistas-faturamento',
] as const;

export const useCriarProcedimento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: procedimentoService.criar,
    onSuccess: (_d, vars) => {
      if (vars.pacienteId) {
        qc.invalidateQueries({ queryKey: procedimentoKeys.byPaciente(vars.pacienteId) });
      }
      // Com valor e data, o backend já gera as contas a receber: a ficha troca "Lançar no Financeiro" por "Cobrar"
      void qc.invalidateQueries({ queryKey: contaReceberKeys.all });
      void qc.invalidateQueries({ queryKey: asaasFinanceiroKeys.pacientes() });
      void invalidarRelatoriosFinanceiros(qc);
    },
  });
};

export const useAtualizarProcedimento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, procedimento }: { id: string; procedimento: Procedimento }) =>
      procedimentoService.atualizar(id, procedimento),
    // Trocar o dentista leva a troca para as contas a receber do procedimento (e para a comissão)
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: procedimentoKeys.all }),
        qc.invalidateQueries({ queryKey: contaReceberKeys.all }),
        invalidarRelatorios(qc, FONTES_PROCEDIMENTO),
      ]),
  });
};

export const useVincularOdontograma = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, req }: { id: string; req: VincularOdontogramaRequest }) =>
      procedimentoService.vincularOdontograma(id, req),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: procedimentoKeys.all });
      qc.invalidateQueries({ queryKey: odontogramaKeys.all });
      void invalidarRelatorios(qc, ['procedimentos']);
    },
  });
};

export const useExcluirProcedimento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: procedimentoService.excluir,
    // Excluir procedimento já fechado em comissão gera ajuste
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: procedimentoKeys.all }),
        invalidarRelatorios(qc, FONTES_PROCEDIMENTO),
      ]),
  });
};

export const useGerarContasReceberDoProcedimento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: procedimentoService.gerarContasReceber,
    // Sempre relê (inclusive no 409 "já tem conta"): a ficha decide entre "Gerar" e "Cobrar" pelas contas do paciente
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: contaReceberKeys.all });
      void qc.invalidateQueries({ queryKey: asaasFinanceiroKeys.pacientes() });
      void invalidarRelatoriosFinanceiros(qc);
      // Sem data no procedimento, ela passa a ser a informada
      void qc.invalidateQueries({ queryKey: procedimentoKeys.all });
    },
  });
};

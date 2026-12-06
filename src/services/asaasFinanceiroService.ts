import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { semDerrubar } from '../lib/erros';
import type { StatusAsaasFinanceiroDTO } from '../types';

/** Conta Asaas da clínica (cobrança de pacientes). Nada a ver com a assinatura do Bokka (/api/assinatura). */
export const asaasFinanceiroService = {
  status: async () => (await api.get<StatusAsaasFinanceiroDTO>('/api/financeiro/asaas/status')).data,
  // A chave vai só no corpo: nunca na URL, e nunca guardada no navegador
  conectar: async (apiKey: string) =>
    (await api.post<StatusAsaasFinanceiroDTO>('/api/financeiro/asaas/conectar', { apiKey })).data,
  desconectar: async () => (await api.post<StatusAsaasFinanceiroDTO>('/api/financeiro/asaas/desconectar')).data,
};

export const asaasFinanceiroKeys = {
  all: ['asaas-financeiro'] as const,
  status: () => [...asaasFinanceiroKeys.all, 'status'] as const,
};

/**
 * Só proprietário/sócio (403 para os outros cargos). Com conexão, o backend consulta o Asaas por até ~22 s: sem
 * repetição automática, o card tem o "Tentar de novo".
 */
export const useStatusAsaasFinanceiro = (enabled = true) =>
  useQuery({
    queryKey: asaasFinanceiroKeys.status(),
    queryFn: asaasFinanceiroService.status,
    enabled,
    staleTime: 60_000,
    retry: false,
    ...semDerrubar(true),
  });

/**
 * Valida a chave no Asaas e grava cifrada no backend. gcTime 0: a chave (as "variables" da mutação) não fica no cache
 * depois que o card descarta a mutação com reset().
 */
export const useConectarAsaasFinanceiro = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: asaasFinanceiroService.conectar,
    gcTime: 0,
    onSuccess: (status) => qc.setQueryData(asaasFinanceiroKeys.status(), status),
  });
};

export const useDesconectarAsaasFinanceiro = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: asaasFinanceiroService.desconectar,
    onSuccess: (status) => qc.setQueryData(asaasFinanceiroKeys.status(), status),
    onError: () => qc.invalidateQueries({ queryKey: asaasFinanceiroKeys.all }),
  });
};

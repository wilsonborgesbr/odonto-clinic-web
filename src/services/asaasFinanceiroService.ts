import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api } from '../lib/api';
import { semDerrubar } from '../lib/erros';
import type {
  CobrancaAsaasDTO,
  ContaCobrancaPacienteDTO,
  SaldoAsaasDTO,
  StatusAsaasFinanceiroDTO,
  TipoCobrancaAsaas,
} from '../types';
import { contaReceberKeys } from './financeiroService';
import { invalidarRelatoriosFinanceiros } from './relatorioService';
import { notaFiscalKeys } from './notaFiscalAsaasService';

/** Conta Asaas da clínica (cobrança de pacientes). Nada a ver com a assinatura do Bokka (/api/assinatura). */
export const asaasFinanceiroService = {
  status: async () => (await api.get<StatusAsaasFinanceiroDTO>('/api/financeiro/asaas/status')).data,
  // A chave vai só no corpo: nunca na URL, e nunca guardada no navegador
  conectar: async (apiKey: string) =>
    (await api.post<StatusAsaasFinanceiroDTO>('/api/financeiro/asaas/conectar', { apiKey })).data,
  desconectar: async () => (await api.post<StatusAsaasFinanceiroDTO>('/api/financeiro/asaas/desconectar')).data,
  /** Saldo da conta Asaas inteira da clínica. Sempre 200: sem dar para consultar, vem disponivel false e o motivo. */
  saldo: async () => (await api.get<SaldoAsaasDTO>('/api/financeiro/asaas/saldo')).data,
  /** Cobrança mais recente da conta a receber; null quando ainda não há (404). */
  cobranca: async (contaReceberId: string): Promise<CobrancaAsaasDTO | null> => {
    try {
      return (
        await api.get<CobrancaAsaasDTO>(
          `/api/financeiro/asaas/cobrancas/conta/${encodeURIComponent(contaReceberId)}`,
        )
      ).data;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  },
  /** Com uma cobrança do mesmo tipo em aberto, o backend devolve a mesma (clique duplo não duplica). */
  gerarCobranca: async (pedido: { contaReceberId: string; tipo: TipoCobrancaAsaas }) =>
    (await api.post<CobrancaAsaasDTO>('/api/financeiro/asaas/cobrancas', pedido)).data,
  /** Contas a receber do paciente (de um procedimento, se informado), por vencimento, com a cobrança mais recente. */
  cobrancasPaciente: async (pacienteId: string, procedimentoId?: string) =>
    (
      await api.get<ContaCobrancaPacienteDTO[]>(
        `/api/financeiro/asaas/cobrancas/paciente/${encodeURIComponent(pacienteId)}`,
        { params: procedimentoId ? { procedimentoId } : undefined },
      )
    ).data,
};

/** Paga no Asaas: o webhook já deu (ou vai dar) a baixa na conta a receber. */
export const cobrancaPaga = (c: CobrancaAsaasDTO | null | undefined) =>
  c?.status === 'RECEBIDA' || c?.status === 'CONFIRMADA';

export const asaasFinanceiroKeys = {
  all: ['asaas-financeiro'] as const,
  status: () => [...asaasFinanceiroKeys.all, 'status'] as const,
  saldo: () => [...asaasFinanceiroKeys.all, 'saldo'] as const,
  cobranca: (contaReceberId: string) => [...asaasFinanceiroKeys.all, 'cobranca', contaReceberId] as const,
  /** Prefixo das listas da ficha do paciente: invalidar este, e não `all`, para não repetir o status (lento). */
  pacientes: () => [...asaasFinanceiroKeys.all, 'paciente'] as const,
  paciente: (pacienteId: string, procedimentoId?: string) =>
    [...asaasFinanceiroKeys.pacientes(), pacienteId, procedimentoId ?? ''] as const,
};

/**
 * Só proprietário/sócio (403 para os outros cargos). Com conexão, o backend consulta o Asaas por até ~22 s: sem
 * repetição automática, o card tem o "Tentar novamente".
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
 * Saldo da conta Asaas (só proprietário/sócio; 403 para os outros cargos e no plano sem Asaas). O backend guarda a
 * resposta por 60 s e a descarta a cada pagamento: reler a cada minuto pega também o que mudou só no Asaas (um saque,
 * uma cobrança feita no painel deles). Sem repetição automática: o card tem o "Tentar novamente".
 */
export const useConsultaSaldoAsaas = (enabled: boolean) =>
  useQuery({
    queryKey: asaasFinanceiroKeys.saldo(),
    queryFn: asaasFinanceiroService.saldo,
    enabled,
    staleTime: 30_000,
    // Recusado (sem permissão, fora do plano): para de perguntar
    refetchInterval: (query) => {
      const erro = query.state.error;
      return erro instanceof ApiError && erro.status >= 400 && erro.status < 500 ? false : 60_000;
    },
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
    onSuccess: (status) => {
      qc.setQueryData(asaasFinanceiroKeys.status(), status);
      void qc.invalidateQueries({ queryKey: asaasFinanceiroKeys.saldo() });
      // Situação fiscal, serviços e notas eram da conta anterior: some o cache e relê o que estiver na tela
      void qc.resetQueries({ queryKey: notaFiscalKeys.all });
    },
  });
};

export const useDesconectarAsaasFinanceiro = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: asaasFinanceiroService.desconectar,
    onSuccess: (status) => {
      qc.setQueryData(asaasFinanceiroKeys.status(), status);
      void qc.invalidateQueries({ queryKey: asaasFinanceiroKeys.saldo() });
      // Situação fiscal, serviços e notas eram da conta anterior: some o cache e relê o que estiver na tela
      void qc.resetQueries({ queryKey: notaFiscalKeys.all });
    },
    onError: () => qc.invalidateQueries({ queryKey: asaasFinanceiroKeys.all }),
  });
};

/**
 * Cobrança da conta a receber aberta no modal "Emissão de cobrança". Em aberto, o backend busca o Pix ou a linha
 * digitável no Asaas: sem repetição automática, o modal tem o "Atualizar".
 */
export const useCobrancaAsaas = (contaReceberId: string | null) =>
  useQuery({
    queryKey: asaasFinanceiroKeys.cobranca(contaReceberId ?? ''),
    queryFn: () => asaasFinanceiroService.cobranca(contaReceberId ?? ''),
    enabled: !!contaReceberId,
    staleTime: 0,
    retry: false,
    ...semDerrubar(true),
  });

/** Lista da ficha do paciente. Só lê o Bokka (rápido); no Start o backend responde 403 FORA_DO_PLANO. */
export const useCobrancasPaciente = (pacienteId: string, procedimentoId: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: asaasFinanceiroKeys.paciente(pacienteId, procedimentoId),
    queryFn: () => asaasFinanceiroService.cobrancasPaciente(pacienteId, procedimentoId),
    enabled: enabled && !!pacienteId,
    staleTime: 0,
    retry: false,
    ...semDerrubar(true),
  });

export const useGerarCobrancaAsaas = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: asaasFinanceiroService.gerarCobranca,
    onSuccess: (cobranca) => {
      qc.setQueryData(asaasFinanceiroKeys.cobranca(cobranca.contaReceberId), cobranca);
      void qc.invalidateQueries({ queryKey: asaasFinanceiroKeys.pacientes() });
      // 503 seguido de nova tentativa pode devolver a cobrança já paga, com a baixa dada
      if (cobrancaPaga(cobranca)) {
        void qc.invalidateQueries({ queryKey: contaReceberKeys.all });
        void invalidarRelatoriosFinanceiros(qc);
      }
    },
  });
};

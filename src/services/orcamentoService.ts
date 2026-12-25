import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { agendamentoKeys } from './agendamentoService';
import { contaReceberKeys } from './financeiroService';
import { procedimentoKeys } from './procedimentoService';
import { invalidarRelatoriosFinanceiros } from './relatorioService';
import type {
  AprovarOrcamentoRequest,
  PreviaAprovacao,
  RecusarOrcamentoRequest,
  ConfiguracaoOrcamento,
  Orcamento,
  OrcamentoResumo,
  ProcedimentoDisponivelOrcamento,
  RascunhoOrcamentoRequest,
} from '../types';

const ROTA = '/api/orcamentos';
const um = (id: string) => `${ROTA}/${encodeURIComponent(id)}`;

export const orcamentoService = {
  listar: async (pacienteId: string) =>
    (await api.get<OrcamentoResumo[]>(ROTA, { params: { pacienteId } })).data,
  buscar: async (id: string) => (await api.get<Orcamento>(um(id))).data,
  disponiveis: async (pacienteId: string) =>
    (await api.get<ProcedimentoDisponivelOrcamento[]>(`${ROTA}/procedimentos-disponiveis`, { params: { pacienteId } }))
      .data,
  configuracao: async () => (await api.get<ConfiguracaoOrcamento>(`${ROTA}/configuracao`)).data,
  configurar: async (c: ConfiguracaoOrcamento) =>
    (await api.put<ConfiguracaoOrcamento>(`${ROTA}/configuracao`, c)).data,
  /** Sem id cria o rascunho; com id substitui (a revisão vai no corpo). */
  salvar: async ({ id, corpo }: { id?: string; corpo: RascunhoOrcamentoRequest }) =>
    (id ? await api.put<Orcamento>(um(id), corpo) : await api.post<Orcamento>(ROTA, corpo)).data,
  excluir: async ({ id, revisao }: { id: string; revisao: number }) => {
    await api.delete(um(id), { params: { revisao } });
  },
  enviar: async ({ id, revisao }: { id: string; revisao: number }) =>
    (await api.post<Orcamento>(`${um(id)}/enviar`, { revisao })).data,
  /** Registra que a conversa foi aberta; o PDF é anexado pela pessoa. */
  registrarWhatsapp: async (id: string) => (await api.post<Orcamento>(`${um(id)}/envios-whatsapp`)).data,
  novaVersao: async (id: string) => (await api.post<Orcamento>(`${um(id)}/nova-versao`)).data,
  duplicar: async (id: string) =>
    (await api.post<Orcamento>(`${um(id)}/duplicar`, { somenteNaoAprovados: false })).data,
  duplicarNaoAprovados: async (id: string) =>
    (await api.post<Orcamento>(`${um(id)}/duplicar`, { somenteNaoAprovados: true })).data,
  previa: async (id: string, corpo: AprovarOrcamentoRequest) =>
    (await api.post<PreviaAprovacao>(`${um(id)}/aprovacao/previa`, corpo)).data,
  /** Sem corpo conclui uma aprovação interrompida. */
  aprovar: async ({ id, corpo }: { id: string; corpo?: AprovarOrcamentoRequest }) =>
    (await api.post<Orcamento>(`${um(id)}/aprovar`, corpo)).data,
  recusar: async ({ id, corpo }: { id: string; corpo: RecusarOrcamentoRequest }) =>
    (await api.post<Orcamento>(`${um(id)}/recusar`, corpo)).data,
  reabrir: async (id: string) => (await api.post<Orcamento>(`${um(id)}/reabrir`)).data,
  /** Também conclui uma correção interrompida. */
  desfazer: async (id: string) => (await api.post<Orcamento>(`${um(id)}/desfazer-aprovacao`)).data,
};

export const orcamentoKeys = {
  all: ['orcamentos'] as const,
  lista: (pacienteId: string) => [...orcamentoKeys.all, 'lista', pacienteId] as const,
  detalhe: (id: string) => [...orcamentoKeys.all, 'detalhe', id] as const,
  disponiveis: (pacienteId: string) => [...orcamentoKeys.all, 'disponiveis', pacienteId] as const,
  configuracao: ['orcamentos-configuracao'] as const,
};

export const useOrcamentos = (pacienteId: string) =>
  useQuery({ queryKey: orcamentoKeys.lista(pacienteId), queryFn: () => orcamentoService.listar(pacienteId) });

/** `recente`: lê de novo ao abrir, para o editor nunca partir de um conteúdo guardado há algum tempo. */
export const useOrcamento = (id: string | undefined, recente = false) =>
  useQuery({
    queryKey: orcamentoKeys.detalhe(id ?? ''),
    queryFn: () => orcamentoService.buscar(id!),
    enabled: !!id,
    ...(recente ? { staleTime: 0, refetchOnMount: 'always' as const, refetchOnReconnect: false } : {}),
  });

export const useProcedimentosDisponiveis = (pacienteId: string, enabled: boolean) =>
  useQuery({
    queryKey: orcamentoKeys.disponiveis(pacienteId),
    queryFn: () => orcamentoService.disponiveis(pacienteId),
    enabled,
    // Apoio do editor: se falhar, o botão de trazer os orçados só não aparece
    throwOnError: false,
  });

export const useConfiguracaoOrcamento = (enabled = true) =>
  useQuery({ queryKey: orcamentoKeys.configuracao, queryFn: orcamentoService.configuracao, enabled });

export const useSalvarConfiguracaoOrcamento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: orcamentoService.configurar,
    onSuccess: (c) => qc.setQueryData(orcamentoKeys.configuracao, c),
  });
};

/** Gravações que devolvem o orçamento: guarda a resposta no detalhe e relê o resto. */
const useGravacao = <V,>(mutationFn: (vars: V) => Promise<Orcamento>) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (o) => {
      qc.setQueryData(orcamentoKeys.detalhe(o.id), o);
      void qc.invalidateQueries({
        queryKey: orcamentoKeys.all,
        predicate: (q) => !(q.queryKey[1] === 'detalhe' && q.queryKey[2] === o.id),
      });
    },
  });
};

export const useSalvarOrcamento = () => useGravacao(orcamentoService.salvar);
export const useEnviarOrcamento = () => useGravacao(orcamentoService.enviar);
export const useRegistrarWhatsappOrcamento = () => useGravacao(orcamentoService.registrarWhatsapp);
export const useNovaVersaoOrcamento = () => useGravacao(orcamentoService.novaVersao);
export const useDuplicarOrcamento = () => useGravacao(orcamentoService.duplicar);

export const useDuplicarNaoAprovados = () => useGravacao(orcamentoService.duplicarNaoAprovados);
export const useRecusarOrcamento = () => useGravacao(orcamentoService.recusar);
export const useReabrirOrcamento = () => useGravacao(orcamentoService.reabrir);

/** Prévia das contas, fora da chave dos orçamentos para não ser relida depois de aprovar. */
export const usePreviaAprovacao = (id: string, corpo: AprovarOrcamentoRequest | null) =>
  useQuery({
    queryKey: ['orcamento-previa', id, corpo],
    queryFn: () => orcamentoService.previa(id, corpo!),
    enabled: !!corpo,
    retry: false,
    gcTime: 0,
    throwOnError: false,
  });

/**
 * Aprovar e desfazer criam ou removem contas a receber e procedimentos: relê tudo o que mostra um dos dois, também
 * quando a resposta é erro, porque a operação pode ter parado no meio.
 */
const useOperacaoNoFinanceiro = <V,>(mutationFn: (vars: V) => Promise<Orcamento>) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (o) => qc.setQueryData(orcamentoKeys.detalhe(o.id), o),
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: orcamentoKeys.all }),
        qc.invalidateQueries({ queryKey: contaReceberKeys.all }),
        qc.invalidateQueries({ queryKey: procedimentoKeys.all }),
        qc.invalidateQueries({ queryKey: agendamentoKeys.all }),
        invalidarRelatoriosFinanceiros(qc),
      ]),
  });
};

export const useAprovarOrcamento = () => useOperacaoNoFinanceiro(orcamentoService.aprovar);
export const useDesfazerAprovacao = () => useOperacaoNoFinanceiro(orcamentoService.desfazer);

export const useExcluirOrcamento = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: orcamentoService.excluir,
    onSuccess: (_d, { id }) => {
      qc.removeQueries({ queryKey: orcamentoKeys.detalhe(id) });
      void qc.invalidateQueries({ queryKey: orcamentoKeys.all });
    },
  });
};

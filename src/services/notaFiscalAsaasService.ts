import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { semDerrubar } from '../lib/erros';
import { pacienteKeys, pacienteService } from './pacienteService';
import type {
  EmitirNotaFiscalPayload,
  FiltroNotasFiscais,
  NotaFiscalDTO,
  NotasDaContaDTO,
  PadroesFiscaisDTO,
  PadroesFiscaisPayload,
  PaginaNotasFiscaisDTO,
  ServicosMunicipaisDTO,
  SituacaoFiscalDTO,
  StatusNotaFiscal,
} from '../types';

/**
 * NFS-e pela conta Asaas da clínica (docs/contrato-asaas-nfse.md). Só Pro e Master: no Start, toda rota responde 403
 * FORA_DO_PLANO. A configuração é só do proprietário e do sócio; as notas exigem EMITIR_NOTA_FISCAL. Certificado e
 * senha da prefeitura nunca passam por aqui: ficam no painel do Asaas.
 */
export const notaFiscalAsaasService = {
  /** Situação lida no Asaas agora (pode levar alguns segundos) e os padrões do Bokka. Nunca falha por causa do Asaas. */
  situacao: async () => (await api.get<SituacaoFiscalDTO>('/api/financeiro/asaas/fiscal')).data,
  /** Grava os padrões de emissão. Não chama o Asaas. 400 com o erro no campo (ex.: descrição com dado clínico). */
  salvar: async (padroes: PadroesFiscaisPayload) =>
    (await api.put<PadroesFiscaisDTO>('/api/financeiro/asaas/fiscal', padroes)).data,
  /** Serviços municipais da prefeitura da conta. 409 sem conexão, 503 com o Asaas fora do ar. */
  servicos: async (busca: string, pagina: number, tamanho = 20) =>
    (
      await api.get<ServicosMunicipaisDTO>('/api/financeiro/asaas/fiscal/servicos', {
        params: { busca: busca || undefined, pagina, tamanho },
      })
    ).data,

  // ───────────── notas (Fase 4) ─────────────

  /** Pedir de novo com uma nota ativa na conta devolve a mesma (clique duplo não duplica). */
  emitir: async (pedido: EmitirNotaFiscalPayload) =>
    (await api.post<NotaFiscalDTO>('/api/financeiro/asaas/notas', pedido)).data,
  /** Uma nota por conta (a ativa ou, sem ativa, a mais recente); conta sem nota não aparece. No máximo 200 ids. */
  porContas: async (contaReceberIds: string[]) =>
    (
      await api.get<PaginaNotasFiscaisDTO>('/api/financeiro/asaas/notas', {
        params: { contaReceberIds: contaReceberIds.join(',') },
      })
    ).data,
  listar: async (filtro: FiltroNotasFiscais = {}) =>
    (await api.get<PaginaNotasFiscaisDTO>('/api/financeiro/asaas/notas', { params: filtro })).data,
  daConta: async (contaReceberId: string) =>
    (
      await api.get<NotasDaContaDTO>(
        `/api/financeiro/asaas/notas/conta/${encodeURIComponent(contaReceberId)}`,
      )
    ).data,
  obter: async (id: string) =>
    (await api.get<NotaFiscalDTO>(`/api/financeiro/asaas/notas/${encodeURIComponent(id)}`)).data,
  /** Botão "Atualizar situação": lê a nota no Asaas. */
  atualizar: async (id: string) =>
    (await api.post<NotaFiscalDTO>(`/api/financeiro/asaas/notas/${encodeURIComponent(id)}/atualizar`)).data,
  /** Pede o cancelamento à prefeitura (só nota autorizada, em município que aceita). */
  cancelar: async (id: string) =>
    (await api.post<NotaFiscalDTO>(`/api/financeiro/asaas/notas/${encodeURIComponent(id)}/cancelar`)).data,
};

export const notaFiscalKeys = {
  all: ['nota-fiscal-asaas'] as const,
  situacao: () => [...notaFiscalKeys.all, 'situacao'] as const,
  servicos: (busca: string, pagina: number) => [...notaFiscalKeys.all, 'servicos', busca, pagina] as const,
  /** Prefixo de tudo que é nota: invalidar este quando a versão do financeiro sobe. */
  notas: () => [...notaFiscalKeys.all, 'notas'] as const,
  daConta: (contaReceberId: string) => [...notaFiscalKeys.notas(), 'conta', contaReceberId] as const,
  lista: (filtro: FiltroNotasFiscais) => [...notaFiscalKeys.notas(), 'lista', filtro] as const,
  porContas: (contaReceberIds: readonly string[]) => [...notaFiscalKeys.notas(), 'contas', contaReceberIds] as const,
};

/**
 * Situação fiscal da clínica. O backend consulta o Asaas por até ~22 s: sem repetição automática, o card tem o
 * "Verificar novamente".
 */
export const useSituacaoFiscal = (enabled = true) =>
  useQuery({
    queryKey: notaFiscalKeys.situacao(),
    queryFn: notaFiscalAsaasService.situacao,
    enabled,
    staleTime: 60_000,
    retry: false,
    ...semDerrubar(true),
  });

/** Busca na lista da prefeitura. A página anterior fica na tela enquanto a próxima chega. */
export const useServicosMunicipais = (busca: string, pagina: number, enabled: boolean) =>
  useQuery({
    queryKey: notaFiscalKeys.servicos(busca, pagina),
    queryFn: () => notaFiscalAsaasService.servicos(busca, pagina),
    enabled,
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
    retry: false,
    ...semDerrubar(true),
  });

/** Grava os padrões e relê a situação: `aptaParaEmitir` depende deles. */
export const useSalvarPadroesFiscais = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notaFiscalAsaasService.salvar,
    onSuccess: (padroes) => {
      qc.setQueryData<SituacaoFiscalDTO>(notaFiscalKeys.situacao(), (atual) =>
        atual ? { ...atual, padroes } : atual,
      );
      void qc.invalidateQueries({ queryKey: notaFiscalKeys.situacao() });
    },
  });
};

// ============ Notas (Fase 4) ============

/** Situação que muda sozinha (prefeitura ou webhook): a janela aberta relê a cada 15 s, só no banco do Bokka. */
const EM_ANDAMENTO: ReadonlySet<StatusNotaFiscal> = new Set(['CRIANDO', 'INCERTA', 'AGENDADA', 'SINCRONIZADA', 'CANCELANDO']);

/** Notas da conta e a prévia da próxima (valor recebido, origem e bloqueio). Só lê o Bokka, sem chamar o Asaas. */
export const useNotasDaConta = (contaReceberId: string | null) =>
  useQuery({
    queryKey: notaFiscalKeys.daConta(contaReceberId ?? ''),
    queryFn: () => notaFiscalAsaasService.daConta(contaReceberId ?? ''),
    enabled: !!contaReceberId,
    staleTime: 0,
    retry: false,
    refetchInterval: (query) => (query.state.data?.notas.some((n) => EM_ANDAMENTO.has(n.status)) ? 15_000 : false),
    ...semDerrubar(true),
  });

/** Limite de contas por pedido na rota de várias contas. */
const MAX_CONTAS_POR_PEDIDO = 200;

/**
 * Nota de cada conta visível (a ativa ou a mais recente), para o selo da lista de contas a receber. Pede em lotes de
 * até 200 contas, em paralelo. `contaReceberIds` ordenado: a mesma lista em outra ordem usa o mesmo cache.
 */
export const useNotasDasContas = (contaReceberIds: readonly string[], enabled: boolean) =>
  useQuery({
    queryKey: notaFiscalKeys.porContas(contaReceberIds),
    queryFn: async () => {
      const lotes: string[][] = [];
      for (let i = 0; i < contaReceberIds.length; i += MAX_CONTAS_POR_PEDIDO) {
        lotes.push(contaReceberIds.slice(i, i + MAX_CONTAS_POR_PEDIDO));
      }
      const paginas = await Promise.all(lotes.map((lote) => notaFiscalAsaasService.porContas(lote)));
      return paginas.flatMap((p) => p.notas);
    },
    enabled: enabled && contaReceberIds.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    retry: false,
    ...semDerrubar(true),
  });

/** Cadastro do tomador na janela da nota. Consulta de apoio: sem acesso ao cadastro, a janela segue sem a prévia. */
export const useTomadorNotaFiscal = (pacienteId: string | null | undefined) =>
  useQuery({
    queryKey: pacienteKeys.detail(pacienteId ?? ''),
    queryFn: () => pacienteService.buscarPorId(pacienteId ?? ''),
    enabled: !!pacienteId,
    retry: false,
    ...semDerrubar(true),
  });

/** Depois de emitir, atualizar ou cancelar: grava a nota devolvida e relê as notas e as contas (o selo da lista). */
const aoMudarNota = (qc: QueryClient) => (nota: NotaFiscalDTO) => {
  void qc.invalidateQueries({ queryKey: notaFiscalKeys.notas() });
  qc.setQueryData(notaFiscalKeys.daConta(nota.contaReceberId), (atual: NotasDaContaDTO | undefined) =>
    atual ? { ...atual, notas: [nota, ...atual.notas.filter((n) => n.id !== nota.id)] } : atual,
  );
};

export const useEmitirNotaFiscal = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: notaFiscalAsaasService.emitir, onSuccess: aoMudarNota(qc) });
};

export const useAtualizarNotaFiscal = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: notaFiscalAsaasService.atualizar, onSuccess: aoMudarNota(qc) });
};

export const useCancelarNotaFiscal = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: notaFiscalAsaasService.cancelar, onSuccess: aoMudarNota(qc) });
};

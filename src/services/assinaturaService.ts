import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { semDerrubar } from '../lib/erros';
import type { OpcoesConsulta } from '../lib/erros';
import type {
  AssinarPayload,
  AssinaturaResumoDTO,
  CheckoutAssinaturaDTO,
  DadosPagamentoFaturaDTO,
  FaturaAssinaturaDTO,
  PageResponse,
  PlanoAssinaturaDTO,
} from '../types';

export const FATURAS_POR_PAGINA = 10;

export const assinaturaService = {
  resumo: async () => (await api.get<AssinaturaResumoDTO>('/api/assinatura')).data,
  planos: async () => (await api.get<PlanoAssinaturaDTO[]>('/api/assinatura/planos')).data,
  faturas: async (pagina: number) =>
    (
      await api.get<PageResponse<FaturaAssinaturaDTO>>('/api/assinatura/faturas', {
        params: { page: pagina, size: FATURAS_POR_PAGINA },
      })
    ).data,
  /** 201 com a fatura nova; 200 com a mesma fatura num clique repetido. */
  assinar: async (p: AssinarPayload) => (await api.post<CheckoutAssinaturaDTO>('/api/assinatura/assinar', p)).data,
  /** Pix e boleto da fatura em aberto. Pode levar até ~22 s: o backend consulta o Asaas. */
  pagamento: async (id: string) =>
    (await api.get<DadosPagamentoFaturaDTO>(`/api/assinatura/faturas/${encodeURIComponent(id)}/pagamento`)).data,
  cancelar: async () => (await api.post<AssinaturaResumoDTO>('/api/assinatura/cancelar')).data,
};

export const assinaturaKeys = {
  all: ['assinatura'] as const,
  resumo: () => [...assinaturaKeys.all, 'resumo'] as const,
  planos: () => [...assinaturaKeys.all, 'planos'] as const,
  faturas: (pagina: number) => [...assinaturaKeys.all, 'faturas', pagina] as const,
  pagamento: (id: string) => [...assinaturaKeys.all, 'pagamento', id] as const,
};

/** Resumo da clínica: lido pelo banner, pela trava de acesso e pela página. Liberado mesmo com a clínica bloqueada. */
export const useAssinatura = (options?: OpcoesConsulta & { atualizarACadaMs?: number }) =>
  useQuery({
    queryKey: assinaturaKeys.resumo(),
    queryFn: assinaturaService.resumo,
    enabled: options?.enabled ?? true,
    // Só na tela do Pix/boleto, esperando a confirmação do pagamento (pausa com a aba em segundo plano)
    refetchInterval: options?.atualizarACadaMs ?? false,
    ...semDerrubar(options?.auxiliar),
  });

/**
 * A clínica não está bloqueada por cobrança. Só fica true depois de o resumo responder (antes disso as consultas de
 * apoio esperariam e voltariam 402); se o resumo falhar, conta como liberada para não sumir com os avisos por causa dele.
 */
export const useAcessoLiberado = () => {
  const assinaturaQ = useAssinatura({ auxiliar: true });
  return assinaturaQ.data ? !assinaturaQ.data.bloqueada : assinaturaQ.isError;
};

export const usePlanosAssinatura = () =>
  useQuery({
    queryKey: assinaturaKeys.planos(),
    queryFn: assinaturaService.planos,
    // Catálogo muda só com deploy do backend
    staleTime: 60 * 60_000,
    // O card de planos tem o próprio aviso de erro: a falha de rede dele não troca a página pela "fora do ar"
    ...semDerrubar(true),
  });

type RecursoDoPlano = 'estoque' | 'googleAgenda' | 'asaasFinanceiro' | 'notaFiscal' | 'relatoriosAvancados';

const NOME_RECURSO: Record<RecursoDoPlano, string> = {
  estoque: 'O controle de estoque',
  googleAgenda: 'A integração com o Google Agenda',
  asaasFinanceiro: 'A cobrança de pacientes pelo Asaas',
  notaFiscal: 'A emissão de notas fiscais pelo Asaas',
  relatoriosAvancados: 'Os relatórios avançados',
};

/** Campo do catálogo de planos que libera o recurso. A nota fiscal segue a régua do Asaas (PlanoEnum.notaFiscal). */
const CAMPO_RECURSO: Record<RecursoDoPlano, 'estoque' | 'googleAgenda' | 'asaasFinanceiro' | 'relatoriosAvancados'> = {
  estoque: 'estoque',
  googleAgenda: 'googleAgenda',
  asaasFinanceiro: 'asaasFinanceiro',
  notaFiscal: 'asaasFinanceiro',
  relatoriosAvancados: 'relatoriosAvancados',
};

/**
 * Mensagem de upgrade quando o plano contratado não inclui o recurso; null quando inclui ou ainda não se sabe. Mesma
 * regra do backend (PlanoLimiteService): teste grátis e cortesia não têm trava. Serve para telas cuja consulta de
 * leitura o backend deixa passar de propósito (o status do Google Agenda), onde o 403 só viria na ação.
 */
export const useRecursoForaDoPlano = (recurso: RecursoDoPlano): string | null => {
  const assinatura = useAssinatura({ auxiliar: true }).data;
  const planos = usePlanosAssinatura().data;
  if (!assinatura?.plano || !planos || assinatura.status === 'TRIAL' || assinatura.status === 'CORTESIA') return null;
  const atual = planos.find((p) => p.plano === assinatura.plano);
  const campo = CAMPO_RECURSO[recurso];
  // Campo ausente (backend anterior a ele) não trava: o 403 da própria rota ainda avisa
  if (!atual || atual[campo] !== false) return null;
  const inclui = planos.find((p) => p[campo]);
  const verbo = recurso === 'relatoriosAvancados' ? 'fazem' : 'faz';
  return `${NOME_RECURSO[recurso]} ${verbo} parte do plano ${inclui?.nome ?? 'seguinte'}. Mude de plano para usar este recurso.`;
};

/**
 * Plano de um recurso: `conhecido` só fica true depois do resumo da assinatura e do catálogo de planos (ou da falha de
 * um deles). Assim uma consulta do recurso não sai antes de saber o plano (o que daria 403 à toa).
 */
export const usePlanoRecurso = (recurso: RecursoDoPlano): { conhecido: boolean; foraDoPlano: string | null } => {
  const assinaturaQ = useAssinatura({ auxiliar: true });
  const planosQ = usePlanosAssinatura();
  const foraDoPlano = useRecursoForaDoPlano(recurso);
  const conhecido = (!!assinaturaQ.data && !!planosQ.data) || assinaturaQ.isError || planosQ.isError;
  return { conhecido, foraDoPlano };
};

/** Plano dos relatórios: a tela avançada não chama a API no Start. */
export const usePlanoRelatorios = () => usePlanoRecurso('relatoriosAvancados');

/** Só proprietário/sócio (o backend responde 403 para os outros cargos). */
export const useFaturasAssinatura = (pagina: number, enabled: boolean) =>
  useQuery({
    queryKey: assinaturaKeys.faturas(pagina),
    queryFn: () => assinaturaService.faturas(pagina),
    enabled,
    placeholderData: keepPreviousData,
    // O card de faturas tem o próprio aviso de erro: a falha de rede dele não troca a página pela "fora do ar"
    ...semDerrubar(true),
  });

/**
 * Pix e boleto da fatura recém-gerada. Sem repetição automática: cada tentativa pode esperar ~22 s pelo Asaas, e a tela
 * já tem a saída (a página do Asaas). Não fica guardado: valor ou vencimento novos geram QR e linha digitável novos.
 */
export const useDadosPagamento = (id: string) =>
  useQuery({
    queryKey: assinaturaKeys.pagamento(id),
    queryFn: () => assinaturaService.pagamento(id),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    // A tela trata o erro (cai na página do Asaas): a falha de rede não troca a página pela "fora do ar"
    ...semDerrubar(true),
  });

export const useAssinar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: assinaturaService.assinar,
    // Só o que a fatura nova muda: o catálogo de planos (staleTime de 1 h) continua valendo
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: assinaturaKeys.resumo() }),
        qc.invalidateQueries({ queryKey: [...assinaturaKeys.all, 'faturas'] }),
      ]),
  });
};

export const useCancelarAssinatura = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: assinaturaService.cancelar,
    onSuccess: (resumo) => {
      qc.setQueryData(assinaturaKeys.resumo(), resumo);
      void qc.invalidateQueries({ queryKey: [...assinaturaKeys.all, 'faturas'] });
    },
  });
};

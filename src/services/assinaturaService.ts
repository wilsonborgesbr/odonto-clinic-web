import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { semDerrubar } from '../lib/erros';
import type { OpcoesConsulta } from '../lib/erros';
import type {
  AssinarPayload,
  AssinaturaResumoDTO,
  CheckoutAssinaturaDTO,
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
  cancelar: async () => (await api.post<AssinaturaResumoDTO>('/api/assinatura/cancelar')).data,
};

export const assinaturaKeys = {
  all: ['assinatura'] as const,
  resumo: () => [...assinaturaKeys.all, 'resumo'] as const,
  planos: () => [...assinaturaKeys.all, 'planos'] as const,
  faturas: (pagina: number) => [...assinaturaKeys.all, 'faturas', pagina] as const,
};

/** Resumo da clínica: lido pelo banner, pela trava de acesso e pela página. Liberado mesmo com a clínica bloqueada. */
export const useAssinatura = (options?: OpcoesConsulta) =>
  useQuery({
    queryKey: assinaturaKeys.resumo(),
    queryFn: assinaturaService.resumo,
    enabled: options?.enabled ?? true,
    ...semDerrubar(options?.auxiliar),
  });

export const usePlanosAssinatura = () =>
  useQuery({
    queryKey: assinaturaKeys.planos(),
    queryFn: assinaturaService.planos,
    // Catálogo muda só com deploy do backend
    staleTime: 60 * 60_000,
  });

/** Só proprietário/sócio (o backend responde 403 para os outros cargos). */
export const useFaturasAssinatura = (pagina: number, enabled: boolean) =>
  useQuery({
    queryKey: assinaturaKeys.faturas(pagina),
    queryFn: () => assinaturaService.faturas(pagina),
    enabled,
    placeholderData: keepPreviousData,
  });

export const useAssinar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: assinaturaService.assinar,
    onSuccess: () => qc.invalidateQueries({ queryKey: assinaturaKeys.all }),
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

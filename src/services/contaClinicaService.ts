import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import type { MinhaClinicaDTO } from '../types';
import { comVersao, lerComoDataUrl } from './fotoPerfilService';

// Conta única (docs/contrato-conta-unica.md, seção 3): clínicas da conta, troca sem sair e logotipo da tela de escolha.

export const contaClinicaKeys = {
  all: ['conta-clinicas'] as const,
  minhas: (userId: string | undefined) => [...contaClinicaKeys.all, 'minhas', userId ?? null] as const,
  logotipo: (clinicaId: string, versao: string | null | undefined, modo: 'ticket' | 'sessao') =>
    [...contaClinicaKeys.all, 'logotipo', clinicaId, versao ?? null, modo] as const,
};

/**
 * Clínicas em que a conta tem vínculo ativo. Auxiliar: se falhar (rede, servidor ainda sem a rota),
 * o botão "Trocar clínica" só não aparece, sem página de erro.
 */
export const useMinhasClinicas = () => {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: contaClinicaKeys.minhas(user?.id),
    queryFn: async () => (await api.get<MinhaClinicaDTO[]>('/auth/minhas-clinicas')).data,
    enabled: isAuthenticated,
    staleTime: 5 * 60_000,
    retry: false,
    throwOnError: false,
  });
};

/**
 * Logotipo da clínica na tela "Escolha onde deseja entrar". No login vai o ticket da seleção (ainda não há sessão);
 * com a sessão, o token. Sem logotipo (404) ou com qualquer falha, null: o cartão mostra as iniciais.
 */
export const useLogotipoClinica = (clinicaId: string, versao: string | null | undefined, ticket?: string) =>
  useQuery({
    queryKey: contaClinicaKeys.logotipo(clinicaId, versao, ticket ? 'ticket' : 'sessao'),
    queryFn: async (): Promise<string | null> => {
      try {
        const { data } = await api.get<Blob>(comVersao(`/auth/clinicas/${clinicaId}/logotipo`, versao), {
          responseType: 'blob',
          headers: ticket ? { 'X-Ticket-Selecao': ticket } : undefined,
        });
        return await lerComoDataUrl(data);
      } catch (err) {
        if (err instanceof ApiError) return null;
        throw err;
      }
    },
    // Sem versão, a clínica não tem logotipo: nenhuma requisição
    enabled: !!versao,
    staleTime: Infinity,
    retry: false,
    throwOnError: false,
  });

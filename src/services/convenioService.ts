import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Convenio, SalvarTabelaConvenioRequest } from '../types';
import { cadastroKeys } from './cadastroService';
import { procedimentoKeys } from './procedimentoService';

export const convenioService = {
  listar: async () => (await api.get<Convenio[]>('/api/convenios')).data,
  buscarPorId: async (id: string) => (await api.get<Convenio>(`/api/convenios/${id}`)).data,
  criar: async (c: Convenio) => (await api.post<Convenio>('/api/convenios', c)).data,
  atualizar: async (id: string, c: Convenio) =>
    (await api.put<Convenio>(`/api/convenios/${id}`, c)).data,
  inativar: async (id: string) => {
    await api.delete(`/api/convenios/${id}`);
  },
  reativar: async (id: string) =>
    (await api.patch<Convenio>(`/api/convenios/${id}/reativar`)).data,
  /** Substitui a tabela inteira (lista vazia apaga). */
  salvarTabela: async (id: string, req: SalvarTabelaConvenioRequest) =>
    (await api.put<Convenio>(`/api/convenios/${id}/tabela-valores`, req)).data,
};

export const convenioKeys = {
  all: ['convenios'] as const,
  lists: () => [...convenioKeys.all, 'list'] as const,
  detail: (id: string) => [...convenioKeys.all, 'detail', id] as const,
};

export const useConvenios = (enabled = true) =>
  useQuery({ queryKey: convenioKeys.lists(), queryFn: convenioService.listar, enabled });

export const useConvenio = (id: string | undefined) =>
  useQuery({
    queryKey: convenioKeys.detail(id ?? ''),
    queryFn: () => convenioService.buscarPorId(id!),
    enabled: !!id,
  });

export const useCriarConvenio = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: convenioService.criar,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: convenioKeys.all });
      qc.invalidateQueries({ queryKey: cadastroKeys.pendencias() });
    },
  });
};

export const useAtualizarConvenio = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, convenio }: { id: string; convenio: Convenio }) =>
      convenioService.atualizar(id, convenio),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: convenioKeys.all });
      qc.invalidateQueries({ queryKey: cadastroKeys.pendencias() });
    },
  });
};

export const useSalvarTabelaConvenio = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, req }: { id: string; req: SalvarTabelaConvenioRequest }) => convenioService.salvarTabela(id, req),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: convenioKeys.all });
      // Valor sugerido e procedimentos leem a tabela
      qc.invalidateQueries({ queryKey: procedimentoKeys.all });
      // Gravar com nova vigência guarda a versão anterior no histórico
      qc.invalidateQueries({ queryKey: TABELA_VALORES_RAIZ });
    },
  });
};

/** Raiz das consultas de histórico das tabelas (tabelaValoresService); aqui para não criar import circular. */
export const TABELA_VALORES_RAIZ = ['tabela-valores'] as const;

/** Lê o convênio de novo no servidor, sem cache: usado depois de um 409 de alteração simultânea da tabela. */
export const useRecarregarConvenio = () => {
  const qc = useQueryClient();
  return (id: string) =>
    qc.fetchQuery({ queryKey: convenioKeys.detail(id), queryFn: () => convenioService.buscarPorId(id), staleTime: 0 });
};

export const useInativarConvenio = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: convenioService.inativar,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: convenioKeys.all });
      qc.invalidateQueries({ queryKey: cadastroKeys.pendencias() });
    },
  });
};

export const useReativarConvenio = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: convenioService.reativar,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: convenioKeys.all });
      qc.invalidateQueries({ queryKey: cadastroKeys.pendencias() });
    },
  });
};

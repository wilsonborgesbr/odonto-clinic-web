import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { semDerrubar } from '../lib/erros';
import type { OpcoesConsulta } from '../lib/erros';
import type { Tema } from '../lib/tema';
import type { EscopoGoogleCalendar, PermissaoEnum, RoleEnum, UsuarioDTO, VinculoUsuarioDTO } from '../types';

/** Sem senha: quem é convidado cria a própria pelo link do e-mail. */
export interface CriarUsuarioPayload {
  name: string;
  email: string;
  role: RoleEnum;
  permissoes?: PermissaoEnum[];
  /** Só proprietário/sócio podem enviar; ausente = SOMENTE_PROPRIO. */
  escopoGoogleCalendar?: EscopoGoogleCalendar;
  /** Cadastro vinculado, opcional: no máximo um dos dois. */
  funcionarioId?: string;
  dentistaId?: string;
}

export interface AtualizarUsuarioPayload {
  name: string;
  /** Só muda em convite pendente; de quem já ativou a conta, o servidor recusa e-mail diferente (só o titular troca). */
  email: string;
  role: RoleEnum;
  permissoes?: PermissaoEnum[];
  /** Ausente mantém o atual; para quem não é proprietário/sócio, mudar o valor dá 403. */
  escopoGoogleCalendar?: EscopoGoogleCalendar;
  /** Cadastro vinculado: ausente mantém o atual, vazio remove. */
  funcionarioId?: string;
  dentistaId?: string;
}

/** PATCH parcial: só os campos enviados mudam no backend. */
export interface AtualizarPreferenciasPayload {
  hideFinancialInfo?: boolean;
  /** O front só envia 'light' ou 'dark' (o backend também aceita 'system', que não usamos). */
  theme?: Tema;
}

export const usuarioService = {
  listar: async () => (await api.get<UsuarioDTO[]>('/api/usuarios')).data,
  me: async () => (await api.get<UsuarioDTO>('/api/usuarios/me')).data,
  criar: async (p: CriarUsuarioPayload) => (await api.post<UsuarioDTO>('/api/usuarios', p)).data,
  atualizar: async (id: string, p: AtualizarUsuarioPayload) =>
    (await api.put<UsuarioDTO>(`/api/usuarios/${id}`, p)).data,
  atualizarPreferencias: async (p: AtualizarPreferenciasPayload) =>
    (await api.patch<UsuarioDTO>('/api/usuarios/me/preferences', p)).data,
  inativar: async (id: string) => {
    await api.delete(`/api/usuarios/${id}`);
  },
  reativar: async (id: string) =>
    (await api.patch<UsuarioDTO>(`/api/usuarios/${id}/reativar`)).data,
  vinculos: async () => (await api.get<VinculoUsuarioDTO[]>('/api/usuarios/vinculos')).data,
  /** Só para quem ainda não ativou a conta; o backend limita a quantidade de pedidos (429). */
  reenviarConvite: async (id: string) => {
    await api.post(`/api/usuarios/${id}/reenviar-convite`);
  },
};

export const usuarioKeys = {
  all: ['usuarios'] as const,
  list: () => [...usuarioKeys.all, 'list'] as const,
  me: () => [...usuarioKeys.all, 'me'] as const,
  vinculos: () => [...usuarioKeys.all, 'vinculos'] as const,
};

export const useUsuarioMe = (options?: OpcoesConsulta) =>
  useQuery({
    queryKey: usuarioKeys.me(),
    queryFn: usuarioService.me,
    enabled: options?.enabled ?? true,
    ...semDerrubar(options?.auxiliar),
  });

/**
 * /me lido só para aplicar o tema salvo do usuário que acabou de entrar. Chave por usuário e sem cache
 * entre sessões (staleTime e gcTime 0): o /me compartilhado dura 30 s e pode ser o de OUTRO usuário do
 * mesmo navegador, e uma cópia antiga traria o tema que o próprio usuário já trocou depois.
 */
export const useUsuarioMeParaTema = (userId: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: [...usuarioKeys.me(), 'tema', userId] as const,
    queryFn: usuarioService.me,
    enabled: enabled && !!userId,
    // Só aplica o tema: se falhar, fica o do navegador.
    throwOnError: false,
    staleTime: 0,
    gcTime: 0,
  });

export const useAtualizarPreferenciasUsuario = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usuarioService.atualizarPreferencias,
    onMutate: async (payload) => {
      // Cancela refetches em andamento pra uma resposta atrasada não sobrescrever
      // o update otimista abaixo (padrão canônico do React Query v5).
      await qc.cancelQueries({ queryKey: usuarioKeys.me() });
      const previous = qc.getQueryData<UsuarioDTO>(usuarioKeys.me());
      if (previous) {
        qc.setQueryData<UsuarioDTO>(usuarioKeys.me(), {
          ...previous,
          preferences: {
            ...previous.preferences,
            ...(payload.hideFinancialInfo !== undefined && { hideFinancialInfo: payload.hideFinancialInfo }),
            ...(payload.theme !== undefined && { theme: payload.theme }),
          },
        });
      }
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) qc.setQueryData(usuarioKeys.me(), context.previous);
    },
    onSuccess: (data) => qc.setQueryData(usuarioKeys.me(), data),
  });
};

export const useUsuarios = () =>
  useQuery({
    queryKey: usuarioKeys.list(),
    queryFn: usuarioService.listar,
  });

/** Cadastros livres (sem usuário). O vínculo atual de quem está sendo editado não vem nesta lista. */
export const useVinculosUsuario = () =>
  useQuery({
    queryKey: usuarioKeys.vinculos(),
    queryFn: usuarioService.vinculos,
    // O seletor tem aviso próprio e o usuário pode ser salvo sem mudar o vínculo.
    throwOnError: false,
  });

export const useReenviarConvite = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usuarioService.reenviarConvite,
    // Também em erro: a pessoa pode ter ativado a conta nesse meio-tempo, e a lista mostraria o botão à toa.
    onSettled: () => qc.invalidateQueries({ queryKey: usuarioKeys.list() }),
  });
};

export const useCriarUsuario = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usuarioService.criar,
    onSuccess: () => qc.invalidateQueries({ queryKey: usuarioKeys.all }),
    // O vínculo escolhido pode ter sido ocupado ou inativado por outra pessoa: a lista precisa refletir isso.
    onError: () => qc.invalidateQueries({ queryKey: usuarioKeys.vinculos() }),
  });
};

export const useAtualizarUsuario = () => {
  const qc = useQueryClient();
  return useMutation({
    // A senha não muda mais por aqui (só o titular, em Meu perfil): a sessão nunca cai ao salvar
    mutationFn: ({ id, payload }: { id: string; payload: AtualizarUsuarioPayload }) => usuarioService.atualizar(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: usuarioKeys.all }),
    // Mesmo motivo da criação: o vínculo escolhido pode não estar mais livre.
    onError: () => qc.invalidateQueries({ queryKey: usuarioKeys.vinculos() }),
  });
};

export const useInativarUsuario = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usuarioService.inativar,
    onSuccess: () => qc.invalidateQueries({ queryKey: usuarioKeys.all }),
  });
};

export const useReativarUsuario = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usuarioService.reativar,
    onSuccess: () => qc.invalidateQueries({ queryKey: usuarioKeys.all }),
  });
};

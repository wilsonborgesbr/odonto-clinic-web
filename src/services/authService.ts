import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { usuarioKeys } from './usuarioService';
import type {
  AtivarContaRequestDTO,
  AuthResponseDTO,
  ClinicaDisponivelDTO,
  ConfirmarEmailResponseDTO,
  LoginRequestDTO,
  LoginResultadoDTO,
  MensagemDTO,
  RecuperarSenhaRequestDTO,
  RedefinirSenhaRequestDTO,
  SelecionarClinicaRequestDTO,
  TipoTokenAuth,
  ValidarCodigoRecuperacaoRequestDTO,
  ValidarCodigoRecuperacaoResponseDTO,
  ValidarTokenResponseDTO,
} from '../types';

/** Resposta do login que traz o JWT (em oposição à seleção de clínica). */
export const loginTemToken = (r: LoginResultadoDTO): r is AuthResponseDTO => 'token' in r;

export const authService = {
  /** Só e-mail e senha: 1 clínica devolve o token; 2 ou mais, SELECAO_CLINICA; nenhuma ativa, 403. */
  login: async (credenciais: LoginRequestDTO) =>
    (await api.post<LoginResultadoDTO>('/auth/login', credenciais)).data,

  selecionarClinica: async (payload: SelecionarClinicaRequestDTO) =>
    (await api.post<AuthResponseDTO>('/auth/login/selecionar-clinica', payload)).data,

  /** Com a sessão: token da outra clínica da mesma conta, sem pedir senha. 404 se o vínculo não vale mais. */
  trocarClinica: async (clinicaId: string) =>
    (await api.post<AuthResponseDTO>('/auth/trocar-clinica', { clinicaId })).data,

  /** Sempre 200 com a mesma mensagem, exista ou não a conta (anti-enumeração). */
  recuperarSenha: async (payload: RecuperarSenhaRequestDTO) =>
    (await api.post<MensagemDTO>('/auth/recuperar-senha', payload)).data,

  /** 400 = token inválido, expirado ou já usado. */
  validarToken: async (token: string, tipo: TipoTokenAuth) =>
    (await api.post<ValidarTokenResponseDTO>('/auth/validar-token', { token, tipo })).data,

  /**
   * Troca o código de 6 dígitos do e-mail por um ticket de 5 minutos (uso único) para o redefinir-senha.
   * 400 = código inválido/expirado (mensagem neutra, igual para qualquer falha); 429 = limite de tentativas.
   */
  validarCodigoRecuperacao: async (payload: ValidarCodigoRecuperacaoRequestDTO) =>
    (await api.post<ValidarCodigoRecuperacaoResponseDTO>('/auth/validar-codigo-recuperacao', payload)).data,

  redefinirSenha: async (payload: RedefinirSenhaRequestDTO) =>
    (await api.post<MensagemDTO | undefined>('/auth/redefinir-senha', payload)).data,

  /** Aceita o convite (senha nova ou a senha da conta existente), consome o token e devolve o JWT. */
  ativarConta: async (payload: AtivarContaRequestDTO) =>
    (await api.post<AuthResponseDTO>('/auth/ativar-conta', payload)).data,

  /** Consome o token: só pode ser chamado uma vez por link. */
  confirmarEmail: async (token: string) =>
    (await api.post<ConfirmarEmailResponseDTO | undefined>('/auth/confirmar-email', { token })).data,

  /** Pública: resposta ao aviso de exclusão por inatividade (docs/contrato-conta-unica.md, seção 4). 400 = link inválido. */
  manterConta: async (token: string) =>
    (await api.post<MensagemDTO>('/auth/manter-conta', { token })).data,

  /** Exige JWT do dono; o backend limita a quantidade de pedidos (429). */
  reenviarConfirmacao: async () =>
    (await api.post<MensagemDTO | undefined>('/auth/reenviar-confirmacao')).data,

  /** Pública, para o cadastro: 400 com código fora do formato, 429 com muitas consultas do mesmo IP. */
  clinicaDisponivel: async (codigo: string) =>
    (await api.get<ClinicaDisponivelDTO>('/auth/clinica-disponivel', { params: { codigo } })).data,
};

export const authKeys = {
  all: ['auth'] as const,
  validarToken: (token: string, tipo: TipoTokenAuth) => [...authKeys.all, 'validar-token', tipo, token] as const,
  confirmarEmail: (token: string) => [...authKeys.all, 'confirmar-email', token] as const,
  manterConta: (token: string) => [...authKeys.all, 'manter-conta', token] as const,
  clinicaDisponivel: (codigo: string) => [...authKeys.all, 'clinica-disponivel', codigo] as const,
};

/**
 * Checagem ao vivo do código no cadastro. É só uma ajuda: se falhar (rede, limite de consultas), o formulário segue e
 * o backend confere de novo no envio. Por isso nunca troca a tela pela página "fora do ar".
 */
export const clinicaDisponivelQuery = (codigo: string) => ({
  queryKey: authKeys.clinicaDisponivel(codigo),
  queryFn: () => authService.clinicaDisponivel(codigo),
  retry: false,
  throwOnError: false,
  staleTime: 30_000,
});

export const useClinicaDisponivel = (codigo: string | null) =>
  useQuery({ ...clinicaDisponivelQuery(codigo ?? ''), enabled: !!codigo });

const useValidarToken = (token: string | null, tipo: TipoTokenAuth, enabled = true, semPaginaDeErro = false) =>
  useQuery({
    queryKey: authKeys.validarToken(token ?? '', tipo),
    queryFn: () => authService.validarToken(token ?? '', tipo),
    enabled: enabled && !!token,
    retry: false,
    // Só a tela do convite tem aviso próprio de falha de conexão; nas outras, sem resposta vale a página "fora do ar".
    ...(semPaginaDeErro && { throwOnError: false }),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

/** Valida o link de redefinição ao abrir a tela (não consome o token). */
export const useValidarTokenReset = (token: string | null) => useValidarToken(token, 'RESET_SENHA');

/** Valida o convite ao abrir a tela (não consome o token). */
export const useValidarConvite = (token: string | null, enabled: boolean) =>
  useValidarToken(token, 'ATIVACAO_CONTA', enabled, true);

/**
 * Consome o link de confirmação ao abrir a tela. Como o token só vale uma vez, a query nunca
 * refaz sozinha (foco, reconexão, retry) — o resultado fica em cache por token.
 */
export const useConfirmarEmail = (token: string | null) => {
  const qc = useQueryClient();
  return useQuery({
    queryKey: authKeys.confirmarEmail(token ?? ''),
    queryFn: async () => {
      const r = await authService.confirmarEmail(token ?? '');
      void qc.invalidateQueries({ queryKey: usuarioKeys.me() });
      return r ?? {};
    },
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
};

/**
 * O link é de uso único: consulta (e não mutação) com cache infinito, para que montar a tela duas vezes (StrictMode,
 * voltar no navegador) não gaste o link e mostre "inválido" logo depois do sucesso. Mesmo desenho da confirmação de e-mail.
 */
export const useManterConta = (token: string | null) =>
  useQuery({
    queryKey: authKeys.manterConta(token ?? ''),
    queryFn: () => authService.manterConta(token ?? ''),
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    throwOnError: false,
  });

export const useRecuperarSenha = () =>
  useMutation({ mutationFn: authService.recuperarSenha });

export const useValidarCodigoRecuperacao = () =>
  useMutation({ mutationFn: authService.validarCodigoRecuperacao });

export const useRedefinirSenha = () =>
  useMutation({ mutationFn: authService.redefinirSenha });

export const useReenviarConfirmacao = () =>
  useMutation({ mutationFn: authService.reenviarConfirmacao });

/** Troca da própria senha com a sessão ativa (contrato-perfil-clinica): exige a senha atual. */
export interface AlterarMinhaSenhaRequest {
  senhaAtual: string;
  novaSenha: string;
  confirmacao: string;
}

/**
 * Exclusão a pedido (docs/contrato-conta-unica.md, seção 4): 400 em senhaAtual, 409 para proprietário de clínica ativa.
 * Com sucesso, a conta deixa de existir: quem chama encerra a sessão.
 */
export const useExcluirMinhaConta = () =>
  useMutation({
    mutationFn: async (senhaAtual: string) =>
      (await api.post<MensagemDTO>('/auth/excluir-conta', { senhaAtual })).data,
  });

export const useAlterarMinhaSenha = () =>
  useMutation({
    // As outras sessões caem; a atual continua com o token novo devolvido
    mutationFn: async (corpo: AlterarMinhaSenhaRequest) =>
      (await api.put<{ mensagem: string; token?: string }>('/api/usuarios/me/senha', corpo)).data,
  });

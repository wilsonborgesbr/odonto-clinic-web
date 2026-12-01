import axios, { AxiosError } from 'axios';
import type { ApiErrorResponse } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export const TOKEN_STORAGE_KEY = 'token';
/** Cache otimista (por navegador) do toggle de visibilidade financeira — o backend
 * (`/api/usuarios/me/preferences`) é a fonte de verdade por usuário; esta chave só
 * evita "piscar" valores visíveis antes do /me responder, e é limpa no logout para
 * não vazar a preferência de um usuário para o próximo que logar no mesmo navegador. */
export const FINANCIAL_VISIBILITY_STORAGE_KEY = 'bokka:financeiro-visivel';
/** Total de pendências de cadastro que o usuário dispensou no aviso (sessionStorage). */
export const PENDENCIAS_DISPENSADO_KEY = 'bokka:pendencias-dispensado';

/** O usuário dispensou o aviso "e-mail ainda não confirmado" nesta sessão (sessionStorage). */
export const EMAIL_AVISO_DISPENSADO_KEY = 'bokka:email-aviso-dispensado';

/** Aviso de assinatura (teste grátis, pagamento pendente) dispensado nesta sessão; guarda o status avisado. */
export const ASSINATURA_AVISO_DISPENSADO_KEY = 'bokka:assinatura-aviso-dispensado';

/** Disparado em toda resposta 402 (acesso pausado por cobrança); o AppLayout ouve e leva para /assinatura. */
export const EVENTO_ASSINATURA_BLOQUEADA = 'bokka:assinatura-bloqueada';

/** Limpa o "dispensar" dos avisos do painel, para não valer para o próximo usuário do navegador. */
export const limparPendenciasDispensado = () => {
  try {
    sessionStorage.removeItem(PENDENCIAS_DISPENSADO_KEY);
    sessionStorage.removeItem(EMAIL_AVISO_DISPENSADO_KEY);
    sessionStorage.removeItem(ASSINATURA_AVISO_DISPENSADO_KEY);
  } catch {
    /* sessionStorage indisponível: nada a limpar */
  }
};

/** Sem resposta em 30 s a requisição desiste e conta como falha de conexão (status 0), como a rede caída. */
export const API_TIMEOUT_MS = 30_000;

export const api = axios.create({
  baseURL: API_URL,
  timeout: API_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Endpoints complementares cujo 403 significa só "sem permissão para isto" — não é sessão inválida.
const IGNORAR_403 = ['/api/cadastros/pendencias'];

// Aceita URL relativa ou absoluta da própria API; compara só o pathname (sem query string) e
// uma URL absoluta de outro host nunca é isenta.
const isento403 = (url: string): boolean => {
  try {
    const alvo = new URL(url, API_URL);
    if (alvo.origin !== new URL(API_URL, window.location.origin).origin) return false;
    return IGNORAR_403.some((p) => alvo.pathname === p);
  } catch {
    return false;
  }
};

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const url = error.config?.url ?? '';
    // 403 de falta de permissão vem do backend com `mensagem`; o de sessão inválida vem sem ela.
    const semPermissao = typeof error.response?.data?.mensagem === 'string';
    const sessaoInvalida =
      error.response?.status === 401 ||
      (error.response?.status === 403 && !semPermissao && !isento403(url));
    // 402: clínica com o acesso pausado por cobrança (teste encerrado, suspensa ou cancelada). A sessão continua
    // valendo, então não desloga: o AppLayout ouve o aviso e leva para /assinatura, onde o dono regulariza.
    if (error.response?.status === 402 && localStorage.getItem(TOKEN_STORAGE_KEY)) {
      window.dispatchEvent(new CustomEvent(EVENTO_ASSINATURA_BLOQUEADA));
    }
    if (sessaoInvalida) {
      if (localStorage.getItem(TOKEN_STORAGE_KEY)) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        limparPendenciasDispensado();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(new ApiError(error));
  },
);

export class ApiError extends Error {
  status: number;
  payload: ApiErrorResponse | null;
  /** Desistiu depois de API_TIMEOUT_MS sem resposta (status 0). */
  tempoEsgotado: boolean;

  constructor(error: AxiosError<ApiErrorResponse>) {
    const status = error.response?.status ?? 0;
    const payload = error.response?.data ?? null;

    const message =
      payload && typeof payload.mensagem === 'string'
        ? payload.mensagem
        : error.message || `Erro HTTP ${status}`;

    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
    this.tempoEsgotado = error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT;
  }

  fieldErrors(): Record<string, string> {
    if (this.payload && typeof this.payload.mensagem === 'object' && this.payload.mensagem !== null) {
      return this.payload.mensagem as Record<string, string>;
    }
    return {};
  }

  friendlyMessage(): string {
    if (this.payload && typeof this.payload.mensagem === 'string') {
      return this.payload.mensagem;
    }
    if (this.status === 0) return 'Não foi possível se conectar ao servidor.';
    if (this.status >= 500) return 'Ocorreu uma instabilidade no servidor. Tente novamente em instantes.';
    return 'Não foi possível concluir. Tente novamente.';
  }
}

export const extractErrorMessage = (err: unknown): string => {
  if (err instanceof ApiError) return err.friendlyMessage();
  if (err instanceof Error) return err.message;
  return 'Ocorreu um erro inesperado.';
};

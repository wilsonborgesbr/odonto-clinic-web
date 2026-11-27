import { ApiError } from './api';

/**
 * A requisição não teve resposta: servidor fora do ar, internet caída ou tempo esgotado. Um erro com resposta
 * (400, 403, 500...) não entra aqui: o servidor respondeu, e cada tela trata o seu.
 */
export const ehFalhaDeConexao = (erro: unknown): boolean => erro instanceof ApiError && erro.status === 0;

/** Opções das consultas que podem ser auxiliares. */
export interface OpcoesConsulta {
  enabled?: boolean;
  /**
   * Consulta de apoio (aviso, painel, contagem, sugestão): a tela tem o que mostrar se ela falhar, então a falha de
   * conexão dela não troca a tela pela página "fora do ar".
   */
  auxiliar?: boolean;
}

/** Desliga, só na consulta auxiliar, o throwOnError global (lib/queryClient). Sem a chave, vale o padrão. */
export const semDerrubar = (auxiliar?: boolean) => (auxiliar ? { throwOnError: false as const } : {});

import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api';
import { ehFalhaDeConexao } from './erros';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: (failureCount, error) => {
        // Tempo esgotado já esperou 30 s: repetir faria a pessoa esperar o triplo para ver o aviso.
        if (error instanceof ApiError && ([401, 402, 403, 404].includes(error.status) || error.tempoEsgotado)) {
          return false;
        }
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
      // Sem resposta do servidor e sem nada para mostrar: a página "fora do ar" (ErrorBoundary) entra no lugar da
      // tela vazia. Com dados já carregados a tela continua, e erros com resposta (4xx, 5xx) cada tela trata.
      throwOnError: (error, query) => ehFalhaDeConexao(error) && query.state.data === undefined,
    },
    mutations: {
      retry: false,
    },
  },
});

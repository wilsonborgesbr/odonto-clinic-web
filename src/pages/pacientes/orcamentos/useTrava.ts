import { useRef } from 'react';

/**
 * Trava síncrona: dois cliques antes de a tela redesenhar o botão desabilitado não podem virar duas gravações.
 * O pedido que chega enquanto outro corre é ignorado.
 */
export const useTrava = () => {
  const emCurso = useRef(false);
  return async (acao: () => Promise<unknown>): Promise<void> => {
    if (emCurso.current) return;
    emCurso.current = true;
    try {
      await acao();
    } finally {
      emCurso.current = false;
    }
  };
};

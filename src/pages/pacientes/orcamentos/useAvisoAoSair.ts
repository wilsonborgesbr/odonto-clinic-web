import { useContext, useEffect, useRef, useState } from 'react';
import { UNSAFE_NavigationContext } from 'react-router-dom';

/**
 * Segura a saída da tela com alterações não salvas: links e navegações do sistema, recarregar e fechar a aba. O botão
 * voltar do navegador não é coberto, porque o BrowserRouter não permite bloquear a navegação.
 */
export const useAvisoAoSair = (temAlteracao: () => boolean) => {
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const [destino, setDestino] = useState<{ ir: () => void } | null>(null);
  const conferir = useRef(temAlteracao);
  useEffect(() => {
    conferir.current = temAlteracao;
  });

  useEffect(() => {
    const historico = navigator;
    const push = historico.push;
    historico.push = (...args) => {
      const ir = () => push.apply(historico, args);
      if (conferir.current()) setDestino({ ir });
      else ir();
    };
    const aoFechar = (e: BeforeUnloadEvent) => {
      if (conferir.current()) e.preventDefault();
    };
    window.addEventListener('beforeunload', aoFechar);
    return () => {
      historico.push = push;
      window.removeEventListener('beforeunload', aoFechar);
    };
  }, [navigator]);

  return {
    perguntando: !!destino,
    ficar: () => setDestino(null),
    sair: () => {
      const d = destino;
      setDestino(null);
      conferir.current = () => false;
      d?.ir();
    },
  };
};

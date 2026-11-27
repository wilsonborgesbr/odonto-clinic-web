import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { PaginaErro } from './PaginaErro';
import type { EstadoErro } from './PaginaErro';
import { ehFalhaDeConexao } from '../lib/erros';

/** Arquivo de uma tela que não chegou (deploy novo ou internet caiu ao trocar de página). */
const falhaAoCarregarTela = (erro: unknown) =>
  erro instanceof Error &&
  /dynamically imported module|Importing a module script failed|Loading chunk|error loading dynamically/i.test(
    erro.message,
  );

const estadoDoErro = (erro: unknown): EstadoErro => {
  if (ehFalhaDeConexao(erro)) return 'fora';
  // Sem internet, a tela que não carregou é "fora do ar"; com internet, quase sempre é versão nova: recarregar resolve.
  if (falhaAoCarregarTela(erro) && typeof navigator !== 'undefined' && !navigator.onLine) return 'fora';
  return 'erro';
};

interface State {
  erro: unknown;
  temErro: boolean;
}

/**
 * Pega o que quebrar ao desenhar a tela (e, pelo React Query, a falha de conexão de uma consulta sem dados ainda)
 * e mostra a página de erro no lugar da tela em branco.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { erro: null, temErro: false };

  static getDerivedStateFromError(erro: unknown): State {
    return { erro, temErro: true };
  }

  componentDidCatch(erro: unknown, info: ErrorInfo) {
    console.error('Erro não tratado na tela:', erro, info.componentStack);
  }

  render() {
    if (this.state.temErro) return <PaginaErro estado={estadoDoErro(this.state.erro)} />;
    return this.props.children;
  }
}

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCw } from 'lucide-react';
import { BokkaMark } from './BokkaMark';
import { TOKEN_STORAGE_KEY } from '../lib/api';

export type EstadoErro = 'erro' | 'fora';

const CONTEUDO: Record<EstadoErro, { tituloAba: string; titulo: string; texto: string }> = {
  erro: {
    tituloAba: 'Algo deu errado · Bokka',
    titulo: 'Algo deu errado por aqui',
    texto: 'O sistema encontrou um problema e não conseguiu carregar esta página. Recarregue para tentar novamente.',
  },
  fora: {
    tituloAba: 'Sem resposta · Bokka',
    titulo: 'O Bokka não está respondendo',
    texto:
      'Pode ser uma instabilidade do sistema ou da sua conexão. Verifique e tente novamente em alguns minutos.',
  },
};

/** Lido direto do navegador: a página pode aparecer fora do AuthProvider (quando é ele que quebrou). */
const temSessao = () => {
  try {
    return !!localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return false;
  }
};

// O reset global de <button> (font: inherit, fora de camada) vence `font-semibold`: o peso vai no <span> do texto.
const botao =
  'inline-flex items-center justify-center gap-2 min-h-12 px-5 rounded-lg border text-base whitespace-nowrap transition-colors motion-reduce:transition-none';

/**
 * Página inteira de erro (esboço docs/landing-esbocos/erro.html): marinho do painel de login nos dois temas.
 * `erro` = falha inesperada do sistema; `fora` = sem resposta do servidor (rede ou tempo esgotado).
 * Os botões recarregam a página inteira: depois de uma falha assim, nada do estado em memória é confiável.
 */
export const PaginaErro = ({ estado }: { estado: EstadoErro }) => {
  const { tituloAba, titulo, texto } = CONTEUDO[estado];
  const logado = temSessao();
  const [recarregando, setRecarregando] = useState(false);
  const h1Ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = tituloAba;
    h1Ref.current?.focus();
  }, [tituloAba]);

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 pt-12 pb-16 text-white bg-[linear-gradient(160deg,var(--color-bokka-marca-1)_0%,var(--color-bokka-marca-2)_45%,var(--color-bokka-marca-3)_100%)]">
      <main className="w-full max-w-[480px] text-center">
        <div className="flex justify-center mb-9" role="img" aria-label="Bokka">
          {/* Página toda centralizada: ícone no eixo do logotipo (o empilhado padrão alinha à esquerda, como no login) */}
          <BokkaMark size={64} withWordmark empilhado wordmarkAltura={33} sobreEscuro className="items-center" />
        </div>
        <h1
          ref={h1Ref}
          tabIndex={-1}
          // Recebe o foco só para o leitor de tela anunciar; o anel global de :focus-visible não deve aparecer aqui.
          style={{ outline: 'none' }}
          className="text-[28px] min-[600px]:text-4xl leading-[1.2] font-bold tracking-[-0.02em] text-balance"
        >
          {titulo}
        </h1>
        <p className="mt-3 text-base leading-[1.55] text-pretty">{texto}</p>

        <div className="mt-8 grid gap-3 min-[600px]:flex min-[600px]:justify-center">
          <button
            type="button"
            aria-disabled={recarregando}
            onClick={() => {
              if (recarregando) return;
              setRecarregando(true);
              window.location.reload();
            }}
            className={`${botao} border-transparent bg-bokka-primary text-white shadow-sm hover:bg-bokka-primary-hover aria-disabled:bg-bokka-primary-hover aria-disabled:cursor-default`}
          >
            <RotateCw className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-semibold">{recarregando ? 'Recarregando…' : 'Recarregar página'}</span>
          </button>
          {/* Link comum (não do roteador): sai da página quebrada com tudo recarregado. */}
          <a
            href={logado ? '/' : '/login'}
            className={`${botao} border-white bg-transparent text-white hover:bg-white/[0.08]`}
          >
            <ArrowLeft className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-semibold">{logado ? 'Voltar para o início' : 'Voltar para o login'}</span>
          </a>
        </div>

        <p className="mt-8 pt-6 border-t border-white/30 text-sm leading-[1.6] text-pretty">
          Contato:{' '}
          <a
            href="mailto:suporte@bokka.com.br?subject=Erro%20no%20Bokka"
            className="font-semibold underline underline-offset-[3px] hover:decoration-2 rounded"
          >
            suporte@bokka.com.br
          </a>
        </p>
      </main>
    </div>
  );
};

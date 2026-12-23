import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BokkaMark } from '../../components/BokkaMark';
import { SITE_URL } from '../../lib/site';
import { linkRodape } from './estiloRegistro';

/**
 * Topo (logo e "Entrar"), cartão centralizado e rodapé do cadastro. No celular o cartão perde a moldura. Logado
 * (outro local na mesma conta), "Entrar" dá lugar a "Voltar", que retorna ao sistema.
 */
export const MolduraRegistro = ({ children, voltarAoSistema = false }: { children: ReactNode; voltarAoSistema?: boolean }) => (
  <div className="min-h-dvh flex flex-col bg-bokka-surface sm:bg-bokka-page text-bokka-ink">
    <header className="w-full max-w-[1120px] mx-auto flex items-center justify-between gap-3 px-4 py-2.5 sm:px-8 sm:py-[18px] border-b border-bokka-border sm:border-0">
      <a href={SITE_URL} className="inline-flex items-center min-h-12 rounded-lg" aria-label="Bokka, página inicial">
        <BokkaMark size={36} withWordmark wordmarkAltura={22} />
      </a>
      <p className="m-0 flex items-center gap-2 text-[15px] text-bokka-ink-2">
        {!voltarAoSistema && <span className="max-[380px]:sr-only">Já tem conta?</span>}
        <Link
          to={voltarAoSistema ? '/' : '/login'}
          className="inline-flex items-center min-h-12 sm:min-h-11 px-4 sm:px-[18px] rounded-full border-[1.5px] border-bokka-border-strong bg-bokka-surface font-bold text-bokka-ink no-underline hover:border-bokka-ink-3 transition-colors motion-reduce:transition-none"
        >
          {voltarAoSistema ? 'Voltar' : 'Entrar'}
        </Link>
      </p>
    </header>

    <main className="flex-1 flex flex-col items-center px-4 pt-6 pb-8 sm:px-8 sm:pt-2 sm:pb-10">
      <div className="w-full sm:max-w-[500px] sm:border sm:border-bokka-border sm:rounded-2xl bg-bokka-surface sm:shadow-[0_12px_32px_-12px_rgb(11_18_32/0.10),0_2px_6px_-2px_rgb(11_18_32/0.05)]">
        {children}
      </div>
    </main>

    <footer className="flex flex-col items-center gap-0.5 px-4 pb-6 sm:px-8 text-sm">
      <nav aria-label="Rodapé" className="flex flex-wrap justify-center gap-x-5">
        {/* Em nova aba, como no aviso do formulário: sair daqui apagaria o que já foi digitado */}
        <Link to="/termos" target="_blank" rel="noopener noreferrer" className={linkRodape}>
          Termos de uso
        </Link>
        <Link to="/privacidade" target="_blank" rel="noopener noreferrer" className={linkRodape}>
          Política de privacidade
        </Link>
        <a href={`${SITE_URL}/suporte`} className={linkRodape}>
          Suporte
        </a>
      </nav>
      <p className="m-0 text-bokka-ink-3">© 2026 Bokka</p>
    </footer>
  </div>
);

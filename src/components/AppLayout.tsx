import { Suspense, useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { PendenciasBanner } from './PendenciasBanner';
import { EmailNaoConfirmadoBanner } from './EmailNaoConfirmadoBanner';
import { AssinaturaBanner } from './AssinaturaBanner';
import { EVENTO_ASSINATURA_BLOQUEADA } from '../lib/api';
import { ROTA_ASSINATURA, ehRotaDeAssinatura } from '../lib/assinatura';
import { assinaturaKeys, useAcessoLiberado, useAssinatura } from '../services/assinaturaService';
import type { AssinaturaResumoDTO } from '../types';

/**
 * Acesso pausado por cobrança: qualquer resposta 402 (lib/api) traz para /assinatura, sem deslogar, e o resumo é
 * relido para a página mostrar o motivo. Com o resumo já dizendo "bloqueada", as outras rotas nem abrem; /assinatura e
 * a página de pagamento (/assinatura/pagamento) continuam abertas, porque é por elas que se volta a pagar.
 */
const useBloqueioPorAssinatura = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const qc = useQueryClient();
  const assinaturaQ = useAssinatura({ auxiliar: true });
  const liberada = useAcessoLiberado();

  useEffect(() => {
    const aoBloquear = () => {
      const atual = qc.getQueryData<AssinaturaResumoDTO>(assinaturaKeys.resumo());
      // Várias consultas recebem 402 juntas: relê o resumo uma vez só, enquanto ele ainda não sabe do bloqueio
      if (!atual?.bloqueada) void qc.invalidateQueries({ queryKey: assinaturaKeys.resumo() });
      if (!ehRotaDeAssinatura(window.location.pathname)) navigate(ROTA_ASSINATURA, { replace: true });
    };
    window.addEventListener(EVENTO_ASSINATURA_BLOQUEADA, aoBloquear);
    return () => window.removeEventListener(EVENTO_ASSINATURA_BLOQUEADA, aoBloquear);
  }, [navigate, qc]);

  return { liberada, foraDaAssinatura: assinaturaQ.data?.bloqueada === true && !ehRotaDeAssinatura(pathname) };
};

const CarregandoPagina = () => (
  <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Carregando a página">
    <div className="h-8 w-8 animate-spin rounded-full border-3 border-bokka-primary border-t-transparent" />
  </div>
);

export const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { liberada, foraDaAssinatura } = useBloqueioPorAssinatura();

  return (
    <div className="min-h-dvh bokka-bg-pattern text-bokka-ink flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 min-h-dvh">
        <Header onToggleSidebar={() => setSidebarOpen((v) => !v)} />
        <main className="flex-1 px-4 lg:px-8 py-6 lg:py-8 pb-20 lg:pb-8">
          <div className="mx-auto max-w-[1440px]">
            {foraDaAssinatura ? (
              <Navigate to={ROTA_ASSINATURA} replace />
            ) : (
              <>
                <AssinaturaBanner />
                <EmailNaoConfirmadoBanner />
                {/* Bloqueada, a consulta de pendências só voltaria 402: o aviso espera o resumo e nem monta */}
                {liberada && <PendenciasBanner />}
                {/* Suspense aqui, não só em volta das rotas: o topo e o menu (com a foto do usuário) aparecem
                    sem esperar o código da página, que chega depois */}
                <Suspense fallback={<CarregandoPagina />}>
                  <Outlet />
                </Suspense>
              </>
            )}
          </div>
        </main>
      </div>

      <BottomNav onOpenMore={() => setSidebarOpen(true)} />
    </div>
  );
};

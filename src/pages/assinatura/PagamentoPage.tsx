import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { NOME_PLANO, ROTA_ASSINATURA, ehPlanoAtual } from '../../lib/assinatura';
import { useAssinatura, usePlanosAssinatura } from '../../services/assinaturaService';
import type { CheckoutAssinaturaDTO } from '../../types';
import { ContaCriadaAviso } from './ContaCriadaAviso';
import { FormularioCobranca } from './FormularioCobranca';
import { PagamentoFatura } from './PagamentoFatura';
import { ResumoPedido } from './ResumoPedido';
import { usePedidoPagamento } from './usePedidoPagamento';
import { useTermoClinica } from '../../hooks/useTermoClinica';

const Falha = ({ texto, tentando, onTentar }: { texto: string; tentando: boolean; onTentar: () => void }) => (
  <div
    role="alert"
    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-bokka-danger/20 bg-bokka-danger-soft px-5 py-4 text-sm text-bokka-danger-ink"
  >
    {texto}
    <Button size="sm" variant="secondary" loading={tentando} onClick={onTentar}>
      Tentar novamente
    </Button>
  </div>
);

const Aviso = ({ children }: { children: ReactNode }) => (
  <div className="rounded-2xl border border-bokka-border bg-bokka-surface-2 px-5 py-4 text-sm text-bokka-ink-2 text-pretty">
    {children}
  </div>
);

/**
 * Página de contratação (/assinatura/pagamento?plano=pro&ciclo=anual): resumo do pedido de um lado e dados de cobrança
 * do outro, antes da fatura do Asaas. Chegam aqui o "Assinar" dos cards de /assinatura e o "Assinar agora" do cadastro.
 * Fica aberta mesmo com o acesso pausado (AppLayout), porque é por ela que se volta a pagar.
 */
export const PagamentoPage = () => {
  const termo = useTermoClinica();
  const { plano, ciclo, conta, escolhe } = usePedidoPagamento();
  const [fatura, setFatura] = useState<CheckoutAssinaturaDTO | null>(null);
  const [confirmado, setConfirmado] = useState(false);
  // 409 no GET do pagamento: a fatura saiu de aberto; o resumo é relido uma vez (PagamentoFatura) e a espera para
  const [encerrada, setEncerrada] = useState(false);
  const encerrar = useCallback(() => setEncerrada(true), []);
  // Com a fatura na tela, relê o resumo de tempos em tempos: é por ele que se sabe que o pagamento foi confirmado
  const assinaturaQ = useAssinatura({ atualizarACadaMs: fatura && !confirmado && !encerrada ? 8000 : undefined });
  const planosQ = usePlanosAssinatura();
  const a = assinaturaQ.data;
  const pagoAgora = !!fatura && a?.status === 'ATIVA' && a.plano === fatura.plano && a.ciclo === fatura.ciclo;
  useEffect(() => {
    if (pagoAgora) setConfirmado(true);
  }, [pagoAgora]);

  useEffect(() => {
    const anterior = document.title;
    document.title = 'Pagamento · Bokka';
    return () => {
      document.title = anterior;
    };
  }, []);

  if (!plano) return <Navigate to={ROTA_ASSINATURA} replace />;

  const escolhido = planosQ.data?.find((p) => p.plano === plano);
  const temPlanoPago = a?.status === 'ATIVA' || a?.status === 'INADIMPLENTE';
  const titulo = `${temPlanoPago && a?.plano !== plano ? 'Mudar para o plano' : 'Assinar o plano'} ${NOME_PLANO[plano]}`;

  const conteudo = () => {
    if (assinaturaQ.isLoading || planosQ.isLoading) {
      return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <Skeleton className="h-96 w-full" rounded="xl" />
          <Skeleton className="h-96 w-full" rounded="xl" />
        </div>
      );
    }
    if (assinaturaQ.isError || !a) {
      return (
        <Falha
          texto={`Não foi possível carregar a assinatura ${termo.doTermo}.`}
          tentando={assinaturaQ.isFetching}
          onTentar={() => void assinaturaQ.refetch()}
        />
      );
    }
    if (planosQ.isError || !planosQ.data) {
      return (
        <Falha texto="Não foi possível carregar os planos." tentando={planosQ.isFetching} onTentar={() => void planosQ.refetch()} />
      );
    }
    if (!a.podeGerenciar) return <Aviso>Somente o proprietário ou sócio pode contratar ou mudar o plano.</Aviso>;
    if (!escolhido) return <Aviso>Este plano não está disponível. Selecione um dos planos na página de assinatura.</Aviso>;

    const jaEhOAtual = ehPlanoAtual(a, plano, ciclo);
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
        <ResumoPedido
          planos={planosQ.data}
          plano={escolhido}
          ciclo={ciclo}
          assinatura={a}
          travado={!!fatura}
          onEscolhe={escolhe}
        />
        <div className="space-y-4 min-w-0">
          {conta && <ContaCriadaAviso conta={conta} />}
          {fatura ? (
            <PagamentoFatura fatura={fatura} nomePlano={escolhido.nome} confirmado={confirmado} onEncerrada={encerrar} />
          ) : jaEhOAtual ? (
            <Aviso>
              Este já é o plano e o ciclo contratados. Para mudar, selecione outro plano ou ciclo no resumo do pedido. Para pagar
              uma fatura em aberto, use a página de assinatura.
            </Aviso>
          ) : (
            <FormularioCobranca plano={escolhido} ciclo={ciclo} cobranca={conta?.cobranca} onGerada={setFatura} />
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={ROTA_ASSINATURA}
          className="inline-flex items-center gap-1 text-sm font-medium text-bokka-ink-3 hover:text-bokka-primary-text"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Voltar para os planos
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-bokka-ink tracking-tight">{titulo}</h1>
        <p className="text-sm text-bokka-ink-3 mt-1">Confira o pedido e informe os dados para a cobrança.</p>
      </div>
      {conteudo()}
    </div>
  );
};

import { useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';
import { bokkaToast } from '../../components/ui/Toast';
import { ApiError } from '../../lib/api';
import { cicloDaUrl, planoDaUrl, rotaPagamento } from '../../lib/assinatura';
import { diasAteData, formatDate } from '../../lib/utils';
import { assinaturaKeys, useAssinatura, useCancelarAssinatura, usePlanosAssinatura } from '../../services/assinaturaService';
import { CartaoStatus } from './CartaoStatus';
import { FaturasAssinatura } from './FaturasAssinatura';
import { PlanosAssinatura } from './PlanosAssinatura';
import type { AssinaturaResumoDTO } from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import type { FrasesTermo } from '../../lib/termoClinica';

const mensagemCancelamento = (a: AssinaturaResumoDTO, t: FrasesTermo) => {
  const acessoPago = a.acessoPagoAte && (diasAteData(a.acessoPagoAte) ?? -1) >= 0;
  return acessoPago
    ? `O acesso continua até ${formatDate(a.acessoPagoAte)} e não haverá novas cobranças. Depois disso, será preciso assinar um plano para voltar a usar o Bokka.`
    : `O acesso ${t.doTermo} será encerrado agora e não haverá novas cobranças. Para voltar a usar o Bokka, será preciso assinar um plano.`;
};

/** Depois de pagar na aba do Asaas, a pessoa volta para esta: relê o status e as faturas na volta. */
const useReleituraAoVoltar = () => {
  const qc = useQueryClient();
  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState !== 'visible') return;
      void qc.invalidateQueries({ queryKey: assinaturaKeys.resumo() });
      void qc.invalidateQueries({ queryKey: [...assinaturaKeys.all, 'faturas'] });
    };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
  }, [qc]);
};

/** /assinatura?plano=pro (link antigo ou salvo) leva direto à página de pagamento desse plano. */
export const AssinaturaPage = () => {
  const [params] = useSearchParams();
  const plano = planoDaUrl(params.get('plano'));
  if (plano) return <Navigate to={rotaPagamento(plano, cicloDaUrl(params.get('ciclo')) ?? 'MENSAL')} replace />;
  return <PaginaAssinatura />;
};

const PaginaAssinatura = () => {
  const termo = useTermoClinica();
  const assinaturaQ = useAssinatura();
  // Já busca o catálogo junto com o status: os dois aparecem na mesma tela
  usePlanosAssinatura();
  const cancelarM = useCancelarAssinatura();
  const [confirmarCancelamento, setConfirmarCancelamento] = useState(false);
  useReleituraAoVoltar();

  useEffect(() => {
    const anterior = document.title;
    document.title = 'Assinatura · Bokka';
    return () => {
      document.title = anterior;
    };
  }, []);

  const a = assinaturaQ.data;

  const cancelar = async () => {
    try {
      const resumo = await cancelarM.mutateAsync();
      bokkaToast.success(
        resumo.status === 'CANCELAMENTO_AGENDADO' && resumo.acessoPagoAte
          ? `Assinatura cancelada. O acesso continua até ${formatDate(resumo.acessoPagoAte)}.`
          : 'Assinatura cancelada.',
      );
    } catch (err) {
      bokkaToast.error(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível cancelar a assinatura. Tente novamente.');
    } finally {
      setConfirmarCancelamento(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-bokka-ink tracking-tight">Assinatura</h1>
        <p className="text-sm text-bokka-ink-3 mt-1">Plano do Bokka, pagamentos e faturas {termo.doTermo}.</p>
      </div>

      {assinaturaQ.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full" rounded="xl" />
          <Skeleton className="h-72 w-full" rounded="xl" />
        </div>
      ) : assinaturaQ.isError || !a ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-bokka-danger/20 bg-bokka-danger-soft px-5 py-4 text-sm text-bokka-danger-ink"
        >
          Não foi possível carregar a assinatura {termo.doTermo}.
          <Button size="sm" variant="secondary" loading={assinaturaQ.isFetching} onClick={() => void assinaturaQ.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <>
          <CartaoStatus
            assinatura={a}
            atualizando={assinaturaQ.isFetching}
            onAtualizar={() => void assinaturaQ.refetch()}
            onCancelar={() => setConfirmarCancelamento(true)}
          />
          <PlanosAssinatura assinatura={a} />
          {a.podeGerenciar && <FaturasAssinatura />}

          <ConfirmModal
            open={confirmarCancelamento}
            onClose={() => setConfirmarCancelamento(false)}
            onConfirm={() => void cancelar()}
            title="Cancelar assinatura?"
            message={mensagemCancelamento(a, termo)}
            confirmLabel="Cancelar assinatura"
            cancelLabel="Manter assinatura"
            danger
            loading={cancelarM.isPending}
          />
        </>
      )}
    </div>
  );
};

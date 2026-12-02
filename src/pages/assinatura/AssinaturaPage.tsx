import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ExternalLink, RotateCw } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';
import { bokkaToast } from '../../components/ui/Toast';
import { ApiError } from '../../lib/api';
import { CICLO_ROTULO, NOME_PLANO, STATUS_ASSINATURA, dias, linkDeFaturaSeguro } from '../../lib/assinatura';
import { cn, diasAteData, formatDate } from '../../lib/utils';
import { assinaturaKeys, useAssinatura, useCancelarAssinatura, usePlanosAssinatura } from '../../services/assinaturaService';
import { FaturasAssinatura } from './FaturasAssinatura';
import { PlanosAssinatura } from './PlanosAssinatura';
import type { AssinaturaResumoDTO } from '../../types';

const nomeDoPlano = (a: AssinaturaResumoDTO) =>
  a.plano ? `Plano ${NOME_PLANO[a.plano]}${a.ciclo ? ` (${CICLO_ROTULO[a.ciclo]})` : ''}` : null;

/** Título e explicação de cada status; os prazos já vêm calculados pelo backend. */
const descrever = (a: AssinaturaResumoDTO): { titulo: string; texto: string } => {
  const plano = nomeDoPlano(a);
  switch (a.status) {
    case 'CORTESIA':
      return { titulo: 'Acesso cortesia', texto: 'A clínica usa o Bokka sem cobrança.' };
    case 'TRIAL': {
      const d = a.diasRestantesTrial ?? 0;
      return {
        titulo: d <= 0 ? 'Último dia do teste grátis' : `Teste grátis: ${d === 1 ? 'falta' : 'faltam'} ${dias(d)}`,
        texto: `Todos os recursos estão liberados${a.trialFim ? ` até ${formatDate(a.trialFim)}` : ''}. Escolha um plano para continuar usando o Bokka depois disso.`,
      };
    }
    case 'TRIAL_EXPIRADO':
      return { titulo: 'O teste grátis terminou', texto: 'Escolha um plano para voltar a usar o Bokka.' };
    case 'ATIVA':
      return {
        titulo: plano ?? 'Assinatura ativa',
        texto: a.proximoVencimento
          ? `Assinatura em dia. Próximo vencimento em ${formatDate(a.proximoVencimento)}.`
          : 'Assinatura em dia.',
      };
    case 'INADIMPLENTE': {
      const c = a.diasRestantesCarencia ?? 0;
      const venceu = a.atrasadoDesde ? `A fatura venceu em ${formatDate(a.atrasadoDesde)}. ` : '';
      const prazo = c <= 0 ? 'O acesso continua somente até hoje' : `O acesso continua por mais ${dias(c)}`;
      return {
        titulo: 'Pagamento pendente',
        texto: `${venceu}${prazo}; depois disso, fica suspenso até o pagamento.`,
      };
    }
    case 'SUSPENSA':
      return {
        titulo: 'Acesso suspenso',
        texto: 'O acesso da clínica está suspenso por pendência financeira. Pague a fatura para voltar a usar o sistema.',
      };
    case 'CANCELAMENTO_AGENDADO':
      return {
        titulo: 'Assinatura cancelada',
        texto: `${a.acessoPagoAte ? `O acesso continua até ${formatDate(a.acessoPagoAte)}. ` : ''}Não haverá novas cobranças. Para continuar usando o Bokka, escolha um plano.`,
      };
    case 'CANCELADA':
      return { titulo: 'Assinatura cancelada', texto: 'Assine um plano para reativar o acesso.' };
  }
};

const mensagemCancelamento = (a: AssinaturaResumoDTO) => {
  const acessoPago = a.acessoPagoAte && (diasAteData(a.acessoPagoAte) ?? -1) >= 0;
  return acessoPago
    ? `O acesso continua até ${formatDate(a.acessoPagoAte)} e não haverá novas cobranças. Depois disso, será preciso assinar um plano para voltar a usar o Bokka.`
    : 'O acesso da clínica será encerrado agora e não haverá novas cobranças. Para voltar a usar o Bokka, será preciso assinar um plano.';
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

export const AssinaturaPage = () => {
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
        <p className="text-sm text-bokka-ink-3 mt-1">Plano do Bokka, pagamentos e faturas da clínica.</p>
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
          Não foi possível carregar a assinatura da clínica.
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
            message={mensagemCancelamento(a)}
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

interface CartaoStatusProps {
  assinatura: AssinaturaResumoDTO;
  atualizando: boolean;
  onAtualizar: () => void;
  onCancelar: () => void;
}

const CartaoStatus = ({ assinatura: a, atualizando, onAtualizar, onCancelar }: CartaoStatusProps) => {
  const { titulo, texto } = descrever(a);
  const st = STATUS_ASSINATURA[a.status];
  const fatura = a.podeGerenciar && linkDeFaturaSeguro(a.ultimaInvoiceUrl) ? a.ultimaInvoiceUrl : null;
  const faturaUrgente = a.status === 'INADIMPLENTE' || a.status === 'SUSPENSA';
  const podeCancelar = a.podeGerenciar && (a.status === 'ATIVA' || a.status === 'INADIMPLENTE');

  return (
    <section
      aria-labelledby="status-assinatura-titulo"
      className={cn(
        'rounded-2xl border bg-bokka-surface p-5 sm:p-6 shadow-sm',
        a.bloqueada ? 'border-bokka-danger/40' : faturaUrgente ? 'border-bokka-warning/50' : 'border-bokka-border',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <Badge tone={st.tom} dot>
            {st.rotulo}
          </Badge>
          <h2 id="status-assinatura-titulo" className="text-xl font-semibold text-bokka-ink text-balance">
            {titulo}
          </h2>
          <p className="text-sm text-bokka-ink-2 max-w-2xl text-pretty">{texto}</p>
          {a.bloqueada && !a.podeGerenciar && (
            <p className="text-sm font-semibold text-bokka-ink max-w-2xl text-pretty">
              Para regularizar, fale com o proprietário ou sócio da clínica.
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          loading={atualizando}
          icon={<RotateCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />}
          onClick={onAtualizar}
        >
          Atualizar
        </Button>
      </div>

      {(fatura || podeCancelar) && (
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {fatura && (
            <a
              href={fatura}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md text-sm transition-colors',
                faturaUrgente
                  ? 'bg-bokka-primary text-white shadow-sm hover:bg-bokka-primary-hover'
                  : 'bg-bokka-surface text-bokka-ink border border-bokka-border-strong hover:bg-bokka-surface-3',
              )}
            >
              <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-semibold">{faturaUrgente ? 'Pagar fatura' : 'Ver fatura atual'}</span>
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          )}
          {podeCancelar && (
            // O reset global de <button> (color: inherit, fora de camada) vence a cor do Tailwind: ela vai no <span>
            <Button variant="ghost" onClick={onCancelar}>
              <span className="text-bokka-danger-ink">Cancelar assinatura</span>
            </Button>
          )}
        </div>
      )}
    </section>
  );
};

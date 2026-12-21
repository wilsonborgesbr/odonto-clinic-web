import { AlertTriangle, Landmark, RefreshCw } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { AvisoForaDoPlano } from '../AvisoForaDoPlano';
import { ApiError } from '../../lib/api';
import { useRecursoForaDoPlano } from '../../services/assinaturaService';
import { useStatusAsaasFinanceiro } from '../../services/asaasFinanceiroService';
import { AsaasConectar } from './AsaasConectar';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import { AsaasConexaoAtual } from './AsaasConexaoAtual';

/**
 * Card da conta Asaas da clínica em Configurações (só proprietário e sócio: quem renderiza decide). Como no Google
 * Agenda, o status responde mesmo fora do plano: quem rebaixou para o Start ainda vê e desconecta a conta antiga, mas
 * conectar uma nova só no Pro e no Master.
 */
export const AsaasFinanceiroCard = () => {
  const { pf } = useTermoClinica();
  const statusQ = useStatusAsaasFinanceiro();
  const status = statusQ.data;
  const foraDoPlano = useRecursoForaDoPlano('asaasFinanceiro');

  return (
    <Card>
      <div className="flex items-start gap-4">
        <span className="w-11 h-11 rounded-xl bg-bokka-surface-2 border border-bokka-border text-bokka-primary-text flex items-center justify-center shrink-0">
          <Landmark className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-semibold text-bokka-ink">Asaas</h2>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-bokka-primary-soft text-bokka-primary-text">
              Financeiro
            </span>
          </div>
          <p className="text-xs text-bokka-ink-3 mt-1 text-pretty">
            Conecte a conta Asaas {pf ? 'do seu consultório' : 'da sua clínica'} para cobrar pacientes por aqui. Os pagamentos caem
            direto na sua conta.
          </p>
        </div>
      </div>

      {/* text-sm aqui: o reset global `button { font: inherit }` faz os botões herdarem o tamanho do contêiner. */}
      <div className="mt-4 text-sm space-y-3">
        {status?.aviso && (
          <div role="alert" className="rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft p-4 flex gap-3 text-bokka-warning-ink leading-relaxed">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <p className="text-pretty">{status.aviso}</p>
          </div>
        )}

        {statusQ.isLoading ? (
          <div className="space-y-2" aria-busy="true" aria-label="Consultando a conta Asaas">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-24 w-full" rounded="xl" />
          </div>
        ) : statusQ.isError || !status ? (
          <div role="alert" className="rounded-xl border border-bokka-danger/30 bg-bokka-danger-soft p-4 text-sm">
            <p className="text-bokka-danger-ink">
              {statusQ.error instanceof ApiError && statusQ.error.status !== 0
                ? statusQ.error.friendlyMessage()
                : 'Não foi possível consultar a conta Asaas agora. Verifique a conexão.'}
            </p>
            <Button
              size="sm"
              variant="secondary"
              className="mt-3"
              icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
              onClick={() => void statusQ.refetch()}
              loading={statusQ.isFetching}
            >
              Tentar novamente
            </Button>
          </div>
        ) : status.conectado ? (
          <AsaasConexaoAtual status={status} atualizando={statusQ.isFetching} onAtualizar={() => void statusQ.refetch()} />
        ) : foraDoPlano ? (
          <AvisoForaDoPlano compacto mensagem={foraDoPlano} />
        ) : (
          <AsaasConectar />
        )}
      </div>
    </Card>
  );
};

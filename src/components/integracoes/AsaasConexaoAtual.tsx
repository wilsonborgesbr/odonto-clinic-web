import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { Badge } from '../ui/Badge';
import type { BadgeTone } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ConfirmModal } from '../ui/Modal';
import { bokkaToast } from '../ui/Toast';
import { ApiError } from '../../lib/api';
import { formatDateTime } from '../../lib/utils';
import { useDesconectarAsaasFinanceiro } from '../../services/asaasFinanceiroService';
import type { StatusAsaasFinanceiroDTO } from '../../types';

const KYC: Record<string, { rotulo: string; tom: BadgeTone }> = {
  APPROVED: { rotulo: 'Aprovado', tom: 'success' },
  AWAITING_APPROVAL: { rotulo: 'Em análise', tom: 'info' },
  PENDING: { rotulo: 'Pendente', tom: 'warning' },
  REJECTED: { rotulo: 'Recusado', tom: 'danger' },
};

const municipio = (integrado: boolean | null) => {
  if (integrado === null) return 'Não foi possível confirmar no momento';
  return integrado ? 'Sim, o Asaas emite nota fiscal na cidade da conta' : 'Ainda não: o Asaas não emite nota fiscal na cidade da conta';
};

interface AsaasConexaoAtualProps {
  status: StatusAsaasFinanceiroDTO;
  atualizando: boolean;
  onAtualizar: () => void;
}

/** Conta conectada (inclusive com a chave recusada, ou fora do plano depois de rebaixar): dados e o desconectar. */
export const AsaasConexaoAtual = ({ status, atualizando, onAtualizar }: AsaasConexaoAtualProps) => {
  const desconectarM = useDesconectarAsaasFinanceiro();
  const [confirmar, setConfirmar] = useState(false);
  const recusada = status.syncStatus === 'ERRO_AUTH';
  const kyc = status.contaStatusKyc ? KYC[status.contaStatusKyc] : undefined;

  const desconectar = async () => {
    try {
      await desconectarM.mutateAsync();
      bokkaToast.success('Conta Asaas desconectada.');
    } catch (err) {
      bokkaToast.error(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível desconectar.');
    } finally {
      setConfirmar(false);
    }
  };

  return (
    <div className="rounded-xl border border-bokka-border bg-bokka-surface-2 p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={recusada ? 'danger' : 'success'} dot>
          {recusada ? 'Chave recusada' : 'Conectada'}
        </Badge>
        {status.ambiente === 'SANDBOX' && <Badge tone="warning">Ambiente de testes</Badge>}
      </div>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
        <dt className="text-bokka-ink-3">Conta Asaas</dt>
        <dd className="font-medium text-bokka-ink break-words">{status.contaNome ?? 'Não informada'}</dd>
        <dt className="text-bokka-ink-3">Chave de API</dt>
        <dd className="text-bokka-ink-2">
          {status.apiKeyUltimos4 ? (
            <>
              terminada em <span className="font-mono text-bokka-ink">{status.apiKeyUltimos4}</span>
            </>
          ) : (
            'Não informada'
          )}
        </dd>
        <dt className="text-bokka-ink-3">Situação cadastral</dt>
        <dd>
          {kyc ? <Badge tone={kyc.tom}>{kyc.rotulo}</Badge> : <span className="text-bokka-ink-2">{status.contaStatusKyc ?? 'Não informada'}</span>}
        </dd>
        <dt className="text-bokka-ink-3">Nota fiscal no município</dt>
        <dd className="text-bokka-ink-2">{municipio(status.municipioIntegrado)}</dd>
        {status.conectadoEm && (
          <>
            <dt className="text-bokka-ink-3">Conectada em</dt>
            <dd className="text-bokka-ink-2 tabular-nums">{formatDateTime(status.conectadoEm)}</dd>
          </>
        )}
      </dl>
      {status.contaStatusKyc === 'PENDING' && (
        <p className="text-xs text-bokka-ink-2 leading-relaxed">
          Complete o cadastro da conta no Asaas para poder receber as cobranças.
        </p>
      )}
      {!status.asaasRespondeu && !recusada && (
        <p role="status" className="text-xs text-bokka-ink-3 leading-relaxed">
          O Asaas não respondeu agora: estes são os últimos dados guardados.{' '}
          <button
            type="button"
            onClick={onAtualizar}
            disabled={atualizando}
            className="font-semibold text-bokka-link hover:text-bokka-link-hover underline underline-offset-2 disabled:opacity-60"
          >
            {atualizando ? 'Consultando…' : 'Consultar novamente'}
          </button>
        </p>
      )}
      <Button variant="secondary" size="sm" icon={<LogOut className="w-4 h-4" aria-hidden="true" />} onClick={() => setConfirmar(true)}>
        {recusada ? 'Desconectar para trocar a chave' : 'Desconectar'}
      </Button>
      <ConfirmModal
        open={confirmar}
        onClose={() => setConfirmar(false)}
        onConfirm={() => void desconectar()}
        title="Desconectar conta Asaas"
        message="A chave de API armazenada será removida e o webhook será excluído da conta Asaas. Os lançamentos existentes no Asaas permanecem inalterados. É possível reconectar a qualquer momento."
        confirmLabel="Desconectar"
        danger
        loading={desconectarM.isPending}
      />
    </div>
  );
};

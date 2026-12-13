import { useId, useRef, useState } from 'react';
import { AlertTriangle, Ban, Download, Info, RefreshCw, XCircle } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { bokkaToast } from '../../components/ui/Toast';
import { ApiError } from '../../lib/api';
import { linkDeFaturaSeguro } from '../../lib/assinatura';
import { ORIGEM_NOTA_FISCAL, STATUS_NOTA_FISCAL } from '../../lib/notaFiscalAsaas';
import { cn, formatCurrency, formatDate, formatDateTime } from '../../lib/utils';
import { useAtualizarNotaFiscal, useCancelarNotaFiscal } from '../../services/notaFiscalAsaasService';
import type { NotaFiscalDTO } from '../../types';

const textoDoErro = (err: unknown, padrao: string): string => {
  if (!(err instanceof ApiError)) return padrao;
  if (err.tempoEsgotado) return 'O Asaas está demorando para responder. Atualize a situação em instantes.';
  return Object.values(err.fieldErrors())[0] ?? err.friendlyMessage();
};

interface NotaFiscalDetalheProps {
  nota: NotaFiscalDTO;
  /** Relê as notas da conta (depois de um 409 ou de uma resposta perdida). */
  onReler: () => void;
  /** Versão compacta: nota anterior (com erro ou cancelada) acima de uma nova emissão. */
  compacto?: boolean;
}

/**
 * Nota emitida: situação, número, documentos e as ações. O cancelamento pede confirmação reforçada aqui mesmo, sem abrir
 * outra janela por cima.
 */
export const NotaFiscalDetalhe = ({ nota: n, onReler, compacto = false }: NotaFiscalDetalheProps) => {
  const atualizarM = useAtualizarNotaFiscal();
  const cancelarM = useCancelarNotaFiscal();
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [ciente, setCiente] = useState(false);
  const enviandoRef = useRef(false);
  const cienteId = useId();
  const status = STATUS_NOTA_FISCAL[n.status];

  const atualizar = async () => {
    if (enviandoRef.current) return;
    enviandoRef.current = true;
    setErro(null);
    try {
      const nova = await atualizarM.mutateAsync(n.id);
      if (nova.status !== n.status) bokkaToast.success(`Situação da nota: ${STATUS_NOTA_FISCAL[nova.status].rotulo.toLowerCase()}.`);
    } catch (err) {
      setErro(textoDoErro(err, 'Não foi possível atualizar a situação. Tente novamente.'));
      if (err instanceof ApiError && (err.status === 409 || err.status === 404 || err.status === 0)) onReler();
    } finally {
      enviandoRef.current = false;
    }
  };

  const cancelar = async () => {
    if (!ciente || enviandoRef.current) return;
    enviandoRef.current = true;
    setErro(null);
    try {
      const nova = await cancelarM.mutateAsync(n.id);
      setConfirmando(false);
      setCiente(false);
      bokkaToast.success(
        nova.status === 'CANCELADA' ? 'Nota fiscal cancelada.' : 'Pedido de cancelamento enviado à prefeitura.',
      );
    } catch (err) {
      setErro(textoDoErro(err, 'Não foi possível cancelar a nota. Tente novamente.'));
      if (err instanceof ApiError && (err.status === 409 || err.status === 404 || err.status === 0)) onReler();
    } finally {
      enviandoRef.current = false;
    }
  };

  const pdf = linkDeFaturaSeguro(n.pdfUrl) ? n.pdfUrl : null;
  const xml = linkDeFaturaSeguro(n.xmlUrl) ? n.xmlUrl : null;
  const rps = [n.rpsSerie && `série ${n.rpsSerie}`, n.rpsNumero && `RPS ${n.rpsNumero}`].filter(Boolean).join(', ');

  return (
    <section
      aria-label={`Nota fiscal ${n.numero ? `nº ${n.numero}` : ''}`.trim()}
      className={cn('space-y-3 text-sm', compacto && 'rounded-xl border border-bokka-border p-3')}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-bokka-ink">
            {n.numero ? `Nota nº ${n.numero}` : compacto ? 'Nota anterior' : 'Nota fiscal'}
          </span>
          <Badge tone={status.tom} dot>
            {status.rotulo}
          </Badge>
        </div>
        <span className="font-semibold text-bokka-ink tabular-nums">{formatCurrency(n.valor)}</span>
      </div>

      {n.alertaMensagem && (n.status === 'AUTORIZADA' || n.status === 'CANCELAMENTO_RECUSADO') && (
        <div role="alert" className="rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft p-3 flex gap-2 text-bokka-warning-ink">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <p className="text-pretty">{n.alertaMensagem}</p>
        </div>
      )}

      {n.status === 'ERRO' && (
        <div className="rounded-xl border border-bokka-danger/30 bg-bokka-danger-soft p-3 flex gap-2 text-bokka-danger-ink">
          <XCircle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <p className="text-pretty">
            A nota não foi emitida.{' '}
            {n.mensagemPrefeitura ? `Motivo informado: ${n.mensagemPrefeitura}` : 'O motivo não foi informado pela prefeitura.'}
            {!compacto && ' Corrija o que foi apontado e emita a nota novamente.'}
          </p>
        </div>
      )}

      {n.status === 'CANCELAMENTO_RECUSADO' && (
        <div className="rounded-xl border border-bokka-danger/30 bg-bokka-danger-soft p-3 flex gap-2 text-bokka-danger-ink">
          <XCircle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <p className="text-pretty">
            A prefeitura recusou o cancelamento, e a nota continua válida.
            {n.mensagemPrefeitura && ` Motivo informado: ${n.mensagemPrefeitura}`}
          </p>
        </div>
      )}

      {n.aviso && !compacto && (
        <p className="rounded-xl border border-bokka-info/30 bg-bokka-info-soft p-3 flex gap-2 text-bokka-info-ink">
          <Info className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className="text-pretty">{n.aviso}</span>
        </p>
      )}

      {!compacto && (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 rounded-xl bg-bokka-surface-2 px-4 py-3">
          {n.numero && (
            <>
              <dt className="text-bokka-ink-3">Número</dt>
              <dd className="text-bokka-ink tabular-nums">{n.numero}</dd>
            </>
          )}
          {rps && (
            <>
              <dt className="text-bokka-ink-3">Série e RPS</dt>
              <dd className="text-bokka-ink tabular-nums">{rps}</dd>
            </>
          )}
          {n.codigoVerificacao && (
            <>
              <dt className="text-bokka-ink-3">Código de verificação</dt>
              <dd className="text-bokka-ink font-mono break-all">{n.codigoVerificacao}</dd>
            </>
          )}
          {n.dataCompetencia && (
            <>
              <dt className="text-bokka-ink-3">Competência</dt>
              <dd className="text-bokka-ink tabular-nums">{formatDate(n.dataCompetencia)}</dd>
            </>
          )}
          <dt className="text-bokka-ink-3">Origem</dt>
          <dd className="text-bokka-ink">{ORIGEM_NOTA_FISCAL[n.origem].rotulo}</dd>
          {n.descricao && (
            <>
              <dt className="text-bokka-ink-3">Descrição</dt>
              <dd className="text-bokka-ink break-words">{n.descricao}</dd>
            </>
          )}
          {n.emitidaEm && (
            <>
              <dt className="text-bokka-ink-3">Emitida</dt>
              <dd className="text-bokka-ink">
                {n.emitidaPorNome ? `por ${n.emitidaPorNome} em ` : 'em '}
                <span className="tabular-nums">{formatDateTime(n.emitidaEm)}</span>
              </dd>
            </>
          )}
          {n.canceladaEm && (
            <>
              <dt className="text-bokka-ink-3">Cancelamento</dt>
              <dd className="text-bokka-ink">
                {n.canceladaPorNome ? `pedido por ${n.canceladaPorNome} em ` : 'pedido em '}
                <span className="tabular-nums">{formatDateTime(n.canceladaEm)}</span>
              </dd>
            </>
          )}
        </dl>
      )}

      {erro && (
        <p role="alert" className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-bokka-danger-ink text-pretty">
          {erro}
        </p>
      )}

      {!compacto && n.status === 'AUTORIZADA' && !n.podeCancelar && (
        <p className="text-xs text-bokka-ink-3 text-pretty">
          O cancelamento desta nota pelo Asaas não está disponível para o município. Se for necessário, faça o
          cancelamento no portal da prefeitura.
        </p>
      )}

      {/* A nota pode deixar de aceitar cancelamento com a janela aberta (releitura ou webhook) */}
      {confirmando && n.podeCancelar ? (
        <div className="rounded-xl border border-bokka-danger/40 bg-bokka-danger-soft p-4 space-y-3 text-bokka-danger-ink">
          <p className="font-semibold">Cancelar a nota fiscal{n.numero ? ` nº ${n.numero}` : ''}?</p>
          <p className="text-pretty">
            O cancelamento fiscal é irreversível. Depois de confirmado pela prefeitura, a nota não pode ser reativada, e
            uma nova nota precisará ser emitida se o serviço continuar devido.
          </p>
          <label htmlFor={cienteId} className="flex items-start gap-2 cursor-pointer">
            <input
              id={cienteId}
              type="checkbox"
              checked={ciente}
              onChange={(e) => setCiente(e.target.checked)}
              className="mt-0.5 w-4 h-4 shrink-0 accent-bokka-danger cursor-pointer"
            />
            <span className="text-pretty">Entendo que o cancelamento não pode ser desfeito.</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="danger"
              size="sm"
              disabled={!ciente}
              loading={cancelarM.isPending}
              icon={<Ban className="w-4 h-4" aria-hidden="true" />}
              onClick={() => void cancelar()}
            >
              Confirmar cancelamento
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={cancelarM.isPending}
              onClick={() => {
                setConfirmando(false);
                setCiente(false);
              }}
            >
              Voltar
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {pdf && (
            <a
              href={pdf}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-3 rounded-md border border-bokka-border-strong bg-bokka-surface text-bokka-ink font-semibold inline-flex items-center gap-1.5 hover:bg-bokka-surface-3 transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Baixar PDF
            </a>
          )}
          {xml && (
            <a
              href={xml}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-3 rounded-md border border-bokka-border-strong bg-bokka-surface text-bokka-ink font-semibold inline-flex items-center gap-1.5 hover:bg-bokka-surface-3 transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Baixar XML
            </a>
          )}
          {n.status !== 'CANCELADA' && n.status !== 'ERRO' && (
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
              loading={atualizarM.isPending}
              onClick={() => void atualizar()}
            >
              Atualizar situação
            </Button>
          )}
          {n.podeCancelar && (
            <Button
              size="sm"
              variant="ghost"
              className="text-bokka-danger-ink hover:bg-bokka-danger-soft hover:text-bokka-danger-ink"
              icon={<Ban className="w-4 h-4" aria-hidden="true" />}
              onClick={() => {
                setErro(null);
                setConfirmando(true);
              }}
            >
              Cancelar nota
            </Button>
          )}
        </div>
      )}
    </section>
  );
};

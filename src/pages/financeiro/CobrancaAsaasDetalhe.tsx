import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Download, ExternalLink, RefreshCw } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import type { BadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { linkDeFaturaSeguro } from '../../lib/assinatura';
import { formatarLinhaDigitavel, qrPixBase64 } from '../../lib/pagamento';
import { formatCurrency, formatDate, formatDateTime } from '../../lib/utils';
import { cobrancaPaga } from '../../services/asaasFinanceiroService';
import type { CobrancaAsaasDTO, StatusCobrancaAsaas } from '../../types';
import { CopiarCodigo } from '../assinatura/CopiarCodigo';

const STATUS_COBRANCA: Record<StatusCobrancaAsaas, { rotulo: string; tom: BadgeTone }> = {
  CRIANDO: { rotulo: 'Gerando', tom: 'info' },
  INCERTA: { rotulo: 'Gerando', tom: 'info' },
  PENDENTE: { rotulo: 'Aguardando pagamento', tom: 'warning' },
  VENCIDA: { rotulo: 'Vencida', tom: 'danger' },
  CONFIRMADA: { rotulo: 'Pagamento confirmado', tom: 'success' },
  RECEBIDA: { rotulo: 'Paga', tom: 'success' },
  ESTORNADA: { rotulo: 'Estornada', tom: 'neutral' },
  REMOVIDA: { rotulo: 'Removida no Asaas', tom: 'neutral' },
};

const linkClasse =
  'inline-flex w-full items-center justify-center gap-2 h-10 px-4 rounded-md border border-bokka-border-strong bg-bokka-surface text-sm text-bokka-ink hover:bg-bokka-surface-3 transition-colors';

const LinkExterno = ({ href, icone, children }: { href: string; icone: ReactNode; children: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={linkClasse}>
    {icone}
    <span className="font-semibold">{children}</span>
    <span className="sr-only"> (abre em nova aba)</span>
  </a>
);

interface CobrancaAsaasDetalheProps {
  cobranca: CobrancaAsaasDTO;
  atualizando: boolean;
  onAtualizar: () => void;
}

/** Cobrança já gerada: situação, Pix (QR e copia e cola) ou linha digitável, link da fatura e "Atualizar". */
export const CobrancaAsaasDetalhe = ({ cobranca: c, atualizando, onAtualizar }: CobrancaAsaasDetalheProps) => {
  const st = STATUS_COBRANCA[c.status];
  const paga = cobrancaPaga(c);
  const gerando = c.status === 'CRIANDO' || c.status === 'INCERTA';
  const qr = qrPixBase64(c.pix?.qrCodeBase64);
  const fatura = linkDeFaturaSeguro(c.linkPagamento) ? c.linkPagamento : null;
  const pdf = linkDeFaturaSeguro(c.boletoUrl) ? c.boletoUrl : null;
  const semCodigo = !paga && !gerando && !c.pix && !c.boleto;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={st.tom} dot>
            {st.rotulo}
          </Badge>
          <span className="text-xs font-semibold text-bokka-ink-3">{c.tipo === 'PIX' ? 'Pix' : 'Boleto'}</span>
        </div>
        <p className="text-sm text-bokka-ink-2 tabular-nums">
          <span className="font-semibold text-bokka-ink">{formatCurrency(c.valor)}</span> · vence em {formatDate(c.vencimento)}
        </p>
      </div>

      {c.pagamentoEmDuplicidade && (
        <p role="alert" className="flex gap-2 rounded-lg border border-bokka-warning/30 bg-bokka-warning-soft px-3 py-2 text-sm text-bokka-warning-ink">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className="text-pretty">
            O paciente pagou esta cobrança no Asaas, mas a conta já estava quitada ou cancelada por outro meio. Nada foi
            somado à conta. Confira se é o caso de devolver o valor.
          </span>
        </p>
      )}

      {paga ? (
        <div className="flex gap-3 rounded-xl bg-bokka-success-soft px-4 py-3 text-sm text-bokka-success-ink">
          <CheckCircle2 className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold">Pagamento recebido{c.pagoEm ? ` em ${formatDate(c.pagoEm)}` : ''}.</p>
            {c.valorLiquido !== null && (
              <p className="tabular-nums">
                Líquido {formatCurrency(c.valorLiquido)}
                {c.taxaAsaas !== null && ` (taxa do Asaas ${formatCurrency(c.taxaAsaas)})`}
              </p>
            )}
            {!c.pagamentoEmDuplicidade && <p>A baixa na conta a receber é feita sozinha.</p>}
          </div>
        </div>
      ) : gerando ? (
        <p role="status" className="text-sm text-bokka-ink-2">A cobrança está sendo gerada no Asaas. Atualize em alguns segundos.</p>
      ) : c.pix ? (
        <div className="space-y-3">
          {qr && (
            <div className="flex justify-center">
              <img
                src={`data:image/png;base64,${qr}`}
                alt="QR Code do Pix desta cobrança"
                width={192}
                height={192}
                className="w-48 h-48 rounded-xl border border-bokka-border bg-white p-2"
              />
            </div>
          )}
          <CopiarCodigo rotulo="Pix copia e cola" valor={c.pix.copiaECola} textoBotao="Copiar código Pix" />
          {c.pix.expiraEm && <p className="text-xs text-bokka-ink-3">O código vale até {formatDateTime(c.pix.expiraEm)}.</p>}
        </div>
      ) : c.boleto ? (
        <div className="space-y-3">
          <CopiarCodigo
            rotulo="Linha digitável"
            valor={c.boleto.linhaDigitavel}
            exibido={formatarLinhaDigitavel(c.boleto.linhaDigitavel)}
            textoBotao="Copiar linha digitável"
          />
          {pdf && (
            <LinkExterno href={pdf} icone={<Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />}>
              Baixar boleto em PDF
            </LinkExterno>
          )}
        </div>
      ) : semCodigo ? (
        <p className="text-sm text-bokka-ink-2 text-pretty">
          O código de pagamento ainda não está disponível no Asaas. Use o link da fatura abaixo, que tem o Pix e o boleto, ou atualize em
          instantes.
        </p>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        {fatura && !paga && (
          <LinkExterno href={fatura} icone={<ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />}>
            Abrir fatura
          </LinkExterno>
        )}
        <Button
          variant="ghost"
          fullWidth
          icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
          loading={atualizando}
          onClick={onAtualizar}
        >
          Atualizar situação
        </Button>
      </div>
    </div>
  );
};

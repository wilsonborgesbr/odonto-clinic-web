import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, Loader2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Segmentado } from '../../components/Segmentado';
import { ApiError } from '../../lib/api';
import { ROTA_ASSINATURA } from '../../lib/assinatura';
import { formatCurrency, formatDate } from '../../lib/utils';
import { assinaturaKeys, useDadosPagamento } from '../../services/assinaturaService';
import type { CheckoutAssinaturaDTO } from '../../types';
import { PagamentoBoleto } from './PagamentoBoleto';
import { PagamentoPix } from './PagamentoPix';

type Forma = 'pix' | 'boleto' | 'cartao';

const cartao = 'rounded-2xl border border-bokka-border bg-bokka-surface p-5 sm:p-6 shadow-sm';
const linkSecundario =
  'inline-flex items-center justify-center h-10 px-4 rounded-md border border-bokka-border bg-bokka-surface text-sm font-semibold text-bokka-ink hover:bg-bokka-surface-2 transition-colors';

/** Saída para a página do Asaas: cartão, ou qualquer forma quando o Pix e o boleto não puderam vir para a tela. */
const NoAsaas = ({ url, texto, rotulo }: { url: string; texto: string; rotulo: string }) => (
  <div className="space-y-4">
    <p className="text-sm text-bokka-ink-2 text-pretty">{texto}</p>
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex w-full items-center justify-center gap-2 h-10 px-4 rounded-md bg-bokka-primary text-white text-sm shadow-sm hover:bg-bokka-primary-hover transition-colors"
    >
      <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      <span className="font-semibold">{rotulo}</span>
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  </div>
);

const TEXTO_CARTAO =
  'O pagamento por cartão é processado no ambiente seguro do Asaas, em nova aba. Os dados do cartão não são recebidos pelo sistema.';
const TEXTO_FALLBACK =
  'Não foi possível carregar Pix e boleto nesta tela. Utilize a página do Asaas em nova aba para pagar por Pix, boleto ou cartão. Os dados do cartão não são recebidos pelo sistema.';

interface PagamentoFaturaProps {
  fatura: CheckoutAssinaturaDTO;
  nomePlano: string;
  /** O resumo da clínica já mostra o plano pago (o webhook do Asaas confirmou). */
  confirmado: boolean;
  /** A fatura não está mais em aberto (409): a página para de reler o resumo à espera da confirmação. */
  onEncerrada: () => void;
}

/**
 * Depois de gerar a fatura: Pix e boleto na própria tela; cartão (ou falha ao buscar o Pix e o boleto) pela página do
 * Asaas. Nada é liberado aqui: o acesso muda quando o backend recebe a confirmação, e a página relê o resumo.
 */
export const PagamentoFatura = ({ fatura, nomePlano, confirmado, onEncerrada }: PagamentoFaturaProps) => {
  const qc = useQueryClient();
  const dadosQ = useDadosPagamento(fatura.paymentId);
  const [escolhida, setEscolhida] = useState<Forma | null>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  // O formulário some: o foco vai para o título novo, e não se perde no topo da página
  useEffect(() => tituloRef.current?.focus(), [confirmado]);

  const naoEmAberto = dadosQ.error instanceof ApiError && dadosQ.error.status === 409;
  useEffect(() => {
    // Já paga, estornada ou removida: o resumo e a lista de faturas estão velhos. Só esses dois: invalidar a própria
    // consulta do pagamento a recolocaria em "carregando" e repetiria o 409 sem parar
    if (!naoEmAberto) return;
    onEncerrada();
    void qc.invalidateQueries({ queryKey: assinaturaKeys.resumo() });
    void qc.invalidateQueries({ queryKey: [...assinaturaKeys.all, 'faturas'] });
  }, [naoEmAberto, onEncerrada, qc]);

  const d = dadosQ.data;
  const formas: Forma[] = [...(d?.pix ? ['pix' as const] : []), ...(d?.boleto ? ['boleto' as const] : []), 'cartao'];
  const forma = escolhida && formas.includes(escolhida) ? escolhida : formas[0];
  const naTela = !!(d?.pix || d?.boleto);

  const corpo = (): ReactNode => {
    if (dadosQ.isPending) {
      return (
        <div className="space-y-4">
          <div role="status" className="flex items-center gap-3 rounded-xl bg-bokka-surface-2 px-4 py-4 text-sm text-bokka-ink-2">
            <Loader2 className="w-5 h-5 shrink-0 animate-spin motion-reduce:animate-none text-bokka-primary" strokeWidth={2} aria-hidden="true" />
            <span>
              <span className="block font-semibold text-bokka-ink">Gerando dados de Pix e boleto...</span>
              Isso pode levar alguns segundos.
            </span>
          </div>
          <p className="text-sm text-bokka-ink-3 text-pretty">
            Prefere cartão?{' '}
            <a href={fatura.invoiceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-bokka-link hover:text-bokka-link-hover underline underline-offset-2">
              Pagar no ambiente seguro do Asaas
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          </p>
        </div>
      );
    }
    if (naoEmAberto) {
      return (
        <p role="alert" className="text-sm text-bokka-ink-2 text-pretty">
          Esta fatura não está mais em aberto. Veja a situação atual na página de assinatura.
        </p>
      );
    }
    if (!naTela) {
      return (
        <div className="space-y-3">
          <NoAsaas url={fatura.invoiceUrl} texto={dadosQ.isError ? TEXTO_FALLBACK : TEXTO_CARTAO} rotulo="Abrir página de pagamento" />
          {dadosQ.isError && (
            <Button variant="ghost" fullWidth loading={dadosQ.isFetching} onClick={() => void dadosQ.refetch()}>
              Recarregar opções de Pix e boleto
            </Button>
          )}
        </div>
      );
    }
    return (
      // gap, e não space-y: o m-0 do fieldset do Segmentado anularia a margem de baixo
      <div className="flex flex-col gap-5">
        <Segmentado
          nome="forma-pagamento"
          legenda="Forma de pagamento"
          valor={forma}
          onValor={setEscolhida}
          opcoes={formas.map((f) => ({ valor: f, rotulo: f === 'pix' ? 'Pix' : f === 'boleto' ? 'Boleto' : 'Cartão' }))}
        />
        {forma === 'pix' && d?.pix && <PagamentoPix pix={d.pix} />}
        {forma === 'boleto' && d?.boleto && <PagamentoBoleto boleto={d.boleto} />}
        {forma === 'cartao' && <NoAsaas url={fatura.invoiceUrl} texto={TEXTO_CARTAO} rotulo="Pagar com cartão" />}
        {/* Boleto compensa em dias úteis: esperar com a tela aberta não faz sentido ali */}
        {forma !== 'boleto' && (
          <p aria-live="polite" className="flex items-center gap-2 border-t border-bokka-border pt-4 text-sm text-bokka-ink-3">
            <Loader2 className="w-4 h-4 shrink-0 animate-spin motion-reduce:animate-none" strokeWidth={2} aria-hidden="true" />
            Aguardando confirmação do pagamento. A página será atualizada automaticamente.
          </p>
        )}
      </div>
    );
  };

  if (confirmado) {
    return (
      <section aria-labelledby="fatura-titulo" className={cartao}>
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 shrink-0 text-bokka-success-ink" strokeWidth={1.75} aria-hidden="true" />
          <div className="min-w-0 space-y-1">
            <h2 id="fatura-titulo" ref={tituloRef} tabIndex={-1} style={{ outline: 'none' }} className="font-semibold text-bokka-ink">
              Pagamento confirmado
            </h2>
            <p className="text-sm text-bokka-ink-2 text-pretty">Plano {nomePlano} ativo. Todos os recursos do plano já estão liberados.</p>
          </div>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Link to={ROTA_ASSINATURA} className={linkSecundario}>
            Ver assinatura
          </Link>
          <Link to="/" className="inline-flex items-center justify-center h-10 px-4 rounded-md bg-bokka-primary text-white text-sm font-semibold shadow-sm hover:bg-bokka-primary-hover transition-colors">
            Ir para o início
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="fatura-titulo" className={cartao}>
      <div className="flex items-start gap-3">
        <CheckCircle2 className="w-6 h-6 shrink-0 text-bokka-success-ink" strokeWidth={1.75} aria-hidden="true" />
        <div className="min-w-0">
          <h2 id="fatura-titulo" ref={tituloRef} tabIndex={-1} style={{ outline: 'none' }} className="font-semibold text-bokka-ink">
            Fatura gerada
          </h2>
          <p className="mt-0.5 text-sm text-bokka-ink-2 tabular-nums">
            {formatCurrency(fatura.valor)} · vence em {formatDate(fatura.vencimento)}
          </p>
        </div>
      </div>
      <div className="mt-5">{corpo()}</div>
      <div className="mt-5 flex sm:justify-end">
        <Link to={ROTA_ASSINATURA} className={`${linkSecundario} w-full sm:w-auto`}>
          Voltar para a assinatura
        </Link>
      </div>
    </section>
  );
};

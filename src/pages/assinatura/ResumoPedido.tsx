import { Check, Minus, ShieldCheck } from 'lucide-react';
import { Segmentado } from '../../components/Segmentado';
import { CICLO_ROTULO, dias, recursosDoPlano } from '../../lib/assinatura';
import { cn, formatCurrency } from '../../lib/utils';
import type { AssinaturaResumoDTO, CicloAssinatura, PlanoAssinatura, PlanoAssinaturaDTO } from '../../types';

interface ResumoPedidoProps {
  planos: PlanoAssinaturaDTO[];
  plano: PlanoAssinaturaDTO;
  ciclo: CicloAssinatura;
  assinatura: AssinaturaResumoDTO;
  /** Depois de gerar a fatura o pedido fica fechado: some a troca de plano e ciclo. */
  travado: boolean;
  onEscolhe: (plano: PlanoAssinatura, ciclo: CicloAssinatura) => void;
}

/** Lado do pedido: troca de plano e ciclo, valor do catálogo do backend, o que o plano inclui e quem processa o pagamento. */
export const ResumoPedido = ({ planos, plano, ciclo, assinatura, travado, onEscolhe }: ResumoPedidoProps) => {
  const anual = ciclo === 'ANUAL';
  const diasTeste = assinatura.status === 'TRIAL' ? (assinatura.diasRestantesTrial ?? 0) : 0;

  return (
    <section
      aria-labelledby="resumo-titulo"
      className="rounded-2xl border border-bokka-border bg-bokka-surface p-5 sm:p-6 shadow-sm lg:sticky lg:top-6"
    >
      <h2 id="resumo-titulo" className="text-base font-semibold text-bokka-ink">
        Resumo do pedido
      </h2>

      {!travado && (
        <div className="mt-4 grid gap-4">
          <Segmentado
            nome="plano"
            legenda="Plano"
            valor={plano.plano}
            onValor={(p) => onEscolhe(p, ciclo)}
            opcoes={planos.map((p) => ({ valor: p.plano, rotulo: p.nome }))}
          />
          <Segmentado
            nome="ciclo"
            legenda="Cobrança"
            valor={ciclo}
            onValor={(c) => onEscolhe(plano.plano, c)}
            opcoes={[
              { valor: 'MENSAL', rotulo: 'Mensal' },
              { valor: 'ANUAL', rotulo: 'Anual' },
            ]}
          />
        </div>
      )}

      <div className={cn('border-bokka-border', travado ? 'mt-4' : 'mt-5 border-t pt-5')}>
        <p className="text-sm font-semibold text-bokka-ink">
          Plano {plano.nome} · {CICLO_ROTULO[ciclo]}
        </p>
        <p className="mt-1 flex items-baseline gap-1 tabular-nums">
          <span className="text-3xl font-bold tracking-tight text-bokka-ink">
            {formatCurrency(anual ? plano.equivalenteMensalAnual : plano.valorMensal)}
          </span>
          <span className="text-sm text-bokka-ink-3">/mês</span>
        </p>
        {anual && plano.economiaAnual > 0 && (
          <p className="mt-0.5 text-sm font-semibold text-bokka-success-ink tabular-nums">
            Economia de {formatCurrency(plano.economiaAnual)} no ano
          </p>
        )}
        <dl className="mt-4 flex items-baseline justify-between gap-3 rounded-xl bg-bokka-surface-2 px-4 py-3 text-sm">
          <dt className="text-bokka-ink-2">Valor da cobrança</dt>
          <dd className="text-right font-semibold text-bokka-ink tabular-nums">
            {formatCurrency(anual ? plano.valorAnual : plano.valorMensal)}{' '}
            <span className="font-normal text-bokka-ink-3">{anual ? 'por ano, à vista' : 'por mês'}</span>
          </dd>
        </dl>
      </div>

      <ul className="mt-5 space-y-2 text-sm">
        {recursosDoPlano(plano).map((r) => (
          <li key={r.texto} className={cn('flex items-start gap-2', r.incluso ? 'text-bokka-ink-2' : 'text-bokka-ink-3')}>
            {r.incluso ? (
              <Check className="w-4 h-4 mt-0.5 shrink-0 text-bokka-success-ink" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Minus className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            )}
            <span>
              {r.texto}
              {!r.incluso && <span className="sr-only"> (não incluso)</span>}
              {r.incluso && r.nota && <span className="mt-0.5 block text-xs text-bokka-ink-3 text-pretty">{r.nota}</span>}
            </span>
          </li>
        ))}
      </ul>

      {diasTeste > 0 && (
        <p className="mt-5 text-sm text-bokka-ink-2 text-pretty">
          Seu teste grátis ainda tem {dias(diasTeste)}. Se o pagamento for confirmado antes de o teste acabar, esses dias
          são somados ao período pago.
        </p>
      )}

      <p className="mt-5 flex items-start gap-2 border-t border-bokka-border pt-4 text-sm text-bokka-ink-2">
        <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-bokka-ink-3" strokeWidth={1.75} aria-hidden="true" />
        <span>Pagamento processado pelo Asaas · Pix, boleto ou cartão · Cancele quando quiser</span>
      </p>
    </section>
  );
};

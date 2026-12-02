import { useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { cn, formatCurrency } from '../../lib/utils';
import { usePlanosAssinatura } from '../../services/assinaturaService';
import { AssinarModal } from './AssinarModal';
import type { AssinaturaResumoDTO, CicloAssinatura, PlanoAssinaturaDTO } from '../../types';

const limite = (n: number | null, singular: string, plural: string, ilimitado: string) => {
  if (n === null) return ilimitado;
  return n === 1 ? `1 ${singular}` : `Até ${n} ${plural}`;
};

const recursos = (p: PlanoAssinaturaDTO): { texto: string; incluso: boolean }[] => [
  { texto: limite(p.limiteDentistas, 'dentista ativo', 'dentistas ativos', 'Dentistas ilimitados'), incluso: true },
  { texto: limite(p.limiteUsuarios, 'usuário', 'usuários', 'Usuários ilimitados'), incluso: true },
  { texto: 'Controle de estoque', incluso: p.estoque },
  { texto: 'Integração com o Google Agenda', incluso: p.googleAgenda },
];

/** Plano e ciclo que a clínica já paga: não se contrata de novo (para pagar em atraso, usa-se a fatura). */
const ehPlanoAtual = (a: AssinaturaResumoDTO, p: PlanoAssinaturaDTO, ciclo: CicloAssinatura) =>
  (a.status === 'ATIVA' || a.status === 'INADIMPLENTE') && a.plano === p.plano && a.ciclo === ciclo;

export const PlanosAssinatura = ({ assinatura }: { assinatura: AssinaturaResumoDTO }) => {
  const planosQ = usePlanosAssinatura();
  const [ciclo, setCiclo] = useState<CicloAssinatura>(assinatura.ciclo ?? 'MENSAL');
  const [escolhido, setEscolhido] = useState<PlanoAssinaturaDTO | null>(null);
  const temPlanoPago = assinatura.status === 'ATIVA' || assinatura.status === 'INADIMPLENTE';
  const anual = ciclo === 'ANUAL';

  return (
    <section aria-labelledby="planos-titulo" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="planos-titulo" className="text-lg font-semibold text-bokka-ink">
            Planos
          </h2>
          <p className="text-sm text-bokka-ink-3 mt-0.5">
            {assinatura.podeGerenciar
              ? 'Pagamento por Pix, boleto ou cartão. Cancele quando quiser.'
              : 'Somente o proprietário ou sócio pode contratar ou mudar o plano.'}
          </p>
        </div>
        <div role="group" aria-label="Ciclo de cobrança" className="inline-flex rounded-lg border border-bokka-border bg-bokka-surface-2 p-1">
          {(['MENSAL', 'ANUAL'] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={ciclo === c}
              onClick={() => setCiclo(c)}
              className={cn(
                'group h-9 px-4 rounded-md text-sm transition-colors',
                ciclo === c ? 'bg-bokka-surface shadow-sm' : 'hover:bg-bokka-surface-3',
              )}
            >
              {/* Cor e peso no <span>: o reset global de <button> (font e color: inherit) vence as classes do botão */}
              <span
                className={cn(
                  'font-semibold',
                  ciclo === c ? 'text-bokka-ink' : 'text-bokka-ink-3 group-hover:text-bokka-ink',
                )}
              >
                {c === 'MENSAL' ? 'Mensal' : 'Anual'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {planosQ.isLoading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-72 w-full" rounded="xl" />
          ))}
        </div>
      ) : planosQ.isError || !planosQ.data ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-bokka-danger/20 bg-bokka-danger-soft px-4 py-3 text-sm text-bokka-danger-ink"
        >
          Não foi possível carregar os planos.
          <Button size="sm" variant="secondary" loading={planosQ.isFetching} onClick={() => void planosQ.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {planosQ.data.map((p) => {
            const atual = ehPlanoAtual(assinatura, p, ciclo);
            return (
              <article
                key={p.plano}
                className={cn(
                  'flex flex-col rounded-2xl border bg-bokka-surface p-5 shadow-sm',
                  atual ? 'border-bokka-primary ring-1 ring-bokka-primary' : 'border-bokka-border',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-bokka-ink">{p.nome}</h3>
                  {atual && <Badge tone="primary">Plano atual</Badge>}
                </div>
                <p className="mt-3 flex items-baseline gap-1 tabular-nums">
                  <span className="text-3xl font-bold text-bokka-ink tracking-tight">
                    {formatCurrency(anual ? p.equivalenteMensalAnual : p.valorMensal)}
                  </span>
                  <span className="text-sm text-bokka-ink-3">/mês</span>
                </p>
                <p className="mt-1 min-h-10 text-xs text-bokka-ink-3 tabular-nums">
                  {anual ? (
                    <>
                      {formatCurrency(p.valorAnual)} por ano, à vista.
                      {p.economiaAnual > 0 && (
                        <span className="block font-semibold text-bokka-success-ink">
                          Economia de {formatCurrency(p.economiaAnual)} no ano
                        </span>
                      )}
                    </>
                  ) : (
                    'Cobrança mensal.'
                  )}
                </p>
                <ul className="mt-4 space-y-2 text-sm flex-1">
                  {recursos(p).map((r) => (
                    <li key={r.texto} className={cn('flex items-start gap-2', r.incluso ? 'text-bokka-ink-2' : 'text-bokka-ink-3')}>
                      {r.incluso ? (
                        <Check className="w-4 h-4 mt-0.5 shrink-0 text-bokka-success-ink" strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <Minus className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                      )}
                      <span>
                        {r.texto}
                        {!r.incluso && <span className="sr-only"> (não incluso)</span>}
                      </span>
                    </li>
                  ))}
                </ul>
                {assinatura.podeGerenciar && (
                  <Button
                    className="mt-5"
                    fullWidth
                    variant={atual ? 'secondary' : 'primary'}
                    disabled={atual}
                    onClick={() => setEscolhido(p)}
                  >
                    {atual ? 'Plano atual' : temPlanoPago ? `Mudar para o ${p.nome}` : `Assinar o ${p.nome}`}
                  </Button>
                )}
              </article>
            );
          })}
        </div>
      )}

      <AssinarModal plano={escolhido} ciclo={ciclo} onClose={() => setEscolhido(null)} />
    </section>
  );
};

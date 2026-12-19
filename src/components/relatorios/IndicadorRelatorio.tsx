import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Skeleton } from '../ui/Skeleton';

interface IndicadorRelatorioProps {
  rotulo: string;
  valor: string;
  carregando?: boolean;
  /** Número negativo (prejuízo): o valor fica na cor de alerta. */
  negativo?: boolean;
  /** Selo de variação. */
  variacao?: ReactNode;
  /** Linha de apoio (período anterior, explicação curta). */
  apoio?: ReactNode;
}

/** Número de destaque da faixa de indicadores de um relatório. O tamanho acompanha a largura do próprio cartão. */
export const IndicadorRelatorio = ({ rotulo, valor, carregando, negativo, variacao, apoio }: IndicadorRelatorioProps) => (
  <div className="@container min-w-0 rounded-2xl border border-bokka-border bg-bokka-surface p-4 shadow-sm">
    <p className="text-xs font-semibold text-bokka-ink-3">{rotulo}</p>
    {carregando ? (
      <Skeleton className="mt-2 h-7 w-28" />
    ) : (
      <p
        className={cn(
          'mt-1 break-words text-[clamp(1.125rem,9cqw,1.5rem)] font-bold leading-tight tracking-tight tabular-nums',
          negativo ? 'text-bokka-danger-ink' : 'text-bokka-ink',
        )}
      >
        {valor}
      </p>
    )}
    {!carregando && variacao && <div className="mt-2 flex flex-wrap items-center gap-1.5">{variacao}</div>}
    {!carregando && apoio && <p className="mt-1.5 text-xs text-bokka-ink-3">{apoio}</p>}
  </div>
);

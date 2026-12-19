import type { ReactNode } from 'react';
import { Info } from 'lucide-react';
import { cn } from '../../lib/utils';

/** Explicação que precisa ficar à vista (regime de caixa, saldo que não é o do banco, data de corte). */
export const NotaRelatorio = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div
    role="note"
    className={cn(
      'flex items-start gap-2.5 rounded-xl border border-bokka-border bg-bokka-surface-2 px-3.5 py-3 text-sm text-bokka-ink-2',
      className,
    )}
  >
    <Info className="mt-0.5 h-4 w-4 shrink-0 text-bokka-info-ink" strokeWidth={2} aria-hidden="true" />
    <div className="min-w-0 text-pretty">{children}</div>
  </div>
);

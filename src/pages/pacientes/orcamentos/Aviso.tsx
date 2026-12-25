import type { ReactNode } from 'react';
import { cn } from '../../../lib/utils';

const TOM = {
  alerta: 'border-bokka-warning/30 bg-bokka-warning-soft text-bokka-warning-ink',
  perigo: 'border-bokka-danger/20 bg-bokka-danger-soft text-bokka-danger-ink',
  info: 'border-bokka-primary/15 bg-bokka-primary-soft/50 text-bokka-primary-text',
};

export const Aviso = ({ tom, children, alerta }: { tom: keyof typeof TOM; children: ReactNode; alerta?: boolean }) => (
  <div role={alerta ? 'alert' : undefined} className={cn('rounded-xl border px-4 py-3 text-sm', TOM[tom])}>
    {children}
  </div>
);

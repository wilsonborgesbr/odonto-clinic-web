import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

interface RecolhivelProps {
  titulo: string;
  /** Aberto na primeira renderização; depois a pessoa decide. */
  abertoInicial?: boolean;
  children: ReactNode;
}

/** Bloco de instruções recolhível dos cards de integração ("Como funciona", "Como conseguir minha chave?"). */
export const Recolhivel = ({ titulo, abertoInicial = false, children }: RecolhivelProps) => {
  const painelId = useId();
  const [aberto, setAberto] = useState(abertoInicial);

  return (
    <div className="rounded-xl border border-bokka-border bg-bokka-surface-2">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        aria-controls={painelId}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left cursor-pointer"
      >
        <span className="font-semibold text-bokka-ink">{titulo}</span>
        <ChevronDown
          className={cn('w-4 h-4 shrink-0 text-bokka-ink-3 transition-transform', aberto && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      {aberto && (
        <div id={painelId} className="px-4 pb-4">
          {children}
        </div>
      )}
    </div>
  );
};

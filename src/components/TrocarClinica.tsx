import { ArrowLeftRight, Building2 } from 'lucide-react';

/** Botão do topo: nome da clínica atual e o atalho de troca. Some com 1 clínica. */
export const BotaoTrocarClinica = ({ abrir, nomeClinica }: { abrir: () => void; nomeClinica?: string }) => (
  <button
    type="button"
    onClick={abrir}
    title="Trocar clínica"
    aria-label={nomeClinica ? `Trocar clínica. Clínica atual: ${nomeClinica}` : 'Trocar clínica'}
    className="flex min-w-0 items-center gap-2 rounded-full border border-bokka-border bg-bokka-surface px-2.5 py-1.5 text-bokka-ink-2 transition-colors hover:border-bokka-primary hover:text-bokka-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bokka-primary-ring sm:px-3"
  >
    <Building2 className="h-4 w-4 shrink-0 text-bokka-primary-text" strokeWidth={1.75} aria-hidden="true" />
    {nomeClinica && <span className="hidden max-w-[200px] truncate text-xs font-semibold text-bokka-ink md:inline">{nomeClinica}</span>}
    <span className="hidden whitespace-nowrap text-xs font-semibold text-bokka-primary-text sm:inline">Trocar clínica</span>
    <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 sm:hidden" strokeWidth={1.75} aria-hidden="true" />
  </button>
);

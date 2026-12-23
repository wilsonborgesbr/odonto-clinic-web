import { Check, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { ClinicaOpcaoDTO } from '../../types';
import { QuadroClinica } from './QuadroClinica';

export interface OpcaoClinica extends ClinicaOpcaoDTO {
  /** Local da sessão atual (troca pelo topo): aparece marcado e não é clicável. */
  atual?: boolean;
}

interface OpcaoLocalProps {
  clinica: OpcaoClinica;
  ticket?: string;
  /** Entrada neste local em andamento. */
  entrando: boolean;
  /** Alguma entrada em andamento: trava e esmaece os demais. */
  ocupado: boolean;
  /** Último local acessado neste navegador. */
  ultima: boolean;
  onEscolher: (clinicaId: string) => void;
}

/** Um local da tela de escolha: linha no celular, quadro com o nome embaixo a partir de sm. */
export const OpcaoLocal = ({ clinica, ticket, entrando, ocupado, ultima, onEscolher }: OpcaoLocalProps) => (
  <li className="w-full sm:w-(--tile) sm:flex-none">
    <button
      type="button"
      disabled={ocupado || clinica.atual}
      onClick={() => onEscolher(clinica.id)}
      aria-current={clinica.atual ? 'true' : undefined}
      className={cn(
        'escolha-local group flex min-h-[72px] w-full items-stretch overflow-hidden rounded-2xl border bg-bokka-surface text-left shadow-sm transition',
        // Desabilitado (Atual ou outra entrada em andamento): nem o quadro reage ao mouse (group-hover)
        'disabled:pointer-events-none',
        'sm:min-h-0 sm:flex-col sm:items-center sm:gap-3 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent sm:text-center sm:shadow-none',
        clinica.atual
          ? 'border-bokka-primary ring-1 ring-bokka-primary sm:ring-0'
          : 'border-bokka-border hover:border-bokka-primary-ring hover:shadow-md sm:hover:shadow-none',
        ocupado && !entrando && !clinica.atual && 'opacity-45',
      )}
    >
      <QuadroClinica clinica={clinica} ticket={ticket} entrando={entrando} />
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-3 pl-3 pr-1 sm:w-full sm:flex-none sm:items-center sm:p-0">
        <span className="line-clamp-2 text-sm font-semibold leading-snug text-bokka-ink transition-colors sm:text-bokka-ink-2 sm:group-hover:text-bokka-ink sm:group-focus-visible:text-bokka-ink">
          {clinica.nome}
        </span>
        {clinica.atual ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-bokka-primary-text">
            <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
            Atual
          </span>
        ) : entrando ? (
          <span className="text-xs font-semibold text-bokka-primary-text">Entrando…</span>
        ) : ultima ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-bokka-primary-text">
            <span className="size-1.5 rounded-full bg-bokka-primary" aria-hidden="true" />
            Último acesso
          </span>
        ) : null}
      </span>
      {!clinica.atual && (
        <span className="grid w-10 shrink-0 place-items-center text-bokka-ink-3 sm:hidden" aria-hidden="true">
          <ChevronRight className="size-5" strokeWidth={2} />
        </span>
      )}
    </button>
  </li>
);

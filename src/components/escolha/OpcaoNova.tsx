import { Plus } from 'lucide-react';
import { cn } from '../../lib/utils';

const ROTULO_CADASTRAR_LOCAL = 'Cadastrar outra clínica ou consultório';

/**
 * Último item da vitrine aberta pelo topo (nunca no login), só para o proprietário ou sócio: leva ao cadastro de outro local
 * na mesma conta. Tracejado e discreto: linha no celular, quadro com o + no centro a partir de sm. A borda usa o token
 * de borda de campo (contraste de 3:1 com o fundo nos dois temas).
 */
export const OpcaoNova = ({ ocupado, onCadastrar }: { ocupado: boolean; onCadastrar: () => void }) => (
  <li className="w-full sm:w-(--tile) sm:flex-none">
    <button
      type="button"
      disabled={ocupado}
      onClick={onCadastrar}
      className={cn(
        'escolha-novo group flex min-h-[72px] w-full items-stretch overflow-hidden rounded-2xl border-[1.5px] border-dashed border-bokka-field-edge bg-transparent text-left transition',
        'hover:border-bokka-primary hover:bg-bokka-primary-soft/55 disabled:pointer-events-none disabled:opacity-45',
        'sm:min-h-0 sm:flex-col sm:items-center sm:gap-3 sm:overflow-visible sm:rounded-none sm:border-0 sm:text-center sm:hover:bg-transparent',
      )}
    >
      <span
        className={cn(
          'grid w-[72px] shrink-0 place-items-center transition duration-200',
          'sm:aspect-square sm:w-full sm:rounded-2xl sm:border-[1.5px] sm:border-dashed sm:border-bokka-field-edge',
          'sm:group-hover:border-bokka-primary sm:group-hover:bg-bokka-primary-soft/60',
          'sm:group-focus-visible:border-bokka-primary sm:group-focus-visible:bg-bokka-primary-soft/60',
          'sm:group-focus-visible:outline-3 sm:group-focus-visible:outline-offset-2 sm:group-focus-visible:outline-bokka-focus',
        )}
      >
        <span
          className={cn(
            'grid size-10 place-items-center rounded-full bg-bokka-primary-soft text-bokka-primary-text transition duration-200',
            'group-hover:bg-bokka-primary group-hover:text-white',
            'sm:size-[calc(var(--tile)_*_0.3)]',
            'sm:motion-safe:group-hover:scale-[1.08] sm:motion-safe:group-focus-visible:scale-[1.08]',
          )}
        >
          <Plus className="size-5 sm:size-[40%]" strokeWidth={2} aria-hidden="true" />
        </span>
      </span>
      <span className="flex min-w-0 flex-1 items-center py-3 pl-3 pr-4 sm:w-full sm:flex-none sm:justify-center sm:p-0">
        <span className="line-clamp-2 text-sm font-semibold leading-snug text-bokka-ink-2 transition-colors group-hover:text-bokka-ink sm:group-focus-visible:text-bokka-ink">
          {ROTULO_CADASTRAR_LOCAL}
        </span>
      </span>
    </button>
  </li>
);

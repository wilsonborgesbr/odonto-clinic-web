import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface ItemAba<T extends string> {
  id: T;
  rotulo: string;
  icone?: ReactNode;
}

interface AbasProps<T extends string> {
  itens: ItemAba<T>[];
  valor: T;
  onValor: (id: T) => void;
  rotulo: string;
  /** Prefixo dos ids de aba e painel (`${prefixo}-aba-${id}` e `${prefixo}-painel-${id}`). */
  prefixo: string;
  /** Lista vertical a partir de `lg` (menu lateral); abaixo disso, abas roláveis. */
  lateral?: boolean;
}

/** Abas acessíveis (setas, Home e End) com painéis `role="tabpanel"` ligados pelo `prefixo`. */
export const Abas = <T extends string>({ itens, valor, onValor, rotulo, prefixo, lateral = false }: AbasProps<T>) => {
  const mover = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = itens.findIndex((x) => x.id === valor);
    const alvo =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i + 1) % itens.length
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (i - 1 + itens.length) % itens.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? itens.length - 1
      : -1;
    if (alvo < 0) return;
    e.preventDefault();
    onValor(itens[alvo].id);
    document.getElementById(`${prefixo}-aba-${itens[alvo].id}`)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={rotulo}
      aria-orientation={lateral ? 'vertical' : 'horizontal'}
      onKeyDown={mover}
      className={cn(
        'flex gap-1 overflow-x-auto overflow-y-hidden border-b border-bokka-border',
        lateral && 'lg:flex-col lg:overflow-visible lg:border-b-0',
      )}
    >
      {itens.map((item) => {
        const ativo = item.id === valor;
        return (
          <button
            key={item.id}
            id={`${prefixo}-aba-${item.id}`}
            type="button"
            role="tab"
            aria-selected={ativo}
            aria-controls={`${prefixo}-painel-${item.id}`}
            tabIndex={ativo ? 0 : -1}
            onClick={() => onValor(item.id)}
            className={cn(
              '-mb-px flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-bokka-focus',
              ativo
                ? 'border-bokka-primary text-bokka-primary-text'
                : 'border-transparent text-bokka-ink-3 hover:text-bokka-ink',
              lateral &&
                'lg:mb-0 lg:rounded-lg lg:border-b-0 lg:px-3 lg:py-2',
              lateral && (ativo ? 'lg:bg-bokka-primary-soft' : 'lg:hover:bg-bokka-surface-2'),
            )}
          >
            {item.icone}
            {item.rotulo}
          </button>
        );
      })}
    </div>
  );
};

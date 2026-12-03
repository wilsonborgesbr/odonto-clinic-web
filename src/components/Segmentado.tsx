import type { ReactNode } from 'react';
import { cn } from '../lib/utils';

const opcaoBase =
  'relative flex items-center justify-center min-h-11 sm:min-h-10 px-2.5 rounded-[9px] text-sm font-semibold text-center cursor-pointer has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-bokka-primary has-[input:focus-visible]:outline-offset-2';
const opcaoMarcada =
  'bg-bokka-surface text-bokka-link-hover shadow-[0_1px_3px_rgb(11_18_32/0.14),inset_0_0_0_1px_var(--color-bokka-primary-ring)]';
const opcaoLivre = 'text-bokka-ink-2 hover:text-bokka-ink';
// O radio cobre a opção inteira, invisível: o clique e o teclado (setas) ficam com o controle nativo
const radio = 'absolute inset-0 w-full h-full m-0 opacity-0 cursor-[inherit]';

export interface OpcaoSegmentado<T extends string> {
  valor: T;
  rotulo: ReactNode;
}

interface SegmentadoProps<T extends string> {
  nome: string;
  legenda: string;
  /** Legenda só para leitor de tela (a escolha já se explica sozinha). */
  legendaOculta?: boolean;
  opcoes: OpcaoSegmentado<T>[];
  valor: T;
  onValor: (v: T) => void;
  className?: string;
}

/** Grupo de radios com cara de botões lado a lado (como começar, plano e ciclo, no cadastro e na página de pagamento). */
export const Segmentado = <T extends string>({
  nome,
  legenda,
  legendaOculta = false,
  opcoes,
  valor,
  onValor,
  className,
}: SegmentadoProps<T>) => (
  <fieldset className={cn('m-0 p-0 border-0 min-w-0', className)}>
    <legend className={legendaOculta ? 'sr-only' : 'mb-1.5 p-0 text-[15px] font-semibold text-bokka-ink'}>{legenda}</legend>
    <div
      className="grid gap-1 p-1 rounded-xl bg-bokka-surface-3"
      style={{ gridTemplateColumns: `repeat(${opcoes.length}, minmax(0, 1fr))` }}
    >
      {opcoes.map((o) => (
        <label key={o.valor} className={cn(opcaoBase, o.valor === valor ? opcaoMarcada : opcaoLivre)}>
          <input
            type="radio"
            name={nome}
            value={o.valor}
            checked={o.valor === valor}
            onChange={() => onValor(o.valor)}
            className={radio}
            style={{ outline: 'none' }}
          />
          {o.rotulo}
        </label>
      ))}
    </div>
  </fieldset>
);

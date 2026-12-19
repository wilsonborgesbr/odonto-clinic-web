import { cn } from '../../lib/utils';

export type TomBarra = 'primario' | 'sucesso' | 'alerta' | 'perigo' | 'neutro';

export interface ItemBarra {
  id: string;
  rotulo: string;
  /** Texto do número principal, já formatado (pode vir mascarado). */
  valor: string;
  /** Tamanho da barra, de 0 a 100. */
  fracao: number;
  /** Linha de apoio sob o rótulo (quantidade, participação). */
  apoio?: string;
  tom?: TomBarra;
}

const COR: Record<TomBarra, string> = {
  primario: 'bg-bokka-primary',
  sucesso: 'bg-bokka-success',
  alerta: 'bg-bokka-warning',
  perigo: 'bg-bokka-danger',
  neutro: 'bg-bokka-ink-3',
};

/**
 * Distribuição em barras horizontais (status, canais, categorias, faixas de validade). Os números ficam escritos ao
 * lado; a barra é só apoio visual e fica fora do leitor de tela.
 */
export const BarrasRelatorio = ({ itens, legenda }: { itens: ItemBarra[]; legenda: string }) => (
  <ul aria-label={legenda} className="space-y-3">
    {itens.map((i) => (
      <li key={i.id} className="min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 text-sm text-bokka-ink-2">{i.rotulo}</span>
          <span className="shrink-0 text-sm font-semibold tabular-nums text-bokka-ink">{i.valor}</span>
        </div>
        <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-bokka-surface-2" aria-hidden="true">
          <span
            className={cn('block h-full rounded-full', COR[i.tom ?? 'primario'])}
            style={{ width: `${Math.max(0, Math.min(100, i.fracao))}%` }}
          />
        </span>
        {i.apoio && <span className="mt-1 block text-xs text-bokka-ink-3">{i.apoio}</span>}
      </li>
    ))}
  </ul>
);

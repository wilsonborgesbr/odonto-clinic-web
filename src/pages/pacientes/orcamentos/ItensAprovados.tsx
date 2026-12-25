import { cn } from '../../../lib/utils';
import type { ItemOrcamento } from '../../../types';
import { dinheiro, localDoItem, nomeDoItem } from './comum';

interface Props {
  itens: ItemOrcamento[];
  marcados: string[];
  onAlternar: (id: string) => void;
  comDesconto: boolean;
  erro?: string;
}

/** Quais itens o paciente aprovou. */
export const ItensAprovados = ({ itens, marcados, onAlternar, comDesconto, erro }: Props) => (
  <fieldset>
    <legend className="mb-2 text-sm font-semibold text-bokka-ink">Itens aprovados pelo paciente</legend>
    <ul className="divide-y divide-bokka-border rounded-xl border border-bokka-border">
      {itens.map((i) => {
        const marcado = marcados.includes(i.id);
        return (
          <li key={i.id}>
            <label className="flex cursor-pointer items-start gap-3 px-4 py-2.5">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-bokka-primary" checked={marcado} onChange={() => onAlternar(i.id)} />
              <span className="min-w-0 flex-1">
                <span className={cn('block text-sm font-semibold', marcado ? 'text-bokka-ink' : 'text-bokka-ink-3 line-through')}>
                  {nomeDoItem(i)}
                </span>
                <span className="block text-xs text-bokka-ink-3">
                  {[localDoItem(i), i.convenioId ? (i.convenioNome ?? 'Convênio') : '', marcado ? '' : 'Não aprovado']
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <span className={cn('shrink-0 text-sm tabular-nums', marcado ? 'text-bokka-ink' : 'text-bokka-ink-3 line-through')}>
                {dinheiro(i.convenioId ? i.valorCentavos : i.liquidoCentavos)}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
    {comDesconto && <p className="mt-1.5 text-xs text-bokka-ink-3">Valores já com o desconto aplicado.</p>}
    {marcados.length === 0 && (
      <p role="alert" className="mt-1.5 text-xs font-medium text-bokka-danger-ink">
        Marque ao menos um item ou registre a recusa.
      </p>
    )}
    {erro && (
      <p role="alert" className="mt-1.5 text-xs font-medium text-bokka-danger-ink">
        {erro}
      </p>
    )}
  </fieldset>
);

import { ChevronDown } from 'lucide-react';
import { NOME_FORMA_PAGAMENTO } from '../../../lib/formaPagamento';
import { formatDate } from '../../../lib/utils';
import type { ItemOrcamento, VencimentoOrcamento } from '../../../types';
import { dinheiro, nomeDoItem } from './comum';

/** Vencimentos de um orçamento; cada um abre a divisão por procedimento (uma conta por procedimento). */
export const ContasDoOrcamento = ({ vencimentos, itens }: { vencimentos: VencimentoOrcamento[]; itens: ItemOrcamento[] }) => {
  const nome = (id: string) => {
    const i = itens.find((x) => x.id === id);
    return i ? `${nomeDoItem(i)}${i.dente ? ` · Dente ${i.dente}` : ''}` : 'Procedimento';
  };
  const comEntrada = vencimentos.some((v) => v.parcela === 0);
  return (
    <div className="overflow-hidden rounded-xl border border-bokka-border">
      <ul className="divide-y divide-bokka-border">
        {vencimentos.map((v) => (
          <li key={`${v.parcela}-${v.vencimento}`}>
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
                <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 -rotate-90 text-bokka-ink-3 transition-transform group-open:rotate-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-bokka-ink">
                    {v.parcela === 0 ? 'Entrada' : v.parcelas === 1 ? (comEntrada ? 'Parcela única' : 'Pagamento único') : `Parcela ${v.parcela} de ${v.parcelas}`}
                  </span>
                  <span className="block text-xs text-bokka-ink-3">
                    Vencimento {formatDate(v.vencimento)} · {NOME_FORMA_PAGAMENTO[v.formaPagamento]} · {v.divisao.length}{' '}
                    {v.divisao.length === 1 ? 'conta' : 'contas'}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-bokka-ink">{dinheiro(v.valorCentavos)}</span>
              </summary>
              <ul className="space-y-1 bg-bokka-surface-3 py-2 pr-4 pl-11">
                {v.divisao.map((parte) => (
                  <li key={parte.itemId} className="flex justify-between gap-3 text-xs text-bokka-ink-2">
                    <span className="min-w-0">{nome(parte.itemId)}</span>
                    <span className="shrink-0 tabular-nums">{dinheiro(parte.valorCentavos)}</span>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
      <p className="flex justify-between gap-3 border-t border-bokka-border bg-bokka-surface-3 px-4 py-2.5 text-sm font-semibold text-bokka-ink">
        <span>Total</span>
        <span className="tabular-nums">{dinheiro(vencimentos.reduce((s, v) => s + v.valorCentavos, 0))}</span>
      </p>
    </div>
  );
};

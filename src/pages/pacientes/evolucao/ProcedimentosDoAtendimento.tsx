import { localDoProcedimento, MAXIMO_PROCEDIMENTOS } from '../../../lib/evolucao';
import { nomeProcLabel } from '../../../lib/procedimentoLabels';
import type { ProcedimentoEvolucao } from '../../../types';

export const ProcedimentosDoAtendimento = ({
  procedimentos,
  marcados,
  onMarcados,
  erro,
}: {
  procedimentos: ProcedimentoEvolucao[];
  marcados: string[];
  onMarcados: (ids: string[]) => void;
  erro?: string;
}) => {
  const cheio = marcados.length >= MAXIMO_PROCEDIMENTOS;
  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="mb-1.5 text-sm font-medium text-bokka-ink-2">Procedimentos deste atendimento (opcional)</legend>
      <ul className="max-h-48 divide-y divide-bokka-border overflow-y-auto rounded-lg border border-bokka-border">
        {procedimentos.map((p) => {
          const marcado = marcados.includes(p.id);
          return (
            <li key={p.id}>
              <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-bokka-primary"
                  checked={marcado}
                  disabled={!marcado && cheio}
                  onChange={() => onMarcados(marcado ? marcados.filter((i) => i !== p.id) : [...marcados, p.id])}
                />
                <span className="min-w-0">
                  <span className="font-semibold text-bokka-ink">{nomeProcLabel[p.nome]}</span>{' '}
                  <span className="text-bokka-ink-3">{localDoProcedimento(p)}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {erro ? (
        <p className="mt-1.5 text-xs font-medium text-bokka-danger-ink">{erro}</p>
      ) : (
        <p className="mt-1.5 text-xs text-bokka-ink-3">
          {cheio
            ? `Limite de ${MAXIMO_PROCEDIMENTOS} procedimentos atingido.`
            : 'Marcar não muda a situação do procedimento nem o odontograma.'}
        </p>
      )}
    </fieldset>
  );
};

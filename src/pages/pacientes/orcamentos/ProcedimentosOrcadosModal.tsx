import { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { nomeProcLabel } from '../../../lib/procedimentoLabels';
import type { ProcedimentoDisponivelOrcamento } from '../../../types';
import { dinheiro, localDoItem } from './comum';

interface Props {
  open: boolean;
  onClose: () => void;
  disponiveis: ProcedimentoDisponivelOrcamento[];
  onIncluir: (escolhidos: ProcedimentoDisponivelOrcamento[]) => void;
}

export const ProcedimentosOrcadosModal = ({ open, onClose, disponiveis, onIncluir }: Props) => {
  const [marcados, setMarcados] = useState<string[]>([]);
  const escolhidos = disponiveis.filter((p) => marcados.includes(p.id));
  return (
    <Modal
      open={open}
      onClose={onClose}
      afterLeave={() => setMarcados([])}
      title="Trazer procedimentos orçados"
      subtitle="Procedimentos com situação Orçado e sem conta a receber."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!escolhidos.length}
            onClick={() => {
              onIncluir(escolhidos);
              onClose();
            }}
          >
            Incluir selecionados
          </Button>
        </>
      }
    >
      <ul className="divide-y divide-bokka-border">
        {disponiveis.map((p) => (
          <li key={p.id}>
            <label className="flex cursor-pointer items-start gap-3 py-2.5">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 shrink-0 accent-bokka-primary"
                checked={marcados.includes(p.id)}
                onChange={(e) =>
                  setMarcados((a) => (e.target.checked ? [...a, p.id] : a.filter((x) => x !== p.id)))
                }
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-bokka-ink">{nomeProcLabel[p.nomeProcedimento]}</span>
                <span className="block text-xs text-bokka-ink-3">{localDoItem(p)}</span>
              </span>
              <span className="text-sm font-semibold tabular-nums text-bokka-ink">{dinheiro(p.valorCentavos ?? 0)}</span>
            </label>
          </li>
        ))}
      </ul>
    </Modal>
  );
};

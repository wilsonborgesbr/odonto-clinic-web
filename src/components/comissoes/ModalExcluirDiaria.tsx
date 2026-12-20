import { useRef, useState } from 'react';
import { dataBr } from '../../lib/produtividade';
import { NOME_TIPO_DIARIA, textoDoErro } from '../../lib/relatorioComissoes';
import { moeda } from '../../lib/relatorios';
import { useExcluirDiaria } from '../../services/comissaoService';
import type { DiariaDentista } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { bokkaToast } from '../ui/Toast';
import { AlertaAcao } from './PartesComissao';

interface ModalExcluirDiariaProps {
  /** null fecha o modal. */
  diaria: DiariaDentista | null;
  mascarado: boolean;
  onClose: () => void;
}

/** Confirmação da exclusão de uma diária ainda aberta (seção 26). */
export const ModalExcluirDiaria = ({ diaria, mascarado, onClose }: ModalExcluirDiariaProps) => {
  const excluir = useExcluirDiaria();
  const [erro, setErro] = useState<string | null>(null);
  // Trava síncrona: o segundo clique antes do re-render não manda outro DELETE
  const enviando = useRef(false);

  const fechar = () => {
    if (excluir.isPending) return;
    setErro(null);
    onClose();
  };

  const confirmar = async () => {
    if (!diaria || enviando.current) return;
    enviando.current = true;
    setErro(null);
    try {
      await excluir.mutateAsync(diaria.id);
      bokkaToast.success(`Diária de ${diaria.dentistaNome} em ${dataBr(diaria.data)} excluída.`);
      onClose();
    } catch (e) {
      setErro(textoDoErro(e, 'Não foi possível excluir a diária.'));
    } finally {
      enviando.current = false;
    }
  };

  return (
    <Modal
      open={!!diaria}
      onClose={fechar}
      size="sm"
      title="Excluir diária"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={fechar} disabled={excluir.isPending}>
            Cancelar
          </Button>
          <Button type="button" variant="danger" onClick={() => void confirmar()} loading={excluir.isPending}>
            Excluir diária
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {erro && <AlertaAcao>{erro}</AlertaAcao>}
        {diaria && (
          <p className="text-sm text-bokka-ink-2">
            Confirma a exclusão da diária de <strong className="font-semibold text-bokka-ink">{diaria.dentistaNome}</strong> em{' '}
            {dataBr(diaria.data)} ({NOME_TIPO_DIARIA[diaria.tipo].toLowerCase()}, {moeda(diaria.valor, mascarado)})?
            Havendo atendimento realizado na data, ela retorna às sugestões da agenda.
          </p>
        )}
      </div>
    </Modal>
  );
};

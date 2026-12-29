import { useState } from 'react';
import { FileDown, TriangleAlert } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Field';
import { Modal } from '../../../components/ui/Modal';
import { useBaixarEvolucaoPdf } from './useBaixarEvolucaoPdf';

interface BaixarPdfModalProps {
  pacienteId: string;
  pacienteNome: string;
  onFechar: () => void;
}

export const BaixarPdfModal = ({ pacienteId, pacienteNome, onFechar }: BaixarPdfModalProps) => {
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const { baixar, gerando, erro, limparErro } = useBaixarEvolucaoPdf(pacienteId);
  const invertido = !!de && !!ate && ate < de;

  const enviar = async () => {
    if (await baixar({ de, ate })) onFechar();
  };

  return (
    <Modal
      open
      onClose={() => !gerando && onFechar()}
      size="md"
      title="Baixar PDF da evolução"
      subtitle={pacienteNome}
      footer={
        <>
          <Button variant="secondary" onClick={onFechar} disabled={gerando}>
            Cancelar
          </Button>
          <Button icon={<FileDown />} onClick={() => void enviar()} loading={gerando} disabled={invertido}>
            Baixar PDF
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {erro && (
          <p role="alert" className="flex items-start gap-2.5 rounded-lg bg-bokka-danger-soft px-3 py-2.5 text-sm text-bokka-danger-ink">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {erro}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            type="date"
            label="De"
            value={de}
            onChange={(e) => {
              setDe(e.target.value);
              limparErro();
            }}
          />
          <Input
            type="date"
            label="Até"
            value={ate}
            error={invertido ? 'A data final não pode ser anterior à data inicial.' : undefined}
            onChange={(e) => {
              setAte(e.target.value);
              limparErro();
            }}
          />
        </div>
        <p className="text-xs text-bokka-ink-3">
          Deixe em branco para incluir todos os registros. O PDF é gerado no seu navegador e não fica guardado.
        </p>
      </div>
    </Modal>
  );
};

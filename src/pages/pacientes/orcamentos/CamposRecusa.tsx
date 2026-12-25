import { Select, Textarea } from '../../../components/ui/Field';
import type { MotivoRecusaOrcamento } from '../../../types';
import { MOTIVO_RECUSA } from './comum';

const OPCOES = (Object.entries(MOTIVO_RECUSA) as [MotivoRecusaOrcamento, string][]).map(([value, label]) => ({ value, label }));

interface Props {
  motivo: MotivoRecusaOrcamento | '';
  anotacao: string;
  onMotivo: (v: MotivoRecusaOrcamento | '') => void;
  onAnotacao: (v: string) => void;
  erro: (campo: string) => string | undefined;
}

/** Motivo e anotação da recusa. Devolve só os campos: quem usa define a grade em volta. */
export const CamposRecusa = ({ motivo, anotacao, onMotivo, onAnotacao, erro }: Props) => (
  <>
    <Select
      label="Motivo"
      value={motivo}
      placeholder="Opcional"
      onChange={(e) => onMotivo(e.target.value as MotivoRecusaOrcamento | '')}
      options={OPCOES}
      hint="Uso interno, não sai no PDF."
      error={erro('motivo')}
    />
    <Textarea
      label="Anotação interna"
      value={anotacao}
      onChange={(e) => onAnotacao(e.target.value)}
      rows={3}
      maxLength={500}
      hint="Opcional."
      containerClassName="sm:col-span-2"
      error={erro('anotacao')}
    />
  </>
);

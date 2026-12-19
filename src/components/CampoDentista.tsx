import { Select } from './ui/Field';
import type { OpcoesDentista } from '../hooks/useOpcoesDentista';

interface CampoDentistaProps {
  valor: string | null | undefined;
  onChange: (dentistaId: string) => void;
  dentistas: OpcoesDentista;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

/** Dentista do procedimento ou da conta a receber. A opção vazia desvincula. */
export const CampoDentista = ({ valor, onChange, dentistas, hint, error, containerClassName }: CampoDentistaProps) => (
  <Select
    label="Dentista"
    value={valor ?? ''}
    onChange={(e) => onChange(e.target.value)}
    options={[
      { value: '', label: dentistas.carregando ? 'Carregando dentistas…' : 'Sem dentista vinculado' },
      ...dentistas.opcoes,
    ]}
    disabled={dentistas.carregando}
    hint={hint}
    error={error}
    containerClassName={containerClassName}
  />
);

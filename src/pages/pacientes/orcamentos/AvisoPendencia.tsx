import { RotateCw } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Aviso } from './Aviso';
import { numeroOrcamento } from './comum';

interface Props {
  numero: number;
  tipo: 'aprovacao' | 'correcao';
  concluindo: boolean;
  onConcluir: () => void;
}

/** Operação que parou no meio: explica e oferece concluir. */
export const AvisoPendencia = ({ numero, tipo, concluindo, onConcluir }: Props) => (
  <Aviso tom="alerta" alerta>
    <p className="font-semibold">
      {tipo === 'aprovacao' ? 'Aprovação' : 'Correção'} em andamento no orçamento nº {numeroOrcamento(numero)}
    </p>
    <p className="mt-1">
      {tipo === 'aprovacao'
        ? 'A aprovação foi interrompida antes do fim. Concluir aproveita o que já foi gerado, sem repetir procedimentos nem contas.'
        : 'A correção foi interrompida antes do fim. Concluir termina de remover o que a aprovação gerou.'}
    </p>
    <Button type="button" size="sm" className="mt-3" icon={<RotateCw />} loading={concluindo} onClick={onConcluir}>
      {tipo === 'aprovacao' ? 'Concluir aprovação' : 'Concluir correção'}
    </Button>
  </Aviso>
);

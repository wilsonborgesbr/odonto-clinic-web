import { NotebookPen } from 'lucide-react';
import { useContextoEvolucao } from '../../services/evolucaoService';
import { Button } from '../ui/Button';

/** "Registrar evolução" para quem pode escrever; "Ver evolução" para quem só lê. */
export const AtalhoEvolucao = ({
  pacienteId,
  agendamentoId,
  onAbrir,
}: {
  pacienteId: string;
  agendamentoId: string;
  onAbrir: (registrar: boolean) => void;
}) => {
  const q = useContextoEvolucao(pacienteId, agendamentoId);
  const registrar = !!q.data?.podeRegistrar;
  return (
    <Button
      type="button"
      variant="secondary"
      fullWidth
      icon={<NotebookPen />}
      loading={q.isLoading}
      onClick={() => onAbrir(registrar)}
    >
      {registrar ? 'Registrar evolução' : 'Ver evolução'}
    </Button>
  );
};

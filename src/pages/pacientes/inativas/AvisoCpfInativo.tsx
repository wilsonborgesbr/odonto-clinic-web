import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { bokkaToast } from '../../../components/ui/Toast';
import { useAuth } from '../../../context/AuthContext';
import { ApiError } from '../../../lib/api';
import { useReativarPaciente } from '../../../services/pacienteService';

/** O CPF digitado é de uma ficha inativa: oferece restaurá-la em vez de criar outra. */
export const AvisoCpfInativo = ({ pacienteId, onFechar }: { pacienteId: string; onFechar: () => void }) => {
  const { user } = useAuth();
  const podeRestaurar = user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO';
  const reativar = useReativarPaciente();
  const navigate = useNavigate();

  const restaurar = async () => {
    try {
      const paciente = await reativar.mutateAsync(pacienteId);
      bokkaToast.success(`Cadastro de ${paciente.nomeCompleto} restaurado.`);
      onFechar();
      navigate(`/pacientes/${pacienteId}`);
    } catch (err) {
      bokkaToast.error(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível restaurar. Tente novamente.');
    }
  };

  return (
    <div role="alert" className="rounded-md border border-bokka-warning/30 bg-bokka-warning-soft px-3 py-3 text-sm text-bokka-warning-ink">
      {podeRestaurar ? (
        <>
          <p className="font-medium">Já existe uma ficha inativa com este CPF. Deseja restaurá-la com o histórico?</p>
          <p className="mt-1">Os dados digitados neste formulário não serão salvos.</p>
          <Button type="button" size="sm" className="mt-3" loading={reativar.isPending} onClick={restaurar}>
            Restaurar ficha
          </Button>
        </>
      ) : (
        <p className="font-medium">
          Já existe uma ficha inativa com este CPF. Peça ao proprietário ou a um sócio que a restaure.
        </p>
      )}
    </div>
  );
};

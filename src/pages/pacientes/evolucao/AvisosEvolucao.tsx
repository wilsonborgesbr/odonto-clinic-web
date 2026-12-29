import { IdCard, KeyRound, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';

/** `motivo` vem do servidor. O atalho para o vínculo aparece só para o proprietário. */
export const AvisoSemDentista = ({ motivo, proprietario }: { motivo: string; proprietario: boolean }) => {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-bokka-border bg-bokka-surface p-4 shadow-sm sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <IdCard className="mt-0.5 h-5 w-5 shrink-0 text-bokka-info-ink" strokeWidth={1.75} aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-bokka-ink">Seu usuário não está vinculado a um dentista</p>
          <p className="mt-1 text-sm text-bokka-ink-2">{motivo}</p>
        </div>
      </div>
      {proprietario && (
        <Button variant="secondary" icon={<KeyRound />} onClick={() => navigate('/usuarios')}>
          Abrir Usuários e permissões
        </Button>
      )}
    </div>
  );
};

export const SemAcessoEvolucao = () => (
  <div className="rounded-2xl border border-bokka-border bg-bokka-surface">
    <EmptyState
      icon={<Lock className="h-6 w-6" strokeWidth={1.75} />}
      title="Sem acesso à evolução"
      description="O seu perfil não permite consultar dados clínicos. Fale com o proprietário."
    />
  </div>
);

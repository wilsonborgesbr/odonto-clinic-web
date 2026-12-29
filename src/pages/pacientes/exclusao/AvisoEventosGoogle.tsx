import { AlertTriangle } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { bokkaToast } from '../../../components/ui/Toast';
import { ApiError } from '../../../lib/api';
import { formatDateTime } from '../../../lib/utils';
import { useEventosGooglePendentes, useResolverEventoGoogle } from '../../../services/pacienteService';

/** Eventos de pacientes excluídos que o Bokka não alcança no Google (acesso revogado ou conexão desfeita). */
export const AvisoEventosGoogle = () => {
  const pendencias = useEventosGooglePendentes(true);
  const resolver = useResolverEventoGoogle();
  const donos = (pendencias.data ?? []).filter((d) => d.eventos.length > 0);
  if (donos.length === 0) return null;

  const marcar = async (exclusaoId: string, eventoId: string) => {
    try {
      await resolver.mutateAsync({ exclusaoId, eventoId });
    } catch (err) {
      bokkaToast.error(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível marcar. Tente novamente.');
    }
  };

  return (
    <div className="rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft p-4 text-sm text-bokka-warning-ink">
      {donos.map((dono) => (
        <section key={dono.usuarioId} className="[&+&]:mt-4">
          <p className="flex items-start gap-2 font-medium">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>
              {dono.eventos.length === 1
                ? `1 evento não pôde ser retirado do Google Agenda de ${dono.usuarioNome}. Peça que reconecte a conta ou apague o evento manualmente.`
                : `${dono.eventos.length} eventos não puderam ser retirados do Google Agenda de ${dono.usuarioNome}. Peça que reconecte a conta ou apague os eventos manualmente.`}
            </span>
          </p>
          <ul className="mt-2 space-y-2 sm:pl-6">
            {dono.eventos.map((e) => (
              <li key={`${e.exclusaoId}-${e.eventoId}`} className="flex flex-wrap items-center justify-between gap-2">
                <span className="tabular-nums">{formatDateTime(e.inicio)}</span>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={resolver.isPending && resolver.variables?.eventoId === e.eventoId}
                  disabled={resolver.isPending}
                  onClick={() => marcar(e.exclusaoId, e.eventoId)}
                  aria-label={`Marcar como resolvido o evento de ${formatDateTime(e.inicio)}`}
                >
                  Marcar como resolvido
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};

import { useEffect, useState } from 'react';
import { RotateCcw, Trash2, Users } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Pagination } from '../../../components/ui/Pagination';
import { SkeletonTableRows } from '../../../components/ui/Skeleton';
import { bokkaToast } from '../../../components/ui/Toast';
import { ApiError } from '../../../lib/api';
import { formatCpf } from '../../../lib/utils';
import { useFichasInativas, useReativarPaciente } from '../../../services/pacienteService';
import type { PacienteListagemDTO } from '../../../types';

interface Props {
  busca: string;
  onExcluir: (paciente: PacienteListagemDTO) => void;
}

const POR_PAGINA = 10;

/** Fichas inativas antigas: cada clínica restaura ou exclui, uma a uma. */
export const FichasInativas = ({ busca, onExcluir }: Props) => {
  const [pagina, setPagina] = useState(0);
  useEffect(() => setPagina(0), [busca]);
  const consulta = useFichasInativas({ pagina, tamanho: POR_PAGINA, nome: busca }, true);
  const reativar = useReativarPaciente();

  const linhas = consulta.data?.content ?? [];
  const totalPaginas = consulta.data?.totalPages ?? 0;

  // Restaurar ou excluir a última da página volta para a anterior
  useEffect(() => {
    if (totalPaginas > 0 && pagina >= totalPaginas) setPagina(totalPaginas - 1);
  }, [pagina, totalPaginas]);

  const restaurar = async (p: PacienteListagemDTO) => {
    try {
      await reativar.mutateAsync(p.id);
      bokkaToast.success(`Cadastro de ${p.nomeCompleto} restaurado.`);
    } catch (err) {
      bokkaToast.error(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível restaurar. Tente novamente.');
    }
  };

  if (consulta.isLoading) return <SkeletonTableRows rows={3} />;

  return (
    <>
      <p className="px-4 py-3 text-sm text-bokka-ink-2 border-b border-bokka-border">
        O histórico destas fichas continua guardado. Restaure para voltar a usar a ficha ou exclua definitivamente.
      </p>
      {consulta.isError && (
        <div role="alert" className="px-4 py-3 text-sm text-bokka-danger-ink bg-bokka-danger-soft border-b border-bokka-danger/20">
          Não foi possível carregar as fichas inativas. Tente novamente.
        </div>
      )}
      {linhas.length === 0 ? (
        !consulta.isError && <EmptyState icon={<Users className="w-6 h-6" strokeWidth={1.75} />} title="Nenhuma ficha inativa encontrada" description="Tente outro termo de busca." />
      ) : (
        <ul className="divide-y divide-bokka-border">
          {linhas.map((p) => (
            <li key={p.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-bokka-ink break-words">{p.nomeCompleto}</p>
                <p className="text-xs text-bokka-ink-3 tabular-nums">{p.cpf ? formatCpf(p.cpf) : 'CPF não informado'}</p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<RotateCcw />}
                  loading={reativar.isPending && reativar.variables === p.id}
                  disabled={reativar.isPending}
                  onClick={() => restaurar(p)}
                  aria-label={`Restaurar ${p.nomeCompleto}`}
                >
                  Restaurar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 />}
                  className="text-bokka-danger-ink"
                  disabled={reativar.isPending}
                  onClick={() => onExcluir(p)}
                  aria-label={`Excluir definitivamente ${p.nomeCompleto}`}
                >
                  Excluir definitivamente
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination
        page={pagina}
        totalPages={totalPaginas}
        totalItems={consulta.data?.totalElements ?? 0}
        onPageChange={setPagina}
        loading={consulta.isFetching}
        itemName={consulta.data?.totalElements === 1 ? 'ficha inativa' : 'fichas inativas'}
      />
    </>
  );
};

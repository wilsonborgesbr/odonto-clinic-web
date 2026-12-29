import { useEffect } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Skeleton } from '../../../components/ui/Skeleton';
import { useEvolucoes } from '../../../services/evolucaoService';
import type { RegistroEvolucao } from '../../../types';
import { RegistroCartao } from './RegistroCartao';

/**
 * O que está gravado difere do que a pessoa tinha na tela. Antes de liberar um novo envio, ela confere a versão atual,
 * para não criar um segundo registro nem sobrescrever uma edição sem perceber.
 */
export const ConferenciaRegistro = ({
  pacienteId,
  registroId,
  mensagem,
  botao,
  onLiberar,
}: {
  pacienteId: string;
  registroId: string;
  mensagem: string;
  botao: string;
  /** Sem `atual` quando o registro gravado não pôde ser mostrado. */
  onLiberar: (atual?: RegistroEvolucao) => void;
}) => {
  const q = useEvolucoes(pacienteId);
  const registro = q.data?.registros.find((r) => r.id === registroId);
  const { hasNextPage, isFetching, isError, fetchNextPage } = q;

  // Não há rota de um registro só: segue carregando as páginas até encontrar
  useEffect(() => {
    if (!registro && hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [registro, hasNextPage, isFetching, isError, fetchNextPage]);

  // Excluído nesse meio-tempo ou falha na leitura: a pessoa segue sem perder o que digitou
  const semRegistro = !registro && !isFetching && (isError || !hasNextPage);

  return (
    <div className="space-y-3">
      <p role="alert" className="flex items-start gap-2.5 rounded-lg bg-bokka-warning-soft px-3 py-2.5 text-sm text-bokka-warning-ink">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        {mensagem}
      </p>
      {registro ? (
        <RegistroCartao registro={registro} />
      ) : semRegistro ? (
        <div role="status" className="space-y-2 text-sm text-bokka-ink-2">
          <p>
            {isError
              ? 'Não foi possível carregar o registro gravado.'
              : 'O registro gravado não foi encontrado. Ele pode ter sido excluído.'}
          </p>
          <Button variant="secondary" size="sm" onClick={() => void q.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <Skeleton className="h-28 w-full" rounded="xl" />
      )}
      <Button variant="secondary" size="sm" disabled={isFetching || (!registro && !semRegistro)} onClick={() => onLiberar(registro)}>
        {botao}
      </Button>
    </div>
  );
};

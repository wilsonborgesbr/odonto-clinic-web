import { ChevronLeft, ChevronRight, RefreshCw, Search } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Field';
import { ApiError } from '../../lib/api';
import { cn } from '../../lib/utils';
import type { useServicosMunicipais } from '../../services/notaFiscalAsaasService';
import type { ServicoMunicipalDTO } from '../../types';

const percentual = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 });

interface BuscaServicoMunicipalProps {
  busca: string;
  onBusca: (v: string) => void;
  pagina: number;
  onPagina: (p: number) => void;
  servicosQ: ReturnType<typeof useServicosMunicipais>;
  onEscolher: (s: ServicoMunicipalDTO) => void;
  erro?: string;
  onCancelar?: () => void;
}

/**
 * Busca na lista de serviços da prefeitura (paginada pelo backend), usada nos padrões de emissão da NFS-e. Quem
 * renderiza guarda a busca e a página: a primeira resposta também diz se a lista existe (Portal Nacional não tem).
 */
export const BuscaServicoMunicipal = ({
  busca,
  onBusca,
  pagina,
  onPagina,
  servicosQ,
  onEscolher,
  erro,
  onCancelar,
}: BuscaServicoMunicipalProps) => {
  const dados = servicosQ.data;
  const erroQ = servicosQ.error;

  return (
    <div className="space-y-2">
      <Input
        aria-label="Buscar serviço municipal"
        value={busca}
        onChange={(e) => onBusca(e.target.value)}
        placeholder="Busque pelo nome ou pelo código, por exemplo odontologia"
        leadingIcon={<Search className="w-4 h-4" aria-hidden="true" />}
        maxLength={100}
        autoComplete="off"
        error={erro}
      />

      {servicosQ.isError ? (
        <div role="alert" className="rounded-lg border border-bokka-danger/30 bg-bokka-danger-soft p-3">
          <p className="text-bokka-danger-ink text-pretty">
            {erroQ instanceof ApiError && erroQ.status !== 0
              ? erroQ.friendlyMessage()
              : 'Não foi possível carregar os serviços da prefeitura. Verifique a conexão.'}
          </p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="mt-2"
            icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
            onClick={() => void servicosQ.refetch()}
            loading={servicosQ.isFetching}
          >
            Tentar novamente
          </Button>
        </div>
      ) : dados && dados.servicos.length === 0 ? (
        <p className="rounded-lg border border-bokka-border px-3 py-3 text-bokka-ink-3">
          Nenhum serviço encontrado para essa busca.
        </p>
      ) : dados ? (
        <div className={cn('rounded-lg border border-bokka-border', servicosQ.isFetching && 'opacity-60')}>
          <ul className="max-h-72 overflow-y-auto divide-y divide-bokka-border" aria-label="Serviços da prefeitura">
            {dados.servicos.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onEscolher(s)}
                  className="w-full text-left px-3 py-2.5 hover:bg-bokka-hover focus-visible:outline-2 focus-visible:outline-bokka-primary-ring focus-visible:-outline-offset-2 cursor-pointer"
                >
                  <span className="block text-bokka-ink text-pretty break-words">{s.descricao}</span>
                  {s.aliquotaIss != null && (
                    <span className="block text-xs text-bokka-ink-3 mt-0.5">
                      ISS de referência: {percentual.format(s.aliquotaIss)}%
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {(pagina > 0 || dados.temMais) && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 border-t border-bokka-border">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                icon={<ChevronLeft className="w-4 h-4" aria-hidden="true" />}
                onClick={() => onPagina(pagina - 1)}
                disabled={pagina === 0 || servicosQ.isFetching}
              >
                Anterior
              </Button>
              <span className="text-xs text-bokka-ink-3">Página {pagina + 1}</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                iconRight={<ChevronRight className="w-4 h-4" aria-hidden="true" />}
                onClick={() => onPagina(pagina + 1)}
                disabled={!dados.temMais || servicosQ.isFetching}
              >
                Próxima
              </Button>
            </div>
          )}
        </div>
      ) : null}

      {onCancelar && (
        <Button type="button" size="sm" variant="ghost" onClick={onCancelar}>
          Manter o serviço atual
        </Button>
      )}
    </div>
  );
};

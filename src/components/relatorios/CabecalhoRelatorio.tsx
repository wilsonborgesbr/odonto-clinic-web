import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

interface CabecalhoRelatorioProps {
  titulo: string;
  descricao: ReactNode;
  /** Olho de privacidade e Exportar. */
  acoes?: ReactNode;
}

/** Trilha "Relatórios / Nome", título, descrição e ações de uma tela de relatório. */
export const CabecalhoRelatorio = ({ titulo, descricao, acoes }: CabecalhoRelatorioProps) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0">
      <nav aria-label="Trilha de navegação">
        <ol className="flex flex-wrap items-center gap-1 text-xs font-medium text-bokka-ink-3">
          <li>
            <Link
              to="/relatorios"
              className="rounded-sm text-bokka-link underline-offset-2 hover:text-bokka-link-hover hover:underline"
            >
              Relatórios
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
          </li>
          <li aria-current="page" className="text-bokka-ink-2">
            {titulo}
          </li>
        </ol>
      </nav>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-bokka-ink">{titulo}</h1>
      <p className="mt-1 max-w-3xl text-pretty text-sm text-bokka-ink-3">{descricao}</p>
    </div>
    {acoes && <div className="flex shrink-0 items-center gap-2">{acoes}</div>}
  </div>
);

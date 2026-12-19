import type { ReactNode } from 'react';
import { AlertCircle, CalendarRange, FileBarChart } from 'lucide-react';
import { lerErroRelatorio } from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { AvisoForaDoPlano } from '../AvisoForaDoPlano';
import { PainelEstado } from '../produtividade/PainelEstado';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';

/** Área com borda onde fica o estado (vazio, erro, carregando) no lugar do relatório. */
export const AreaEstado = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div
    className={cn(
      'relative min-h-[260px] min-w-0 rounded-2xl border border-bokka-border bg-bokka-surface shadow-sm',
      className,
    )}
  >
    {children}
  </div>
);

/** Esqueleto do relatório na primeira carga: faixa de indicadores e bloco do gráfico. */
export const EsqueletoRelatorio = ({ indicadores = 4 }: { indicadores?: number }) => (
  <div className="space-y-4" aria-hidden="true">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: indicadores }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-bokka-border bg-bokka-surface p-4">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-3 h-7 w-28" />
        </div>
      ))}
    </div>
    <div className="h-72 rounded-2xl bg-(--skeleton) animate-pulse" />
  </div>
);

interface ConsultaRelatorio {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  isPlaceholderData: boolean;
  refetch: () => unknown;
  data: unknown;
}

interface EstadoRelatorioProps {
  consulta: ConsultaRelatorio;
  /** Os filtros não formam um período válido: a consulta nem sai. */
  filtrosInvalidos: boolean;
  vazio: boolean;
  tituloVazio: string;
  textoVazio?: string;
  indicadores?: number;
  /** O relatório com dados. */
  children: ReactNode;
}

/**
 * Estados comuns das telas de relatório. Ao trocar o filtro o relatório anterior fica na tela, esmaecido, até chegar o
 * novo. O 403 fora do plano vira o aviso de upgrade; o 400 de período aparece nos campos do filtro.
 */
export const EstadoRelatorio = ({
  consulta,
  filtrosInvalidos,
  vazio,
  tituloVazio,
  textoVazio,
  indicadores,
  children,
}: EstadoRelatorioProps) => {
  if (filtrosInvalidos) {
    return (
      <AreaEstado>
        <PainelEstado
          icone={<CalendarRange className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
          titulo="Ajuste o período nos filtros"
          texto="O relatório aparece assim que as datas estiverem completas e corretas."
        />
      </AreaEstado>
    );
  }
  if (consulta.isError) {
    const erro = lerErroRelatorio(consulta.error);
    if (erro.tipo === 'foraDoPlano') return <AvisoForaDoPlano mensagem={erro.mensagem} />;
    if (erro.tipo === 'validacao') {
      return (
        <AreaEstado>
          <PainelEstado
            alerta
            icone={<CalendarRange className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
            titulo="Confira os filtros"
            texto={Object.values(erro.campos).join(' ')}
          />
        </AreaEstado>
      );
    }
    return (
      <AreaEstado>
        <PainelEstado
          alerta
          icone={<AlertCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
          titulo="Não foi possível carregar o relatório."
          texto={erro.mensagem}
        >
          <Button variant="secondary" size="sm" onClick={() => void consulta.refetch()} loading={consulta.isFetching}>
            Tentar novamente
          </Button>
        </PainelEstado>
      </AreaEstado>
    );
  }
  if (consulta.isLoading || !consulta.data) return <EsqueletoRelatorio indicadores={indicadores} />;
  if (vazio) {
    return (
      <AreaEstado>
        <PainelEstado
          icone={<FileBarChart className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
          titulo={tituloVazio}
          texto={textoVazio}
        />
      </AreaEstado>
    );
  }
  const atualizando = consulta.isFetching && consulta.isPlaceholderData;
  return (
    <div
      aria-busy={atualizando}
      className={cn('space-y-4 transition-opacity motion-reduce:transition-none', atualizando && 'opacity-60')}
    >
      {children}
    </div>
  );
};

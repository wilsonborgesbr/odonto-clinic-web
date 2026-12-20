import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const NOMES_DIAS_SEMANA = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];
const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const pad = (n: number) => String(n).padStart(2, '0');

interface CalendarioDiariasProps {
  /** Mês exibido, AAAA-MM. */
  mes: string;
  onMes: (mes: string) => void;
  /** Hoje em Brasília, AAAA-MM-DD: dias depois dele ficam bloqueados. */
  hoje: string;
  selecionadas: ReadonlySet<string>;
  onAlternar: (data: string) => void;
  /** Dias que já têm diária deste dentista. */
  ocupadas: ReadonlySet<string>;
  desabilitado?: boolean;
}

/** Mês com seleção de vários dias para o lançamento manual de diárias. Datas em AAAA-MM-DD, sem fuso. */
export const CalendarioDiarias = ({
  mes,
  onMes,
  hoje,
  selecionadas,
  onAlternar,
  ocupadas,
  desabilitado = false,
}: CalendarioDiariasProps) => {
  const [ano, m] = mes.split('-').map(Number);
  const primeiroDiaSemana = new Date(Date.UTC(ano, m - 1, 1)).getUTCDay();
  const diasNoMes = new Date(Date.UTC(ano, m, 0)).getUTCDate();
  const mover = (delta: number) => {
    const d = new Date(Date.UTC(ano, m - 1 + delta, 1));
    onMes(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`);
  };
  const ultimoMes = mes >= hoje.slice(0, 7);

  return (
    <div className={cn('rounded-xl border border-bokka-border p-3', desabilitado && 'opacity-60')}>
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => mover(-1)}
          className="rounded-lg p-1.5 text-bokka-ink-2 hover:bg-bokka-hover focus-visible:outline-2 focus-visible:outline-bokka-focus"
          aria-label="Mês anterior"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <p className="text-sm font-semibold text-bokka-ink" aria-live="polite">
          {MESES[m - 1].charAt(0).toUpperCase() + MESES[m - 1].slice(1)} de {ano}
        </p>
        <button
          type="button"
          onClick={() => mover(1)}
          disabled={ultimoMes}
          className="rounded-lg p-1.5 text-bokka-ink-2 hover:bg-bokka-hover focus-visible:outline-2 focus-visible:outline-bokka-focus disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Próximo mês"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center" role="group" aria-label="Dias do mês">
        {DIAS_SEMANA.map((d, i) => (
          <span key={i} className="py-1 text-xs font-medium text-bokka-ink-3" aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: primeiroDiaSemana }, (_, i) => (
          <span key={`v${i}`} aria-hidden="true" />
        ))}
        {Array.from({ length: diasNoMes }, (_, i) => {
          const dia = i + 1;
          const data = `${mes}-${pad(dia)}`;
          const futuro = data > hoje;
          const ocupada = ocupadas.has(data);
          const marcada = selecionadas.has(data);
          const semana = NOMES_DIAS_SEMANA[(primeiroDiaSemana + i) % 7];
          const motivo = futuro ? ', data futura' : ocupada ? ', diária já lançada' : '';
          return (
            <button
              key={data}
              type="button"
              disabled={desabilitado || futuro || ocupada}
              aria-pressed={marcada}
              aria-label={`${dia} de ${MESES[m - 1]}, ${semana}${motivo}`}
              title={ocupada ? 'Diária já lançada' : futuro ? 'Data futura' : undefined}
              onClick={() => onAlternar(data)}
              className={cn(
                'h-9 rounded-lg text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-bokka-focus',
                marcada
                  ? 'bg-bokka-primary font-semibold text-bokka-on-primary'
                  : 'text-bokka-ink hover:bg-bokka-hover',
                ocupada && 'cursor-not-allowed text-bokka-ink-3 line-through hover:bg-transparent',
                futuro && 'cursor-not-allowed text-bokka-ink-3 opacity-40 hover:bg-transparent',
                data === hoje && !marcada && 'ring-1 ring-inset ring-bokka-border-strong',
              )}
            >
              {dia}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-bokka-ink-3">
        Datas riscadas já possuem diária lançada. Datas futuras não podem ser selecionadas.
      </p>
    </div>
  );
};

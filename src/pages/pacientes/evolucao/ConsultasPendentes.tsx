import { CalendarClock } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { tipoAgendamentoLabel } from '../../../lib/agendamentoLabels';
import { dataHora } from '../../../lib/evolucao';
import type { ConsultaDisponivelEvolucao } from '../../../types';

export const ConsultasPendentes = ({
  consultas,
  onRegistrar,
}: {
  consultas: ConsultaDisponivelEvolucao[];
  onRegistrar: (agendamentoId: string) => void;
}) => (
  <section aria-label="Consultas sem evolução" className="space-y-2 rounded-2xl border border-bokka-warning/40 bg-bokka-warning-soft p-4">
    <p className="flex items-start gap-2 text-sm font-semibold text-bokka-warning-ink">
      <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      {consultas.length === 1
        ? '1 consulta dos últimos 30 dias sem evolução'
        : `${consultas.length} consultas dos últimos 30 dias sem evolução`}
    </p>
    <ul className="max-h-64 space-y-1.5 overflow-y-auto">
      {consultas.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-bokka-surface px-3 py-2">
          <span className="min-w-0 text-sm text-bokka-ink">
            <span className="font-semibold tabular-nums">{dataHora(c.inicio)}</span>
            {c.tipo && ` · ${tipoAgendamentoLabel[c.tipo]}`}
            {c.status === 'FALTOU' && ' · Falta'}
            {c.dentistaNome && ` · ${c.dentistaNome}`}
          </span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onRegistrar(c.id)}
            aria-label={`Registrar evolução da consulta de ${dataHora(c.inicio)}`}
          >
            Registrar
          </Button>
        </li>
      ))}
    </ul>
  </section>
);

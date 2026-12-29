import { CalendarX2, ClipboardList, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { dataHora, rotuloProcedimento, tipoEvolucaoLabel, tipoEvolucaoTom } from '../../../lib/evolucao';
import { formatDate } from '../../../lib/utils';
import type { RegistroEvolucao } from '../../../types';

const avisoDaConsulta = (r: RegistroEvolucao): string | null => {
  if (r.consultaSituacaoAtual === 'CANCELADA')
    return 'A consulta vinculada está cancelada. O registro permanece como foi salvo.';
  if (r.consultaSituacaoAtual === 'REMOVIDA')
    return 'Consulta removida da agenda. Os dados dela foram guardados no registro.';
  if (r.consultaSituacaoAtual === 'FALTOU' && r.tipo !== 'FALTA') return 'A consulta vinculada está marcada como falta.';
  return null;
};

/** Sem `onEditar` e `onExcluir`, o cartão é só de leitura. */
export const RegistroCartao = ({
  registro: r,
  onEditar,
  onExcluir,
}: {
  registro: RegistroEvolucao;
  onEditar?: () => void;
  onExcluir?: () => void;
}) => {
  const aviso = avisoDaConsulta(r);
  const registradoOutroDia = formatDate(r.registradoEm) !== formatDate(r.atendidoEm);
  return (
    <article className="space-y-3 rounded-2xl border border-bokka-border bg-bokka-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold tabular-nums text-bokka-ink">{dataHora(r.atendidoEm)}</h3>
          <p className="text-sm text-bokka-ink-3">
            {r.dentista.nome} · {r.dentista.cro}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={tipoEvolucaoTom[r.tipo]} dot>
            {tipoEvolucaoLabel[r.tipo]}
          </Badge>
          {r.editadoEm && <Badge>Editado em {formatDate(r.editadoEm)}</Badge>}
        </div>
      </div>
      {r.procedimentos.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Procedimentos marcados">
          {r.procedimentos.map((p) => (
            <li
              key={p.id}
              className="inline-flex items-center gap-1.5 rounded-md border border-bokka-border bg-bokka-surface-2 px-2 py-1 text-xs text-bokka-ink-2"
            >
              <ClipboardList className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {rotuloProcedimento(p)}
            </li>
          ))}
        </ul>
      )}
      <p className="whitespace-pre-line break-words text-sm leading-relaxed text-bokka-ink">{r.texto}</p>
      {aviso && (
        <p className="flex items-start gap-2.5 rounded-lg bg-bokka-warning-soft px-3 py-2.5 text-sm text-bokka-warning-ink">
          <CalendarX2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          {aviso}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-bokka-border pt-3">
        <p className="text-xs text-bokka-ink-3">
          {r.consulta ? `Consulta de ${dataHora(r.consulta.inicio)}` : 'Sem consulta vinculada'}
          {registradoOutroDia && ` · Registrado em ${formatDate(r.registradoEm)}`}
        </p>
        {((onEditar && r.podeEditar) || (onExcluir && r.podeExcluir)) && (
          <div className="-mr-2 flex flex-wrap gap-1">
            {onEditar && r.podeEditar && (
              <Button size="sm" variant="ghost" icon={<Pencil />} onClick={onEditar} aria-label={`Editar registro de ${dataHora(r.atendidoEm)}`}>
                Editar
              </Button>
            )}
            {onExcluir && r.podeExcluir && (
              <Button size="sm" variant="ghost" icon={<Trash2 />} onClick={onExcluir} aria-label={`Excluir registro de ${dataHora(r.atendidoEm)}`}>
                Excluir
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
};

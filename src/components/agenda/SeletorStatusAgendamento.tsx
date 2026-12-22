import { Loader2 } from 'lucide-react';
import { statusAgendamentoLabel, statusAgendamentoOrdem } from '../../lib/agendamentoLabels';
import { cn } from '../../lib/utils';
import type { StatusAgendamentoEnum } from '../../types';

/** Cor do seletor de status, na mesma paleta do AgendamentoStatusBadge. */
const tomStatus: Record<StatusAgendamentoEnum, { ponto: string; ativo: string; texto: string }> = {
  AGENDADO: { ponto: 'bg-bokka-info', ativo: 'bg-bokka-info-soft border-bokka-info', texto: 'text-bokka-info-ink' },
  CONFIRMADO: { ponto: 'bg-bokka-success', ativo: 'bg-bokka-success-soft border-bokka-success', texto: 'text-bokka-success-ink' },
  EM_ATENDIMENTO: { ponto: 'bg-bokka-tone-5-ink', ativo: 'bg-bokka-tone-5 border-bokka-tone-5-ink', texto: 'text-bokka-tone-5-ink' },
  REALIZADO: { ponto: 'bg-bokka-ink-3', ativo: 'bg-bokka-neutral-soft border-bokka-border-strong', texto: 'text-bokka-ink' },
  FALTOU: { ponto: 'bg-bokka-warning', ativo: 'bg-bokka-warning-soft border-bokka-warning', texto: 'text-bokka-warning-ink' },
  CANCELADO: { ponto: 'bg-bokka-danger', ativo: 'bg-bokka-danger-soft border-bokka-danger', texto: 'text-bokka-danger-ink' },
};

interface SeletorStatusAgendamentoProps {
  atual: StatusAgendamentoEnum;
  /** Status em gravação: fica marcado com o indicador de carregamento e os demais ficam bloqueados. */
  pendente?: StatusAgendamentoEnum;
  onEscolher: (status: StatusAgendamentoEnum) => void;
  /** id do elemento que dá nome ao grupo (acessibilidade). */
  rotuloId: string;
}

/** Os seis status da consulta em botões, troca em um clique. */
export const SeletorStatusAgendamento = ({ atual, pendente, onEscolher, rotuloId }: SeletorStatusAgendamentoProps) => (
  <div className="grid grid-cols-2 gap-[7px] sm:grid-cols-3" role="group" aria-labelledby={rotuloId}>
    {statusAgendamentoOrdem.map((s) => {
      const ativo = s === atual;
      const tom = tomStatus[s];
      const carregando = pendente === s;
      return (
        <button
          key={s}
          type="button"
          aria-pressed={ativo}
          disabled={!!pendente}
          onClick={() => onEscolher(s)}
          className={cn(
            'flex h-9 items-center justify-start gap-1.5 rounded-lg border px-[11px] transition-colors sm:h-[34px] sm:justify-center sm:px-2.5',
            ativo ? tom.ativo : 'border-bokka-border bg-bokka-surface hover:bg-bokka-surface-3',
            !!pendente && !carregando && 'opacity-60',
          )}
        >
          {carregando ? (
            <Loader2 className={cn('h-3 w-3 shrink-0 animate-spin', tom.texto)} aria-hidden="true" />
          ) : (
            <span className={cn('h-[7px] w-[7px] shrink-0 rounded-full', tom.ponto)} aria-hidden="true" />
          )}
          {/* Cor, tamanho e peso no span: o reset global de button (font e color: inherit) vence as classes no próprio botão */}
          <span
            className={cn(
              'whitespace-nowrap text-[12.5px]',
              ativo ? cn(tom.texto, 'font-semibold') : 'font-medium text-bokka-ink-2',
            )}
          >
            {statusAgendamentoLabel[s]}
          </span>
        </button>
      );
    })}
  </div>
);

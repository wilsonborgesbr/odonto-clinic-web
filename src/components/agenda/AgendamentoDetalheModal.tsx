import { Dialog } from '@headlessui/react';
import { CalendarDays, FileText, Pencil, Phone, Trash2, User, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { statusAgendamentoLabel, tipoAgendamentoLabel } from '../../lib/agendamentoLabels';
import { nomeProcLabel } from '../../lib/procedimentoLabels';
import { cn, formatDate, formatPhone, formatTime } from '../../lib/utils';
import { comTitulo } from '../../lib/whatsapp';
import { useAtualizarAgendamento } from '../../services/agendamentoService';
import type { Agendamento, PacienteResumo, StatusAgendamentoEnum } from '../../types';
import { aceitaEvolucao } from '../../lib/evolucao';
import { AvatarCadastro } from '../fotos/AvatarCadastro';
import { AgendamentoStatusBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { bokkaToast } from '../ui/Toast';
import { AtalhoEvolucao } from './AtalhoEvolucao';
import { ConfirmacaoWhatsapp } from './ConfirmacaoWhatsapp';
import { SeletorStatusAgendamento } from './SeletorStatusAgendamento';

interface AgendamentoDetalheModalProps {
  /** Agendamento atual (relido da lista a cada mudança); null fecha o cartão. */
  agendamento: (Agendamento & { id: string }) | null;
  open: boolean;
  onClose: () => void;
  /** Resumo do paciente da agenda (nome, celular e versão da foto); undefined enquanto carrega. */
  paciente?: PacienteResumo;
  dentistaNome?: string;
  onAbrirFicha: () => void;
  onEditar: () => void;
  onExcluir: () => void;
  onEvolucao: (registrar: boolean) => void;
  afterLeave?: () => void;
}

const Info = ({ rotulo, icone, children, inteiro }: { rotulo: string; icone: ReactNode; children: ReactNode; inteiro?: boolean }) => (
  <div className={cn('min-w-0', inteiro && 'sm:col-span-2')}>
    <dt className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-bokka-ink-3">{rotulo}</dt>
    <dd className="flex items-start gap-1.5 text-[13.5px] font-medium text-bokka-ink">
      <span className="mt-[3px] shrink-0 text-bokka-ink-3 max-sm:hidden" aria-hidden="true">
        {icone}
      </span>
      <span className="min-w-0 break-words">{children}</span>
    </dd>
  </div>
);

/**
 * Cartão rápido do agendamento na Agenda: dados da consulta, troca de status em um clique (mesmo PUT do formulário),
 * confirmação pelo WhatsApp e atalhos para a ficha do paciente, a edição e a exclusão.
 */
export const AgendamentoDetalheModal = ({
  agendamento: ag,
  open,
  onClose,
  paciente,
  dentistaNome,
  onAbrirFicha,
  onEditar,
  onExcluir,
  onEvolucao,
  afterLeave,
}: AgendamentoDetalheModalProps) => {
  const { hasPermissao } = useAuth();
  const podeEditar = hasPermissao('AGENDAMENTOS');
  const atualizarM = useAtualizarAgendamento();

  const nome = paciente?.nomeCompleto ?? 'Paciente';
  // Enquanto o PUT corre, o status escolhido já aparece marcado
  const statusPendente = atualizarM.isPending ? atualizarM.variables?.agendamento.status : undefined;
  const statusAtual = statusPendente ?? ag?.status ?? 'AGENDADO';

  const trocarStatus = (status: StatusAgendamentoEnum) => {
    if (!ag || !podeEditar || atualizarM.isPending || status === ag.status) return;
    atualizarM.mutate(
      { id: ag.id, agendamento: { ...ag, status } },
      {
        onSuccess: () => bokkaToast.success(`Status alterado para ${statusAgendamentoLabel[status]}.`),
        onError: (err) =>
          bokkaToast.error(
            err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível alterar o status. Tente novamente.',
          ),
      },
    );
  };

  const procedimento = ag
    ? ag.tipoAgendamento === 'PROCEDIMENTO' && ag.nomeProcedimento
      ? nomeProcLabel[ag.nomeProcedimento]
      : ag.tipoAgendamento
        ? tipoAgendamentoLabel[ag.tipoAgendamento]
        : null
    : null;

  const header = (
    <div className="flex items-center gap-3">
      <AvatarCadastro tipo="paciente" id={ag?.pacienteId} versao={paciente?.fotoAtualizadaEm ?? null} name={nome} size="md" />
      <div className="min-w-0">
        <Dialog.Title className="text-base font-semibold leading-tight text-bokka-ink">{nome}</Dialog.Title>
        <p className="mt-[3px] flex items-center gap-1.5 text-[13px] tabular-nums text-bokka-ink-3">
          <Phone className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          {paciente
            ? paciente.pacienteCelular
              ? formatPhone(paciente.pacienteCelular)
              : 'Celular não informado'
            : 'Carregando contato...'}
        </p>
      </div>
    </div>
  );

  const footer = podeEditar ? (
    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2.5">
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={onAbrirFicha}
        disabled={!ag?.pacienteId}
        icon={<Users className="h-4 w-4 text-bokka-primary-text" strokeWidth={1.75} />}
        className="w-full border border-bokka-border-strong bg-bokka-surface sm:w-auto sm:border-transparent sm:bg-transparent sm:px-2 sm:hover:bg-bokka-primary-soft"
      >
        <span className="text-[13px] font-semibold text-bokka-ink sm:text-bokka-primary-text">Abrir ficha do paciente</span>
      </Button>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onEditar}
          icon={<Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />}
          className="sm:border sm:border-bokka-border-strong sm:bg-bokka-surface"
        >
          <span className="text-[13px] font-semibold text-bokka-ink-2 sm:text-bokka-ink">Editar</span>
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onExcluir}
          icon={<Trash2 className="h-3.5 w-3.5 text-bokka-danger-ink" strokeWidth={1.75} />}
          className="hover:bg-bokka-danger-soft"
        >
          <span className="text-[13px] font-semibold text-bokka-danger-ink">Excluir</span>
        </Button>
      </div>
    </div>
  ) : (
    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <Button
        type="button"
        size="sm"
        variant="secondary"
        onClick={onAbrirFicha}
        disabled={!ag?.pacienteId}
        icon={<Users className="h-4 w-4" strokeWidth={1.75} />}
        className="w-full sm:w-auto"
      >
        <span className="text-[13px] font-semibold">Abrir ficha do paciente</span>
      </Button>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      afterLeave={afterLeave}
      size="md"
      sheet
      header={header}
      bodyClassName="px-4 py-3.5 sm:px-[22px] sm:py-[18px]"
      footerClassName="px-4 pt-3 pb-4 sm:px-[22px] sm:py-3.5"
      footer={footer}
    >
      {ag && (
        <div className="flex flex-col gap-3.5 sm:gap-4">
          <dl className="grid grid-cols-1 gap-2.5 rounded-xl border border-bokka-border bg-bokka-surface-2 px-3.5 py-3 sm:grid-cols-2 sm:gap-x-4 sm:gap-y-3 sm:px-[15px] sm:py-[13px]">
            <Info rotulo="Data e horário" icone={<CalendarDays className="h-3.5 w-3.5" strokeWidth={1.75} />}>
              {formatDate(ag.dataHoraInicio)}, {formatTime(ag.dataHoraInicio)} às {formatTime(ag.dataHoraFim)}
            </Info>
            <Info rotulo="Dentista" icone={<User className="h-3.5 w-3.5" strokeWidth={1.75} />}>
              {dentistaNome ? comTitulo(dentistaNome) : 'Sem dentista'}
            </Info>
            <Info rotulo="Procedimento / Observação" icone={<FileText className="h-3.5 w-3.5" strokeWidth={1.75} />} inteiro>
              {procedimento || ag.observacoes ? (
                <>
                  {procedimento}
                  {ag.observacoes && (
                    <span className={cn('block font-normal text-bokka-ink-2', procedimento && 'mt-0.5')}>{ag.observacoes}</span>
                  )}
                </>
              ) : (
                'Sem observações'
              )}
            </Info>
          </dl>

          {hasPermissao('ANAMNESE') && ag.pacienteId && aceitaEvolucao(ag.status) && (
            <AtalhoEvolucao pacienteId={ag.pacienteId} agendamentoId={ag.id} onAbrir={onEvolucao} />
          )}

          <div>
            <div className="mb-[9px] flex items-center justify-between gap-2">
              <span id="cartao-status-titulo" className="text-[12.5px] font-semibold text-bokka-ink-2">
                {podeEditar ? (
                  <>
                    Status da consulta<span className="max-sm:hidden"> (troca em um clique)</span>
                  </>
                ) : (
                  'Status da consulta'
                )}
              </span>
              <AgendamentoStatusBadge status={statusAtual} />
            </div>
            {podeEditar ? (
              <SeletorStatusAgendamento
                atual={statusAtual}
                pendente={statusPendente}
                onEscolher={trocarStatus}
                rotuloId="cartao-status-titulo"
              />
            ) : (
              <p className="text-xs text-bokka-ink-3">Seu perfil permite apenas consultar este agendamento.</p>
            )}
          </div>

          {podeEditar && (
            <ConfirmacaoWhatsapp
              key={ag.id}
              agendamento={ag}
              paciente={paciente}
              profissional={dentistaNome ? comTitulo(dentistaNome) : null}
            />
          )}
        </div>
      )}
    </Modal>
  );
};

import { useMemo, useState } from 'react';
import { Plus, CalendarDays, Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Field';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { AgendamentoStatusBadge } from '../../components/ui/Badge';
import { SkeletonTableRows } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Card } from '../../components/ui/Card';
import { bokkaToast } from '../../components/ui/Toast';
import { AgendamentoForm } from './AgendamentoForm';
import { PacienteDetalheModal } from '../pacientes/PacienteDetalheModal';
import {
  useAgendamentos,
  useAtualizarAgendamento,
  useCriarAgendamento,
  useExcluirAgendamento,
} from '../../services/agendamentoService';
import { useDentistasAtivos } from '../../services/dentistaService';
import { usePacienteNomes } from '../../services/pacienteService';
import { ApiError } from '../../lib/api';
import { cn, formatDateLong, formatTime, ordenarPorNome } from '../../lib/utils';
import type { Agendamento } from '../../types';

const todayIso = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

// Soma dias no calendário LOCAL: Date ao meio-dia (longe de qualquer virada de dia por fuso ou horário de verão)
// e a data volta montada com getFullYear/getMonth/getDate, nunca com toISOString (que é UTC).
const shiftDay = (dateStr: string, delta: number) => {
  const [ano, mes, dia] = dateStr.split('-').map(Number);
  const d = new Date(ano, mes - 1, dia + delta, 12, 0, 0);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};

export const AgendaPage = () => {
  const [selectedDate, setSelectedDate] = useState<string>(todayIso());
  const [dentistaFilter, setDentistaFilter] = useState<string>('');

  const [formOpen, setFormOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<Agendamento | null>(null);
  const [confirmar, setConfirmar] = useState<Agendamento | null>(null);
  const [detalheId, setDetalheId] = useState<string | null>(null);

  const listQuery = useAgendamentos({ pagina: 0, tamanho: 500, ordem: 'dataHoraInicio' });
  const dentistasQ = useDentistasAtivos();

  const criarM = useCriarAgendamento();
  const atualizarM = useAtualizarAgendamento();
  const excluirM = useExcluirAgendamento();

  const agendamentos = listQuery.data?.content ?? [];

  const doDia = useMemo(() => {
    return agendamentos
      .filter((a) => a.dataHoraInicio?.slice(0, 10) === selectedDate)
      .filter((a) => !dentistaFilter || a.dentistaId === dentistaFilter)
      .sort((a, b) => (a.dataHoraInicio || '').localeCompare(b.dataHoraInicio || ''));
  }, [agendamentos, selectedDate, dentistaFilter]);

  const dentistaMap = useMemo(() => {
    const m = new Map<string, string>();
    dentistasQ.data?.forEach((d) => m.set(d.id, d.nomeCompleto));
    return m;
  }, [dentistasQ.data]);

  const { nomes: pacienteMap } = usePacienteNomes(doDia.map((a) => a.pacienteId));

  const dentistaOptions = [
    { value: '', label: 'Todos os dentistas' },
    ...ordenarPorNome(dentistasQ.data ?? [], (d) => d.nomeCompleto).map((d) => ({
      value: d.id,
      label: `Dr(a). ${d.nomeCompleto}`,
    })),
  ];

  const abrirNovo = () => {
    setFormInitial(null);
    setFormOpen(true);
  };

  const handleSubmit = async (ag: Agendamento) => {
    if (formInitial?.id) {
      await atualizarM.mutateAsync({ id: formInitial.id, agendamento: ag });
      bokkaToast.success('Consulta atualizada.');
    } else {
      await criarM.mutateAsync(ag);
      bokkaToast.success('Consulta agendada.');
    }
    setFormOpen(false);
  };

  const handleExcluir = async () => {
    if (!confirmar?.id) return;
    try {
      await excluirM.mutateAsync(confirmar.id);
      setConfirmar(null);
      bokkaToast.success('Consulta excluída da agenda.');
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível excluir o agendamento. Tente novamente.',
      );
    }
  };

  const loading = listQuery.isLoading;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-bokka-ink">Agenda</h1>
          <p className="text-sm text-bokka-ink-3 mt-1">
            {doDia.length} {doDia.length === 1 ? 'consulta' : 'consultas'} neste dia
          </p>
        </div>
        <Button onClick={abrirNovo} icon={<Plus />}>
          Novo agendamento
        </Button>
      </div>

      <Card padded={false}>
        {/* Barra de filtros */}
        <div className="p-4 border-b border-bokka-border flex flex-wrap items-end gap-3">
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDay(d, -1))}
              className="alvo-toque shrink-0 p-2 rounded-md text-bokka-ink-2 hover:bg-bokka-surface-3 hover:text-bokka-ink border border-bokka-border-strong"
              aria-label="Dia anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              fullWidth={false}
              containerClassName="min-w-0 flex-1 sm:w-44 sm:flex-none"
              leadingIcon={<CalendarDays className="w-4 h-4" strokeWidth={1.75} />}
            />
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDay(d, 1))}
              className="alvo-toque shrink-0 p-2 rounded-md text-bokka-ink-2 hover:bg-bokka-surface-3 hover:text-bokka-ink border border-bokka-border-strong"
              aria-label="Próximo dia"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedDate(todayIso())}
              className="ml-1"
            >
              Hoje
            </Button>
          </div>
          <div className="w-full sm:w-64">
            <Select
              value={dentistaFilter}
              onChange={(e) => setDentistaFilter(e.target.value)}
              options={dentistaOptions}
            />
          </div>
          <div className="flex-1 min-w-0 text-sm text-bokka-ink-3 text-right hidden lg:block">
            {formatDateLong(new Date(`${selectedDate}T00:00:00`))}
          </div>
        </div>

        {loading ? (
          <SkeletonTableRows rows={5} />
        ) : listQuery.isError ? (
          <div className="px-4 py-3 text-sm text-bokka-danger-ink bg-bokka-danger-soft">
            {listQuery.error instanceof ApiError
              ? listQuery.error.friendlyMessage()
              : 'Não foi possível carregar a agenda. Tente novamente.'}
          </div>
        ) : doDia.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="w-6 h-6" strokeWidth={1.75} />}
            title="Nenhum agendamento nesta data"
            description="Selecione Novo agendamento para registrar um atendimento."
            action={
              <Button onClick={abrirNovo} icon={<Plus />}>
                Novo agendamento
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-bokka-ink-3 bg-bokka-surface-3">
                  <th className="px-4 py-3 font-semibold w-32">Horário</th>
                  <th className="px-4 py-3 font-semibold">Paciente</th>
                  <th className="px-4 py-3 font-semibold">Dentista</th>
                  <th className="px-4 py-3 font-semibold">Observações</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bokka-border">
                {doDia.map((ag) => (
                  <tr
                    key={ag.id}
                    onClick={ag.pacienteId ? () => setDetalheId(ag.pacienteId!) : undefined}
                    className={cn(
                      'hover:bg-bokka-surface-3',
                      ag.pacienteId && 'cursor-pointer hover:bg-bokka-primary-soft/40',
                    )}
                  >
                    <td className="px-4 py-3 font-semibold text-bokka-ink tabular-nums">
                      {formatTime(ag.dataHoraInicio)}
                      <span className="text-bokka-ink-3 font-normal">
                        {' às '}
                        {formatTime(ag.dataHoraFim)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-bokka-ink font-semibold">
                      {pacienteMap.get(ag.pacienteId ?? '') ??
                        (ag.pacienteId ? `Paciente #${ag.pacienteId.slice(-6)}` : 'Sem paciente')}
                    </td>
                    <td className="px-4 py-3 text-bokka-ink-2">
                      {dentistaMap.get(ag.dentistaId ?? '') ??
                        (ag.dentistaId ? `#${ag.dentistaId.slice(-6)}` : 'Sem dentista')}
                    </td>
                    <td className="px-4 py-3 text-bokka-ink-2 max-w-xs truncate">
                      {ag.observacoes || 'Sem observações'}
                    </td>
                    <td className="px-4 py-3">
                      <AgendamentoStatusBadge status={ag.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div
                        className="inline-flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setFormInitial(ag);
                            setFormOpen(true);
                          }}
                          className="p-2 rounded-md text-bokka-ink-2 hover:bg-bokka-surface hover:text-bokka-primary-text"
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmar(ag)}
                          className="p-2 rounded-md text-bokka-ink-2 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={formInitial?.id ? 'Editar agendamento' : 'Novo agendamento'}
        subtitle={
          formInitial?.id
            ? 'Altere horário, dentista ou status.'
            : 'Informe os dados para registrar o agendamento.'
        }
        size="lg"
      >
        <AgendamentoForm
          initial={formInitial}
          onCancel={() => setFormOpen(false)}
          onSubmit={handleSubmit}
        />
      </Modal>

      <ConfirmModal
        open={!!confirmar}
        onClose={() => setConfirmar(null)}
        onConfirm={handleExcluir}
        title="Excluir agendamento"
        message="Confirma a exclusão permanente deste agendamento? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        danger
        loading={excluirM.isPending}
      />

      <PacienteDetalheModal
        pacienteId={detalheId}
        open={!!detalheId}
        onClose={() => setDetalheId(null)}
      />
    </div>
  );
};

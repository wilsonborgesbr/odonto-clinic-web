import { useNavigate } from 'react-router-dom';
import { useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Plus, CalendarDays, Pencil, Trash2, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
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
import { AgendamentoDetalheModal } from '../../components/agenda/AgendamentoDetalheModal';
import { useAuth } from '../../context/AuthContext';
import { useEnviarConfirmacao } from '../../hooks/useEnviarConfirmacao';
import { comTitulo, diaMesHora, numeroWhatsapp } from '../../lib/whatsapp';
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
  // Texto do campo de data enquanto é digitado; null mostra o dia pesquisado
  const [campo, setCampo] = useState<string | null>(null);
  const irPara = (dia: string | ((atual: string) => string)) => {
    setCampo(null);
    setSelectedDate(dia);
  };
  const [dentistaFilter, setDentistaFilter] = useState<string>('');

  const [formOpen, setFormOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<Agendamento | null>(null);
  const [confirmar, setConfirmar] = useState<Agendamento | null>(null);
  const [detalheId, setDetalheId] = useState<string | null>(null);
  // Cartão rápido do agendamento; a ação escolhida nele (ficha, editar, excluir) abre depois que ele sai da tela
  const [cartaoId, setCartaoId] = useState<string | null>(null);
  const [cartaoAberto, setCartaoAberto] = useState(false);
  const aposFecharCartao = useRef<(() => void) | null>(null);

  const { hasPermissao } = useAuth();
  const navigate = useNavigate();
  const podeEditar = hasPermissao('AGENDAMENTOS');
  const { enviar: enviarConfirmacao, enviandoId } = useEnviarConfirmacao();

  // Só o dia escolhido: sem as datas, o limite da página cortava justamente as consultas mais novas
  const listQuery = useAgendamentos({
    pagina: 0,
    tamanho: 500,
    ordem: 'dataHoraInicio',
    de: selectedDate,
    ate: selectedDate,
  });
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

  // Resumo traz nome, celular e versão da foto: serve à linha, ao ícone do WhatsApp e ao cartão
  const { nomes: pacienteMap, resumos: pacienteResumos } = usePacienteNomes(doDia.map((a) => a.pacienteId));

  const cartao = cartaoId ? (agendamentos.find((a) => a.id === cartaoId) ?? null) : null;

  const abrirCartao = (ag: Agendamento) => {
    if (!ag.id) return;
    setCartaoId(ag.id);
    setCartaoAberto(true);
  };
  const fecharCartaoE = (acao: () => void) => {
    aposFecharCartao.current = acao;
    setCartaoAberto(false);
  };
  const teclaNaLinha = (e: KeyboardEvent<HTMLElement>, ag: Agendamento) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      abrirCartao(ag);
    }
  };

  const nomeDentista = (ag: Agendamento) => dentistaMap.get(ag.dentistaId ?? '');

  /** Ícone discreto do WhatsApp: só em Agendado, com celular válido e para quem pode alterar a agenda. */
  const botaoWhatsapp = (ag: Agendamento) => {
    if (!podeEditar || !ag.id || ag.status !== 'AGENDADO') return null;
    const paciente = pacienteResumos.get(ag.pacienteId ?? '');
    const numero = numeroWhatsapp(paciente?.pacienteCelular);
    if (!paciente || !numero) return null;
    const enviada = ag.confirmacaoEnviadaEm ? diaMesHora(ag.confirmacaoEnviadaEm) : null;
    const dentista = nomeDentista(ag);
    return (
      <button
        type="button"
        onClick={() =>
          enviarConfirmacao({
            agendamento: { ...ag, id: ag.id! },
            pacienteNome: paciente.nomeCompleto,
            numero,
            profissional: dentista ? comTitulo(dentista) : null,
            avisar: true,
          })
        }
        disabled={enviandoId === ag.id}
        className="relative p-2 rounded-md hover:bg-bokka-success-soft disabled:opacity-60"
        title={
          enviada
            ? `Confirmação enviada em ${enviada.dia} às ${enviada.hora}. Clique para reenviar.`
            : 'Enviar confirmação pelo WhatsApp'
        }
        aria-label={
          enviada
            ? `Reenviar confirmação pelo WhatsApp a ${paciente.nomeCompleto}`
            : `Enviar confirmação pelo WhatsApp a ${paciente.nomeCompleto}`
        }
      >
        <MessageCircle className="w-4 h-4 text-bokka-success-ink" strokeWidth={1.75} />
        {enviada && (
          <span
            className="absolute top-[5px] right-[5px] h-1.5 w-1.5 rounded-full border-[1.5px] border-bokka-surface bg-bokka-success box-content"
            aria-hidden="true"
          />
        )}
      </button>
    );
  };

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

  // Ao trocar de dia, a lista guardada é a do dia anterior: conta como carregamento
  const loading = listQuery.isLoading || listQuery.isPlaceholderData;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-bokka-ink">Agenda</h1>
          <p className="text-sm text-bokka-ink-3 mt-1">
            {loading
              ? 'Carregando as consultas'
              : listQuery.isError
                ? 'Consultas não carregadas'
                : `${doDia.length} ${doDia.length === 1 ? 'consulta' : 'consultas'} neste dia`}
          </p>
        </div>
        {podeEditar && (
          <Button onClick={abrirNovo} icon={<Plus />}>
            Novo agendamento
          </Button>
        )}
      </div>

      <Card padded={false}>
        {/* Barra de filtros */}
        <div className="p-4 border-b border-bokka-border flex flex-wrap items-end gap-3">
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => irPara((d) => shiftDay(d, -1))}
              className="alvo-toque shrink-0 p-2 rounded-md text-bokka-ink-2 hover:bg-bokka-surface-3 hover:text-bokka-ink border border-bokka-border-strong"
              aria-label="Dia anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <Input
              type="date"
              value={campo ?? selectedDate}
              // Segura o ano em 4 dígitos: o servidor recusa anos maiores
              max="9999-12-31"
              // Só pesquisa data completa: vazio ou ano pela metade mantém o dia anterior
              onChange={(e) => {
                const v = e.target.value;
                setCampo(v);
                if (v.length === 10 && v >= '1900-01-01') setSelectedDate(v);
              }}
              onBlur={() => setCampo(null)}
              fullWidth={false}
              containerClassName="min-w-0 flex-1 sm:w-44 sm:flex-none"
              leadingIcon={<CalendarDays className="w-4 h-4" strokeWidth={1.75} />}
            />
            <button
              type="button"
              onClick={() => irPara((d) => shiftDay(d, 1))}
              className="alvo-toque shrink-0 p-2 rounded-md text-bokka-ink-2 hover:bg-bokka-surface-3 hover:text-bokka-ink border border-bokka-border-strong"
              aria-label="Próximo dia"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => irPara(todayIso())}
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
            description={
              podeEditar
                ? 'Selecione Novo agendamento para registrar um atendimento.'
                : 'Não há consultas registradas para este dia.'
            }
            action={
              podeEditar ? (
                <Button onClick={abrirNovo} icon={<Plus />}>
                  Novo agendamento
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
          {/* Celular: cartões por consulta; tocar abre o cartão rápido */}
          <ul className="flex flex-col gap-2 p-3 sm:hidden">
            {doDia.map((ag) => {
              const dentista = nomeDentista(ag);
              return (
                <li
                  key={ag.id}
                  onClick={() => abrirCartao(ag)}
                  onKeyDown={(e) => teclaNaLinha(e, ag)}
                  tabIndex={0}
                  aria-label={`Abrir o agendamento de ${pacienteMap.get(ag.pacienteId ?? '') ?? 'paciente'} às ${formatTime(ag.dataHoraInicio)}`}
                  className="flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-bokka-border bg-bokka-surface px-3 py-[11px] hover:bg-bokka-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bokka-primary"
                >
                  <div className="min-w-0">
                    <div className="mb-[3px] flex items-center gap-2">
                      <span className="text-[12.5px] font-bold tabular-nums text-bokka-ink">
                        {formatTime(ag.dataHoraInicio)} às {formatTime(ag.dataHoraFim)}
                      </span>
                      <AgendamentoStatusBadge status={ag.status} />
                    </div>
                    <p className="truncate text-[13.5px] font-semibold text-bokka-ink">
                      {pacienteMap.get(ag.pacienteId ?? '') ??
                        (ag.pacienteId ? `Paciente #${ag.pacienteId.slice(-6)}` : 'Sem paciente')}
                    </p>
                    <p className="mt-px truncate text-xs text-bokka-ink-3">
                      {dentista ? comTitulo(dentista) : 'Sem dentista'}
                    </p>
                  </div>
                  <div
                    className="flex shrink-0 items-center gap-0.5"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    {botaoWhatsapp(ag)}
                    {podeEditar && (
                      <button
                        type="button"
                        onClick={() => {
                          setFormInitial(ag);
                          setFormOpen(true);
                        }}
                        className="p-2 rounded-md hover:bg-bokka-surface-3"
                        title="Editar"
                        aria-label="Editar agendamento"
                      >
                        <Pencil className="w-4 h-4 text-bokka-ink-2" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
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
                    onClick={() => abrirCartao(ag)}
                    onKeyDown={(e) => teclaNaLinha(e, ag)}
                    tabIndex={0}
                    aria-label={`Abrir o agendamento de ${pacienteMap.get(ag.pacienteId ?? '') ?? 'paciente'} às ${formatTime(ag.dataHoraInicio)}`}
                    title="Clique para abrir o cartão rápido do agendamento"
                    className={cn(
                      'cursor-pointer hover:bg-bokka-surface-3 focus-visible:bg-bokka-primary-soft/40',
                      cartaoAberto && cartaoId === ag.id && 'bg-bokka-primary-soft/55',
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
                        onKeyDown={(e) => e.stopPropagation()}
                      >
                        {botaoWhatsapp(ag)}
                        {podeEditar && (
                        <button
                          type="button"
                          onClick={() => {
                            setFormInitial(ag);
                            setFormOpen(true);
                          }}
                          className="p-2 rounded-md text-bokka-ink-2 hover:bg-bokka-surface hover:text-bokka-primary-text"
                          title="Editar"
                          aria-label="Editar agendamento"
                        >
                          <Pencil className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                        )}
                        {podeEditar && (
                        <button
                          type="button"
                          onClick={() => setConfirmar(ag)}
                          className="p-2 rounded-md text-bokka-ink-2 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink"
                          title="Excluir"
                          aria-label="Excluir agendamento"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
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

      <AgendamentoDetalheModal
        agendamento={cartao?.id ? { ...cartao, id: cartao.id } : null}
        open={cartaoAberto && !!cartao}
        onClose={() => setCartaoAberto(false)}
        afterLeave={() => {
          const acao = aposFecharCartao.current;
          aposFecharCartao.current = null;
          setCartaoId(null);
          acao?.();
        }}
        paciente={cartao ? pacienteResumos.get(cartao.pacienteId ?? '') : undefined}
        dentistaNome={cartao ? nomeDentista(cartao) : undefined}
        onAbrirFicha={() => fecharCartaoE(() => cartao?.pacienteId && setDetalheId(cartao.pacienteId))}
        onEditar={() =>
          fecharCartaoE(() => {
            if (!cartao) return;
            setFormInitial(cartao);
            setFormOpen(true);
          })
        }
        onExcluir={() => fecharCartaoE(() => cartao && setConfirmar(cartao))}
        onEvolucao={(registrar) =>
          fecharCartaoE(() => {
            if (!cartao?.pacienteId) return;
            const consulta = registrar ? `&consulta=${cartao.id}` : '';
            navigate(`/pacientes/${cartao.pacienteId}?aba=evolucao${consulta}`);
          })
        }
      />

      <PacienteDetalheModal
        pacienteId={detalheId}
        open={!!detalheId}
        onClose={() => setDetalheId(null)}
      />
    </div>
  );
};

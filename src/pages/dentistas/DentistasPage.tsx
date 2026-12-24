import { useMemo, useState } from 'react';
import { AvatarCadastro } from '../../components/fotos/AvatarCadastro';
import { useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  RotateCcw,
  Phone,
  Mail,
  Stethoscope,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { CarregandoNumero, Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { bokkaToast } from '../../components/ui/Toast';
import { useEditarPorUrl } from '../../hooks/useEditarPorUrl';
import { DentistaForm } from './DentistaForm';
import { DentistaDetalheModal } from './DentistaDetalheModal';
import {
  dentistaKeys,
  dentistaService,
  useDentistas,
  useCriarDentista,
  useAtualizarDentista,
  useInativarDentista,
  useReativarDentista,
} from '../../services/dentistaService';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { cn, formatCro, formatPhone, ordenarPorNome, sanitizeEnderecoPayload } from '../../lib/utils';
import type { Dentista, EspecialidadeEnum } from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';

const espLabel: Record<EspecialidadeEnum, string> = {
  CLINICO_GERAL: 'Clínico Geral',
  ORTODONTIA: 'Ortodontia',
  IMPLANTODONTIA: 'Implantodontia',
  ENDODONTIA: 'Endodontia',
  PERIODONTIA: 'Periodontia',
  ODONTOPEDIATRIA: 'Odontopediatria',
  CIRURGIA: 'Cirurgia',
  PROTESE: 'Prótese',
  ESTETICA: 'Estética',
  RADIOLOGIA: 'Radiologia',
};

export const DentistasPage = () => {
  const termo = useTermoClinica();
  const [filter, setFilter] = useState<'todos' | 'ativos' | 'inativos'>('todos');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<Dentista | null>(null);
  const [confirmar, setConfirmar] = useState<{ id: string; nome: string } | null>(null);
  const [detalheId, setDetalheId] = useState<string | null>(null);

  const qc = useQueryClient();
  const dentistasQ = useDentistas({ pagina: 0, tamanho: 100 });
  const criarM = useCriarDentista();
  const atualizarM = useAtualizarDentista();
  const { user } = useAuth();
  // Inativar e reativar mexem no acesso de quem está vinculado ao cadastro: só proprietário ou sócio (o backend também exige).
  const ehDono = user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO';
  const inativarM = useInativarDentista();
  const reativarM = useReativarDentista();
  const inativosQ = useDentistas({ pagina: 0, tamanho: 100, situacao: 'INATIVOS' }, { enabled: ehDono, auxiliar: true });

  // A listagem padrão só traz os ativos; os inativos vêm de outra consulta. Enquanto as duas se atualizam,
  // o mesmo cadastro pode estar em ambas: o Map não deixa repetir.
  const todos = useMemo(() => {
    const porId = new Map((dentistasQ.data?.content ?? []).map((d) => [d.id, d]));
    if (ehDono) (inativosQ.data?.content ?? []).forEach((d) => porId.set(d.id, d));
    return [...porId.values()];
  }, [dentistasQ.data, inativosQ.data, ehDono]);

  const filtrados = useMemo(() => {
    let list = todos;
    if (filter === 'ativos') list = list.filter((d) => d.ativo);
    if (filter === 'inativos') list = list.filter((d) => !d.ativo);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (d) =>
          d.nomeCompleto.toLowerCase().includes(q) ||
          d.cro.toLowerCase().includes(q) ||
          (d.email && d.email.toLowerCase().includes(q)),
      );
    }
    return ordenarPorNome(list, (d) => d.nomeCompleto);
  }, [todos, filter, search]);

  const stats = useMemo(() => {
    const ativos = todos.filter((d) => d.ativo).length;
    return { total: todos.length, ativos, inativos: todos.length - ativos };
  }, [todos]);

  const handleSubmit = async (values: Dentista) => {
    const payload = sanitizeEnderecoPayload(values);
    try {
      if (formInitial?.id) {
        await atualizarM.mutateAsync({ id: formInitial.id, dentista: payload });
        bokkaToast.success('Dentista atualizado.');
      } else {
        const criado = await criarM.mutateAsync(payload);
        bokkaToast.success('Dentista cadastrado.');
        setFormOpen(false);
        setFormInitial(null);
        // O formulário envia a foto escolhida com o id do novo cadastro
        return criado;
      }
      setFormOpen(false);
      setFormInitial(null);
    } catch (err) {
      throw err;
    }
  };

  const handleInativar = async () => {
    if (!confirmar) return;
    try {
      await inativarM.mutateAsync(confirmar.id);
      bokkaToast.success('Dentista inativado.');
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível inativar o dentista. Tente novamente.',
      );
    } finally {
      setConfirmar(null);
    }
  };

  const handleReativar = async (id: string) => {
    try {
      await reativarM.mutateAsync(id);
      bokkaToast.success('Dentista reativado.');
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível reativar o dentista. Tente novamente.',
      );
    }
  };

  const editarPorId = async (id: string) => {
    try {
      const completo = await qc.fetchQuery({
        queryKey: dentistaKeys.detail(id),
        queryFn: () => dentistaService.buscarPorId(id),
        staleTime: 0,
      });
      setFormInitial(completo);
      setFormOpen(true);
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível carregar o dentista. Tente novamente.',
      );
    }
  };
  useEditarPorUrl(editarPorId);

  const openEdit = async (d: typeof todos[0]) => {
    // A listagem não traz todos os campos (ex.: CPF); edita sobre o cadastro completo para
    // não apagar nada no PUT. Se a busca falhar, cai para os dados da listagem.
    const completo = await qc
      .fetchQuery({
        queryKey: dentistaKeys.detail(d.id),
        queryFn: () => dentistaService.buscarPorId(d.id),
        staleTime: 0,
      })
      .catch(() => null);
    if (completo) {
      setFormInitial(completo);
      setFormOpen(true);
      return;
    }
    setFormInitial({
      id: d.id,
      nomeCompleto: d.nomeCompleto,
      cro: d.cro,
      cpf: d.cpf,
      especialidades: d.especialidades,
      email: d.email,
      telefoneCelular: d.telefoneCelular,
      sexo: d.sexo || 'FEMININO',
      endereco: d.endereco || {},
    });
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-bokka-ink tracking-tight">Dentistas</h1>
          <p className="text-sm text-bokka-ink-3 mt-1">
            Dentistas que atendem {termo.naSuaTermo}.
          </p>
        </div>
        <Button
          icon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setFormInitial(null);
            setFormOpen(true);
          }}
        >
          Novo dentista
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {ehDono && (
          <div className="bg-bokka-surface border border-bokka-border rounded-2xl p-4">
            <p className="text-xs font-semibold text-bokka-ink-3">Total</p>
            <p className="text-2xl font-bold text-bokka-ink mt-1 tabular-nums">
              {inativosQ.data ? stats.total : <CarregandoNumero />}
            </p>
          </div>
        )}
        <div className="bg-bokka-surface border border-bokka-border rounded-2xl p-4">
          <p className="text-xs font-semibold text-bokka-ink-3">Ativos</p>
          <p className="text-2xl font-bold text-bokka-success-ink mt-1 tabular-nums">{stats.ativos}</p>
        </div>
        {ehDono && (
          <div className="bg-bokka-surface border border-bokka-border rounded-2xl p-4">
            <p className="text-xs font-semibold text-bokka-ink-3">Inativos</p>
            <p className="text-2xl font-bold text-bokka-ink-3 mt-1 tabular-nums">
              {inativosQ.data ? stats.inativos : <CarregandoNumero />}
            </p>
          </div>
        )}
      </div>

      <Card padded={false}>
        <div className="p-4 border-b border-bokka-border flex flex-wrap items-center gap-3">
          {/* Quem não é dono só vê os ativos: não há o que filtrar. */}
          {ehDono && (
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as typeof filter)}
              className="text-sm bg-bokka-surface-2 border border-bokka-field-edge rounded-lg px-3 h-9 text-bokka-ink outline-none focus:border-bokka-primary-ring"
            >
              <option value="todos">Todos</option>
              <option value="ativos">Ativos</option>
              <option value="inativos">Inativos</option>
            </select>
          )}
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-bokka-ink-3" />
            <input
              type="text"
              placeholder="Buscar por nome, CRO ou e-mail..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-sm bg-bokka-surface-2 border border-bokka-field-edge rounded-lg pl-9 pr-3 h-9 placeholder:text-bokka-ink-3 outline-none focus:border-bokka-primary-ring"
            />
          </div>
        </div>

        {ehDono && inativosQ.isError && filter !== 'ativos' && (
          <div
            role="alert"
            className="px-5 py-3 border-b border-bokka-border flex flex-wrap items-center justify-between gap-3 text-sm text-bokka-danger-ink bg-bokka-danger-soft"
          >
            Não foi possível carregar os inativos.
            <Button size="sm" variant="secondary" loading={inativosQ.isFetching} onClick={() => void inativosQ.refetch()}>
              Tentar novamente
            </Button>
          </div>
        )}

        {dentistasQ.isLoading || (filter === 'inativos' && inativosQ.isLoading) ? (
          <div className="p-5 space-y-3">
            <Skeleton className="h-20 w-full" rounded="xl" />
            <Skeleton className="h-20 w-full" rounded="xl" />
            <Skeleton className="h-20 w-full" rounded="xl" />
          </div>
        ) : filter === 'inativos' && inativosQ.isError && !inativosQ.data ? null : filtrados.length === 0 ? (
          <EmptyState
            icon={<Stethoscope className="w-6 h-6" strokeWidth={1.75} />}
            title={filter === 'inativos' && !search.trim() ? 'Nenhum dentista inativo' : 'Nenhum dentista encontrado'}
            description={
              search.trim()
                ? 'Nenhum resultado para os critérios informados.'
                : filter === 'inativos'
                  ? 'Dentistas inativados aparecem aqui e podem ser reativados quando necessário.'
                  : `Cadastre o primeiro dentista ${termo.daSuaTermo}.`
            }
            action={
              !search.trim() && filter !== 'inativos' ? (
                <Button
                  icon={<Plus className="w-4 h-4" />}
                  onClick={() => {
                    setFormInitial(null);
                    setFormOpen(true);
                  }}
                >
                  Cadastrar dentista
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="divide-y divide-bokka-border">
            {filtrados.map((d) => (
              <div
                key={d.id}
                className={cn(
                  'flex items-center gap-4 px-5 py-4',
                  d.ativo && 'hover:bg-bokka-surface-3/50 transition-colors cursor-pointer',
                )}
                onClick={d.ativo ? () => setDetalheId(d.id) : undefined}
              >
                <AvatarCadastro
                  tipo="dentista"
                  id={d.id}
                  versao={d.fotoAtualizadaEm}
                  name={d.nomeCompleto}
                  size="lg"
                  ring
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-bokka-ink truncate">
                      {d.nomeCompleto}
                    </span>
                    <Badge tone={d.ativo ? 'success' : 'neutral'} dot>
                      {d.ativo ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </div>
                  <p className="text-xs text-bokka-ink-3 mt-0.5 tabular-nums">{d.cro ? formatCro(d.cro) : 'CRO não informado'}</p>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {(d.especialidades ?? []).slice(0, 3).map((esp) => (
                      <span
                        key={esp}
                        className="px-2 py-0.5 rounded-full bg-bokka-primary-soft text-bokka-primary-text text-[10px] font-semibold"
                      >
                        {espLabel[esp] ?? esp}
                      </span>
                    ))}
                    {(d.especialidades ?? []).length > 3 && (
                      <span className="px-2 py-0.5 rounded-full bg-bokka-surface-3 text-bokka-ink-3 text-[10px] font-semibold">
                        +{d.especialidades!.length - 3}
                      </span>
                    )}
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-4 text-xs text-bokka-ink-3 shrink-0">
                  {d.telefoneCelular && (
                    <a
                      href={`tel:${d.telefoneCelular}`}
                      className="inline-flex items-center gap-1 hover:text-bokka-primary-text"
                    >
                      <Phone className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {formatPhone(d.telefoneCelular)}
                    </a>
                  )}
                  {d.email && (
                    <a
                      href={`mailto:${d.email}`}
                      className="inline-flex items-center gap-1 hover:text-bokka-primary-text"
                    >
                      <Mail className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span className="truncate max-w-[160px]">{d.email}</span>
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {d.ativo ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(d)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-primary-soft hover:text-bokka-primary-text transition-colors"
                        title="Editar"
                      >
                        <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      {ehDono && (
                        <button
                          type="button"
                          onClick={() => setConfirmar({ id: d.id, nome: d.nomeCompleto })}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink transition-colors"
                          title="Inativar"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      )}
                    </>
                  ) : ehDono ? (
                    <button
                      type="button"
                      onClick={() => handleReativar(d.id)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-success-soft hover:text-bokka-success-ink transition-colors"
                      title="Reativar"
                    >
                      <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setFormInitial(null);
        }}
        title={formInitial?.id ? 'Editar dentista' : 'Novo dentista'}
        subtitle={
          formInitial?.id
            ? 'Atualize os dados do profissional.'
            : 'Preencha os dados para cadastrar.'
        }
        size="xl"
      >
        <DentistaForm
          initial={formInitial}
          fotoId={formInitial?.id ?? null}
          onCancel={() => {
            setFormOpen(false);
            setFormInitial(null);
          }}
          onSubmit={handleSubmit}
        />
      </Modal>

      <ConfirmModal
        open={!!confirmar}
        onClose={() => setConfirmar(null)}
        title="Inativar dentista"
        message={`Tem certeza que deseja inativar ${confirmar?.nome}? Se houver um usuário vinculado a este cadastro, o usuário vinculado perde o acesso ao sistema e a integração com o Google Agenda é desconectada. Ao reativar, o acesso é restaurado e será necessário reconectar o Google Agenda.`}
        confirmLabel="Inativar"
        danger
        onConfirm={handleInativar}
      />

      <DentistaDetalheModal
        dentistaId={detalheId}
        open={!!detalheId}
        onClose={() => setDetalheId(null)}
      />
    </div>
  );
};

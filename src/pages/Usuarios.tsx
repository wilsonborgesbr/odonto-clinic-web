import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  Mail,
  KeyRound,
  Shield,
  Check,
  X,
  Calendar,
  Send,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { Modal, ConfirmModal } from '../components/ui/Modal';
import { Input, Select } from '../components/ui/Field';
import { bokkaToast } from '../components/ui/Toast';
import {
  useAtualizarUsuario,
  useCriarUsuario,
  useInativarUsuario,
  useReativarUsuario,
  useReenviarConvite,
  useUsuarios,
  useVinculosUsuario,
} from '../services/usuarioService';
import type { CriarUsuarioPayload } from '../services/usuarioService';
import { useDentista } from '../services/dentistaService';
import { useFuncionario } from '../services/funcionarioService';
import { useAuth } from '../context/AuthContext';
import {
  useGoogleCalendarConexoes,
  useGoogleCalendarStatus,
} from '../services/googleCalendarService';
import { ESCOPO, SYNC_STATUS, explicacaoSync } from '../lib/googleCalendar';
import { ApiError } from '../lib/api';
import { cn, normalizeEmail } from '../lib/utils';
import { useFotoUsuario } from '../services/fotoPerfilService';
import type { ConexaoGoogleCalendar, EscopoGoogleCalendar, PermissaoEnum, RoleEnum, UsuarioDTO } from '../types';

// Rótulos exibidos ao usuário
const roleLabel: Record<RoleEnum, string> = {
  PROPRIETARIO: 'Proprietário(a)',
  SOCIO: 'Sócio(a)',
  ADMINISTRADOR: 'Administrador(a)',
  DENTISTA: 'Dentista',
  RECEPCIONISTA: 'Recepcionista',
  FINANCEIRO: 'Financeiro',
  ESTOQUISTA: 'Estoquista',
  AUXILIAR_CLINICO: 'Auxiliar clínico (ASB/TSB)',
};

const roleDescricao: Record<RoleEnum, string> = {
  PROPRIETARIO: 'Dono da conta, com acesso a tudo.',
  SOCIO: 'Acesso a tudo, como o proprietário.',
  ADMINISTRADOR: 'Gerencia a clínica, menos a conexão com o Google Agenda.',
  DENTISTA: 'Pacientes, agenda, procedimentos, prontuários.',
  RECEPCIONISTA: 'Cadastro de pacientes, agenda, convênios.',
  FINANCEIRO: 'Somente o Financeiro.',
  ESTOQUISTA: 'Somente controle de estoque.',
  AUXILIAR_CLINICO: 'Apoio ao dentista e estoque.',
};

const permissaoLabel: Record<PermissaoEnum, string> = {
  DASHBOARD: 'Início',
  PACIENTES: 'Pacientes',
  DENTISTAS: 'Dentistas',
  AGENDAMENTOS: 'Agenda',
  PROCEDIMENTOS: 'Procedimentos',
  ODONTOGRAMA: 'Odontograma',
  ANAMNESE: 'Anamnese',
  DOCUMENTOS: 'Documentos',
  FUNCIONARIOS: 'Funcionários',
  ESTOQUE: 'Estoque',
  CONVENIOS: 'Convênios',
  AUDITORIA_FINANCEIRA: 'Financeiro',
  EMITIR_NOTA_FISCAL: 'Emitir nota fiscal',
  TABELA_PRECOS: 'Tabela de preços: alterar e reajustar',
  USUARIOS_E_PERMISSOES: 'Usuários e permissões',
  CONFIGURACOES: 'Configurações',
  INTEGRACAO_GOOGLE_CALENDAR: 'Google Agenda (agenda externa)',
};

const permissoesOrdenadas: PermissaoEnum[] = [
  'DASHBOARD',
  'PACIENTES',
  'DENTISTAS',
  'AGENDAMENTOS',
  'PROCEDIMENTOS',
  'ODONTOGRAMA',
  'ANAMNESE',
  'DOCUMENTOS',
  'FUNCIONARIOS',
  'ESTOQUE',
  'CONVENIOS',
  'AUDITORIA_FINANCEIRA',
  'EMITIR_NOTA_FISCAL',
  'TABELA_PRECOS',
  'USUARIOS_E_PERMISSOES',
  'CONFIGURACOES',
  'INTEGRACAO_GOOGLE_CALENDAR',
];

// Permissões padrão por role — espelha o backend em RoleEnum.java
const permissoesPadrao: Record<RoleEnum, PermissaoEnum[]> = {
  PROPRIETARIO: permissoesOrdenadas,
  SOCIO: permissoesOrdenadas,
  ADMINISTRADOR: [
    'DASHBOARD', 'PACIENTES', 'DENTISTAS', 'AGENDAMENTOS', 'PROCEDIMENTOS',
    'ODONTOGRAMA', 'ANAMNESE', 'DOCUMENTOS', 'FUNCIONARIOS', 'ESTOQUE',
    'CONVENIOS', 'AUDITORIA_FINANCEIRA', 'EMITIR_NOTA_FISCAL', 'TABELA_PRECOS', 'USUARIOS_E_PERMISSOES',
  ],
  DENTISTA: [
    'DASHBOARD', 'PACIENTES', 'DENTISTAS', 'AGENDAMENTOS',
    'PROCEDIMENTOS', 'ODONTOGRAMA', 'ANAMNESE', 'DOCUMENTOS',
  ],
  RECEPCIONISTA: ['DASHBOARD', 'PACIENTES', 'AGENDAMENTOS', 'CONVENIOS', 'DOCUMENTOS'],
  FINANCEIRO: ['DASHBOARD', 'AUDITORIA_FINANCEIRA', 'EMITIR_NOTA_FISCAL', 'TABELA_PRECOS'],
  ESTOQUISTA: ['DASHBOARD', 'ESTOQUE'],
  AUXILIAR_CLINICO: [
    'DASHBOARD', 'PACIENTES', 'AGENDAMENTOS', 'PROCEDIMENTOS',
    'ODONTOGRAMA', 'ANAMNESE', 'ESTOQUE',
  ],
};

// Roles disponíveis para CRIAR (proprietário excluído — só existe um)
const rolesCriaveis: RoleEnum[] = [
  'SOCIO', 'ADMINISTRADOR', 'DENTISTA', 'RECEPCIONISTA',
  'FINANCEIRO', 'ESTOQUISTA', 'AUXILIAR_CLINICO',
];

const roleTone: Record<RoleEnum, 'primary' | 'success' | 'warning' | 'neutral' | 'danger'> = {
  PROPRIETARIO: 'primary',
  SOCIO: 'primary',
  ADMINISTRADOR: 'success',
  DENTISTA: 'success',
  RECEPCIONISTA: 'warning',
  FINANCEIRO: 'warning',
  ESTOQUISTA: 'warning',
  AUXILIAR_CLINICO: 'neutral',
};

type StatusUsuario = 'ATIVO' | 'PENDENTE' | 'INATIVO';

const statusUsuario = (u: UsuarioDTO): StatusUsuario => {
  if (!u.ativo) return 'INATIVO';
  return u.statusConta === 'PENDENTE_ATIVACAO' ? 'PENDENTE' : 'ATIVO';
};

const statusBadge: Record<StatusUsuario, { tone: 'success' | 'warning' | 'neutral'; label: string }> = {
  ATIVO: { tone: 'success', label: 'Ativo' },
  PENDENTE: { tone: 'warning', label: 'Pendente de ativação' },
  INATIVO: { tone: 'neutral', label: 'Inativo' },
};

/** Foto do usuário (servidor); enquanto ela chega, círculo neutro; sem foto (fotoAtualizadaEm null), as iniciais. */
const FotoOuIniciais = ({ id, versao, nome, destaque }: { id?: string; versao?: string | null; nome?: string | null; destaque: boolean }) => {
  const fotoQ = useFotoUsuario(id, versao);
  if (fotoQ.data) {
    return <img src={fotoQ.data} alt="" className="w-11 h-11 rounded-full object-cover shrink-0" />;
  }
  if (versao && fotoQ.isPending) {
    return <div className="h-11 w-11 shrink-0 rounded-full bg-bokka-surface-3 motion-safe:animate-pulse" aria-hidden="true" />;
  }
  return (
    <div
      className={cn(
        'w-11 h-11 rounded-full flex items-center justify-center text-white font-bold shrink-0',
        destaque ? 'bg-bokka-primary' : 'bg-bokka-strong',
      )}
      aria-hidden="true"
    >
      {(nome || '?').slice(0, 2).toUpperCase()}
    </div>
  );
};

export const Usuarios = () => {
  const { user: currentUser, logout } = useAuth();
  const [formOpen, setFormOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<UsuarioDTO | null>(null);
  const [confirmarInativar, setConfirmarInativar] = useState<UsuarioDTO | null>(null);

  const usuariosQ = useUsuarios();
  const criarM = useCriarUsuario();
  const atualizarM = useAtualizarUsuario();
  const inativarM = useInativarUsuario();
  const reativarM = useReativarUsuario();
  const reenviarM = useReenviarConvite();
  // Status de sincronização com o Google por usuário. Se a consulta falhar, os indicadores só não aparecem.
  const conexoesQ = useGoogleCalendarConexoes(true, { auxiliar: true });
  const googleStatusQ = useGoogleCalendarStatus({ auxiliar: true });
  const conexaoPorUsuario = useMemo(() => {
    const mapa = new Map<string, ConexaoGoogleCalendar>();
    for (const c of conexoesQ.data ?? []) {
      const atual = mapa.get(c.userId);
      if (!atual || (atual.syncStatus !== 'ATIVO' && c.syncStatus === 'ATIVO')) mapa.set(c.userId, c);
    }
    return mapa;
  }, [conexoesQ.data]);
  const googleConfigurada = googleStatusQ.data?.configurada ?? false;
  const souDono = currentUser?.role === 'PROPRIETARIO' || currentUser?.role === 'SOCIO';

  const users = usuariosQ.data ?? [];

  const stats = useMemo(() => {
    const contar = (s: StatusUsuario) => users.filter((u) => statusUsuario(u) === s).length;
    return {
      total: users.length,
      ativos: contar('ATIVO'),
      pendentes: contar('PENDENTE'),
      inativos: contar('INATIVO'),
    };
  }, [users]);

  const handleReativar = async (u: UsuarioDTO) => {
    try {
      await reativarM.mutateAsync(u.id);
      bokkaToast.success(`${u.name} reativado(a).`);
    } catch (err) {
      bokkaToast.error(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível reativar o usuário. Tente novamente.');
    }
  };

  const handleReenviar = async (u: UsuarioDTO) => {
    try {
      await reenviarM.mutateAsync(u.id);
      bokkaToast.success(`Convite reenviado para ${u.email}.`);
    } catch (err) {
      bokkaToast.error(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível reenviar o convite. Tente novamente.');
    }
  };

  const handleInativar = async () => {
    if (!confirmarInativar) return;
    try {
      await inativarM.mutateAsync(confirmarInativar.id);
      bokkaToast.success(`${confirmarInativar.name} inativado(a).`);
    } catch (err) {
      bokkaToast.error(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível inativar o usuário. Tente novamente.');
    } finally {
      setConfirmarInativar(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-bokka-ink tracking-tight">
            Usuários e permissões
          </h1>
          <p className="text-sm text-bokka-ink-3 mt-1">
            Gerencie os acessos e permissões da equipe.
          </p>
        </div>
        <Button
          icon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setFormInitial(null);
            setFormOpen(true);
          }}
        >
          Novo usuário
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-bokka-surface border border-bokka-border rounded-2xl p-4">
          <p className="text-xs font-semibold text-bokka-ink-3">Total</p>
          <p className="text-2xl font-bold text-bokka-ink mt-1 tabular-nums">{stats.total}</p>
        </div>
        <div className="bg-bokka-surface border border-bokka-border rounded-2xl p-4">
          <p className="text-xs font-semibold text-bokka-ink-3">Ativos</p>
          <p className="text-2xl font-bold text-bokka-success-ink mt-1 tabular-nums">{stats.ativos}</p>
        </div>
        <div className="bg-bokka-surface border border-bokka-border rounded-2xl p-4">
          <p className="text-xs font-semibold text-bokka-ink-3">Pendentes</p>
          <p className="text-2xl font-bold text-bokka-warning-ink mt-1 tabular-nums">{stats.pendentes}</p>
        </div>
        <div className="bg-bokka-surface border border-bokka-border rounded-2xl p-4">
          <p className="text-xs font-semibold text-bokka-ink-3">Inativos</p>
          <p className="text-2xl font-bold text-bokka-ink-3 mt-1 tabular-nums">{stats.inativos}</p>
        </div>
      </div>

      <Card padded={false}>
        {usuariosQ.isLoading ? (
          <div className="p-5 space-y-3">
            <Skeleton className="h-20 w-full" rounded="xl" />
            <Skeleton className="h-20 w-full" rounded="xl" />
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={<Shield className="w-6 h-6" strokeWidth={1.75} />}
            title="Nenhum outro usuário cadastrado"
            description="Cadastre usuários para conceder acesso aos módulos conforme o perfil."
          />
        ) : (
          <div className="divide-y divide-bokka-border">
            {users.map((u) => {
              const isEu = u.id === currentUser?.id;
              const isProprietario = u.role === 'PROPRIETARIO';
              const status = statusUsuario(u);
              // Só proprietário ou sócio altera um sócio, inclusive o convite dele (o backend também exige).
              const socioBloqueado = u.role === 'SOCIO' && !souDono;
              const dicaSocio = 'Somente o proprietário ou sócio pode alterar um sócio';
              return (
                <div
                  key={u.id}
                  className="flex items-center gap-4 px-5 py-4 hover:bg-bokka-surface-3/50 transition-colors"
                >
                  <FotoOuIniciais id={u.id} versao={u.fotoAtualizadaEm} nome={u.name} destaque={isProprietario} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-bokka-ink truncate">
                        {u.name}
                      </span>
                      {isEu && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-bokka-primary-text bg-bokka-primary-soft px-2 py-0.5 rounded-full">
                          Você
                        </span>
                      )}
                      <Badge tone={statusBadge[status].tone} dot>
                        {statusBadge[status].label}
                      </Badge>
                      <Badge tone={roleTone[u.role]}>{roleLabel[u.role]}</Badge>
                      <IndicadorGoogle
                        conexao={conexaoPorUsuario.get(u.id)}
                        temPermissao={u.permissoes.includes('INTEGRACAO_GOOGLE_CALENDAR')}
                        configurada={googleConfigurada}
                        carregado={conexoesQ.isSuccess}
                      />
                    </div>
                    <p className="text-xs text-bokka-ink-3 mt-1 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      <span className="truncate" title={u.email}>
                        {u.email}
                      </span>
                    </p>
                    <p className="text-[11px] text-bokka-ink-3 mt-1">
                      {u.permissoes.length} {u.permissoes.length === 1 ? 'permissão' : 'permissões'}
                    </p>
                    {status === 'PENDENTE' && !socioBloqueado && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="mt-2"
                        icon={<Send className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />}
                        loading={reenviarM.isPending && reenviarM.variables === u.id}
                        disabled={reenviarM.isPending}
                        onClick={() => handleReenviar(u)}
                        aria-label={`Reenviar convite para ${u.name}`}
                      >
                        Reenviar convite
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setFormInitial(u);
                        setFormOpen(true);
                      }}
                      disabled={(isProprietario && !isEu) || socioBloqueado}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-primary-soft hover:text-bokka-primary-text transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      title={
                        isProprietario && !isEu
                          ? 'Somente o proprietário pode editar seus próprios dados'
                          : socioBloqueado
                            ? dicaSocio
                            : 'Editar'
                      }
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                    {u.ativo ? (
                      <button
                        type="button"
                        onClick={() => setConfirmarInativar(u)}
                        disabled={isProprietario || isEu || socioBloqueado}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        title={
                          isProprietario
                            ? 'Proprietário não pode ser inativado'
                            : isEu
                              ? 'Você não pode se inativar'
                              : socioBloqueado
                                ? dicaSocio
                                : 'Inativar'
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleReativar(u)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-success-soft hover:text-bokka-success-ink transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        disabled={socioBloqueado}
                        title={socioBloqueado ? dicaSocio : 'Reativar'}
                      >
                        <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setFormInitial(null);
        }}
        title={formInitial ? `Editar ${formInitial.name}` : 'Novo usuário'}
        subtitle={
          !formInitial
            ? 'Informe os dados, o cargo e as permissões de acesso.'
            : formInitial.statusConta === 'PENDENTE_ATIVACAO'
              ? 'Ajuste cargo e permissões. A senha será definida pelo usuário no link de convite.'
              : 'Ajuste cargo, permissões ou redefina a senha.'
        }
        size="xl"
      >
        {formOpen && (
          <UsuarioForm
            initial={formInitial}
            onCancel={() => {
              setFormOpen(false);
              setFormInitial(null);
            }}
            onSubmit={async (payload, id, vinculo) => {
              if (id) {
                // Trocar a própria senha por aqui encerra todas as sessões, inclusive esta (sem token novo)
                const encerraSessao = id === currentUser?.id && !!payload.novaSenha;
                await atualizarM.mutateAsync({ id, payload: { ...payload, ...vinculo }, encerraSessao });
                if (encerraSessao) {
                  bokkaToast.success('Senha alterada. Entre novamente com a nova senha.');
                  logout();
                  return;
                }
                // Trocar o e-mail de quem está pendente cancela o convite antigo e dispara outro para o novo endereço.
                const novoConvite =
                  formInitial?.ativo &&
                  formInitial.statusConta === 'PENDENTE_ATIVACAO' &&
                  normalizeEmail(formInitial.email) !== payload.email;
                bokkaToast.success(
                  novoConvite ? `Usuário atualizado. Enviamos um novo convite para ${payload.email}.` : 'Usuário atualizado.',
                );
              } else {
                await criarM.mutateAsync({
                  name: payload.name,
                  email: payload.email,
                  role: payload.role,
                  permissoes: payload.permissoes,
                  escopoGoogleCalendar: payload.escopoGoogleCalendar,
                  ...vinculo,
                });
                bokkaToast.success(`Usuário criado. Enviamos o convite para ${payload.email}.`);
              }
              setFormOpen(false);
              setFormInitial(null);
            }}
          />
        )}
      </Modal>

      <ConfirmModal
        open={!!confirmarInativar}
        onClose={() => setConfirmarInativar(null)}
        onConfirm={handleInativar}
        title="Inativar usuário"
        message={`${confirmarInativar?.name} perderá o acesso ao sistema. O cadastro pode ser reativado posteriormente.`}
        confirmLabel="Inativar"
        danger
      />
    </div>
  );
};

/** Indicador pequeno do status de sincronização com o Google Calendar ao lado do usuário. */
const IndicadorGoogle = ({
  conexao,
  temPermissao,
  configurada,
  carregado,
}: {
  conexao?: ConexaoGoogleCalendar;
  temPermissao: boolean;
  configurada: boolean;
  carregado: boolean;
}) => {
  if (!carregado) return null;
  if (conexao) {
    const st = SYNC_STATUS[conexao.syncStatus] ?? SYNC_STATUS.ERRO_AUTENTICACAO;
    const escopo = ESCOPO[conexao.escopo]?.titulo ?? conexao.escopo;
    return (
      <span title={`${escopo}${conexao.googleEmail ? ` · ${conexao.googleEmail}` : ''}. ${explicacaoSync(conexao, true)}`}>
        <Badge tone={st.tom} dot>
          <Calendar className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
          Google: {st.curto}
        </Badge>
      </span>
    );
  }
  // Sem conexão: só vale lembrar quando o usuário pode conectar e o ambiente já está configurado.
  if (!temPermissao || !configurada) return null;
  return (
    <span title="Tem permissão para o Google Agenda, mas ainda não conectou.">
      <Badge tone="neutral">
        <Calendar className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
        Google: não conectado
      </Badge>
    </span>
  );
};

// ============ Formulário ============

interface FormPayload {
  name: string;
  email: string;
  role: RoleEnum;
  permissoes: PermissaoEnum[];
  /** Só vai no payload quando quem edita é proprietário/sócio (os outros não podem mudar; omitir mantém o atual). */
  escopoGoogleCalendar?: EscopoGoogleCalendar;
  novaSenha?: string;
}

/** O cadastro escolhido, como o backend espera: ausente mantém o atual, vazio remove. A tela usa no máximo um dos dois. */
type VinculoPayload = Pick<CriarUsuarioPayload, 'funcionarioId' | 'dentistaId'>;

/** Opção que representa o vínculo que o usuário já tem (não vem em /vinculos). */
const VINCULO_ATUAL = 'ATUAL';

const UsuarioForm = ({
  initial,
  onSubmit,
  onCancel,
}: {
  initial: UsuarioDTO | null;
  onSubmit: (payload: FormPayload, id?: string, vinculo?: VinculoPayload) => Promise<void>;
  onCancel: () => void;
}) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [role, setRole] = useState<RoleEnum>(initial?.role ?? 'DENTISTA');
  const [permissoes, setPermissoes] = useState<Set<PermissaoEnum>>(
    () => new Set(initial?.permissoes ?? permissoesPadrao[initial?.role ?? 'DENTISTA']),
  );
  const { user: atual, hasPermissao } = useAuth();
  // Só proprietário e sócio concedem a integração com o Google (o backend também exige).
  const ehDono = atual?.role === 'PROPRIETARIO' || atual?.role === 'SOCIO';
  const [escopo, setEscopo] = useState<EscopoGoogleCalendar>(initial?.escopoGoogleCalendar ?? 'SOMENTE_PROPRIO');
  const [novaSenha, setNovaSenha] = useState('');
  const [customizando, setCustomizando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Só proprietário e sócio dão o cargo de sócio (o backend também exige). Quem já é sócio mantém a opção ao ser editado.
  const editandoProprietario = initial?.role === 'PROPRIETARIO';
  const rolesVisiveis: RoleEnum[] = editandoProprietario
    ? ['PROPRIETARIO']
    : rolesCriaveis.filter((r) => r !== 'SOCIO' || ehDono || initial?.role === 'SOCIO');
  const roleOptions = rolesVisiveis.map((r) => ({ value: r, label: roleLabel[r] }));

  // Quem ainda não ativou a conta cria a própria senha pelo convite: ninguém define por ela.
  const podeRedefinirSenha = !!initial && initial.statusConta !== 'PENDENTE_ATIVACAO';

  // Vínculo com o cadastro. O atual vem só como id: o nome sai da ficha, se quem edita pode vê-la.
  const funcionarioAtualId = initial?.funcionarioId || undefined;
  const dentistaAtualId = initial?.dentistaId || undefined;
  const temVinculo = !!funcionarioAtualId || !!dentistaAtualId;
  const funcionarioQ = useFuncionario(hasPermissao('FUNCIONARIOS') ? funcionarioAtualId : undefined, { auxiliar: true });
  const dentistaQ = useDentista(hasPermissao('DENTISTAS') ? dentistaAtualId : undefined, { auxiliar: true });
  // A ficha de um cadastro inativo (ou removido) responde 404.
  const rotuloAtual = (tipo: string, cadastro: { nomeCompleto: string } | undefined, erro: unknown) =>
    `${cadastro?.nomeCompleto ?? (erro instanceof ApiError && erro.status === 404 ? 'Cadastro inativo' : 'Cadastro atual')} (${tipo})`;
  const rotuloVinculoAtual = [
    funcionarioAtualId && rotuloAtual('funcionário', funcionarioQ.data, funcionarioQ.error),
    dentistaAtualId && rotuloAtual('dentista', dentistaQ.data, dentistaQ.error),
  ]
    .filter(Boolean)
    .join(' e ');

  // Quem não é dono não muda o próprio vínculo nem o dentista de quem usa o Google Agenda (o backend também exige).
  const dentistaTravado =
    !ehDono &&
    (permissoes.has('INTEGRACAO_GOOGLE_CALENDAR') || !!initial?.permissoes.includes('INTEGRACAO_GOOGLE_CALENDAR'));
  const motivoVinculoTravado =
    !ehDono && !!initial && initial.id === atual?.id
      ? 'Somente o proprietário ou sócio pode alterar o próprio vínculo.'
      : dentistaTravado && dentistaAtualId
        ? 'Somente o proprietário ou sócio pode alterar o dentista de quem usa o Google Agenda.'
        : null;

  const vinculosQ = useVinculosUsuario();
  const vinculoInicial = temVinculo ? VINCULO_ATUAL : '';
  const [vinculoEscolhido, setVinculoEscolhido] = useState(vinculoInicial);
  const vinculos = (vinculosQ.data ?? []).filter(
    (v) =>
      v.id !== funcionarioAtualId && v.id !== dentistaAtualId && !(dentistaTravado && v.tipo === 'DENTISTA'),
  );
  const vinculoOptions = [
    { value: '', label: vinculosQ.isLoading && !temVinculo ? 'Carregando...' : 'Nenhum' },
    ...(temVinculo ? [{ value: VINCULO_ATUAL, label: rotuloVinculoAtual }] : []),
    ...vinculos.map((v) => ({
      value: v.id,
      label: `${v.nome} (${v.tipo === 'DENTISTA' ? 'dentista' : 'funcionário'})`,
    })),
  ];
  // Se o escolhido saiu da lista (outra pessoa o usou), volta ao que já valia: o campo mostra o que será salvo.
  const vinculoId = vinculoOptions.some((o) => o.value === vinculoEscolhido) ? vinculoEscolhido : vinculoInicial;
  const dicaVinculoLivre = editandoProprietario
    ? undefined // o cadastro inativo não barra o proprietário
    : 'Ao inativar o cadastro vinculado, o acesso deste usuário ao sistema também é bloqueado.';
  const vinculoDica =
    motivoVinculoTravado ??
    (vinculosQ.isError
      ? initial
        ? 'Não foi possível carregar a lista. Você pode salvar sem mudar o vínculo.'
        : 'Não foi possível carregar a lista. Você pode criar o usuário sem vínculo.'
      : vinculosQ.isSuccess && vinculoOptions.length === 1
        ? 'Nenhum funcionário ou dentista ativo disponível para vínculo.'
        : dicaVinculoLivre);

  const montarVinculo = (): VinculoPayload | undefined => {
    if (vinculoId === VINCULO_ATUAL || motivoVinculoTravado) return undefined;
    const escolhido = vinculos.find((v) => v.id === vinculoId);
    const novo: VinculoPayload = escolhido
      ? escolhido.tipo === 'DENTISTA'
        ? { dentistaId: escolhido.id }
        : { funcionarioId: escolhido.id }
      : {};
    // Na troca ou remoção, o que existia sai explicitamente; sem vínculo anterior não há o que limpar.
    return {
      ...(funcionarioAtualId && { funcionarioId: '' }),
      ...(dentistaAtualId && { dentistaId: '' }),
      ...novo,
    };
  };

  const togglePermissao = (p: PermissaoEnum) => {
    setCustomizando(true);
    setPermissoes((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  };

  const trocarRole = (r: RoleEnum) => {
    setRole(r);
    // Ao trocar o role, reseta pra permissões padrão se ainda não customizou.
    if (!customizando) {
      setPermissoes(new Set(permissoesPadrao[r]));
    }
  };

  const resetarParaPadrao = () => {
    setPermissoes(new Set(permissoesPadrao[role]));
    setCustomizando(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(
        {
          name: name.trim(),
          email: normalizeEmail(email),
          role,
          permissoes: Array.from(permissoes),
          escopoGoogleCalendar: ehDono ? escopo : undefined,
          novaSenha: podeRedefinirSenha && novaSenha ? novaSenha : undefined,
        },
        initial?.id,
        montarVinculo(),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível salvar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2">
          {error}
        </div>
      )}

      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">Identificação</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Nome completo"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            containerClassName="sm:col-span-2"
          />
          <Input
            label="E-mail"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            hint={
              initial && !podeRedefinirSenha
                ? 'Ao alterar o e-mail, o convite anterior é cancelado e um novo é enviado.'
                : undefined
            }
          />
          {podeRedefinirSenha && (
            <Input
              label="Nova senha (opcional)"
              type="password"
              minLength={6}
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              placeholder="Deixe em branco para manter"
              leadingIcon={<KeyRound className="w-4 h-4" strokeWidth={1.75} />}
            />
          )}
          <Select
            label="Vincular a funcionário ou dentista (opcional)"
            value={vinculoId}
            onChange={(e) => setVinculoEscolhido(e.target.value)}
            disabled={!!motivoVinculoTravado || vinculoOptions.length === 1}
            options={vinculoOptions}
            hint={vinculoDica}
            containerClassName={cn(podeRedefinirSenha && 'sm:col-span-2')}
          />
        </div>
        {!initial && (
          <p className="mt-4 flex items-start gap-2 rounded-lg bg-bokka-primary-soft px-3 py-2 text-sm text-bokka-ink-2">
            <Mail className="w-4 h-4 mt-0.5 shrink-0 text-bokka-primary-text" strokeWidth={1.75} aria-hidden="true" />
            O colaborador receberá um convite por e-mail para cadastrar a própria senha.
          </p>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-bokka-ink">Cargo</h3>
        </div>
        <Select
          label="Cargo do usuário"
          required
          value={role}
          onChange={(e) => trocarRole(e.target.value as RoleEnum)}
          options={roleOptions}
          disabled={editandoProprietario}
          hint={roleDescricao[role]}
        />
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-bokka-ink">Permissões</h3>
            <p className="text-xs text-bokka-ink-3 mt-0.5">
              {customizando
                ? 'Permissões personalizadas para este usuário.'
                : 'Permissões padrão deste cargo.'}
            </p>
          </div>
          {customizando && (
            <button
              type="button"
              onClick={resetarParaPadrao}
              className="text-xs font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover"
            >
              Voltar ao padrão
            </button>
          )}
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {permissoesOrdenadas.map((p) => {
            const enabled = permissoes.has(p);
            const bloqueada = p === 'INTEGRACAO_GOOGLE_CALENDAR' && !ehDono && !enabled;
            return (
              <li key={p}>
                <button
                  type="button"
                  onClick={() => togglePermissao(p)}
                  disabled={bloqueada}
                  aria-pressed={enabled}
                  title={bloqueada ? 'Somente o proprietário ou sócio pode conceder esta integração.' : undefined}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2 rounded-lg border text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
                    enabled
                      ? 'bg-bokka-primary-soft border-bokka-primary/30 text-bokka-ink'
                      : 'bg-bokka-surface border-bokka-border text-bokka-ink-3 hover:border-bokka-border-strong',
                  )}
                >
                  <span
                    className={cn(
                      'w-5 h-5 rounded-md flex items-center justify-center shrink-0',
                      enabled
                        ? 'bg-bokka-primary text-white'
                        : 'bg-bokka-surface-3 text-bokka-ink-3',
                    )}
                  >
                    {enabled ? (
                      <Check className="w-3 h-3" strokeWidth={3} />
                    ) : (
                      <X className="w-3 h-3" strokeWidth={2} />
                    )}
                  </span>
                  <span className="text-sm font-medium truncate">{permissaoLabel[p]}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {permissoes.has('INTEGRACAO_GOOGLE_CALENDAR') && (
          <div className="mt-3 space-y-2">
            <fieldset disabled={!ehDono} aria-describedby="escopo-google-dica">
              <legend className="text-xs font-semibold text-bokka-ink mb-1.5">Google Agenda: quais consultas enviar</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {(Object.keys(ESCOPO) as EscopoGoogleCalendar[]).map((e) => {
                  const ativo = e === escopo;
                  return (
                    <label
                      key={e}
                      title={!ehDono ? 'Somente o proprietário ou sócio pode alterar quais consultas vão para o Google Agenda.' : undefined}
                      className={cn(
                        'flex items-start gap-3 rounded-lg border px-3 py-2 transition-colors',
                        ehDono ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
                        ativo
                          ? 'bg-bokka-primary-soft border-bokka-primary/30'
                          : 'bg-bokka-surface border-bokka-border hover:border-bokka-border-strong',
                      )}
                    >
                      <input
                        type="radio"
                        name="escopo-google-calendar"
                        value={e}
                        checked={ativo}
                        onChange={() => setEscopo(e)}
                        className="mt-1 accent-[var(--color-bokka-primary)]"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-bokka-ink">{ESCOPO[e].titulo}</span>
                        <span className="block text-xs text-bokka-ink-3 mt-0.5">{ESCOPO[e].descricao}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <p id="escopo-google-dica" className="text-xs text-bokka-ink-3">
              Este usuário poderá sincronizar{' '}
              {escopo === 'TODOS_DA_CLINICA'
                ? 'todas as consultas da clínica'
                : 'as consultas do dentista vinculado a ele'}{' '}
              (com o nome dos pacientes) na própria conta do Google Agenda. A conexão é feita em Configurações. Ao
              retirar a permissão, a sincronização é pausada e os eventos já criados permanecem no Google.
            </p>
          </div>
        )}
      </section>

      <div className="flex justify-end gap-3 pt-4 border-t border-bokka-border -mx-6 px-6">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={submitting}>
          {initial ? 'Salvar alterações' : 'Criar e enviar convite'}
        </Button>
      </div>
    </form>
  );
};

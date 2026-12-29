import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, Calendar, CalendarCheck, Info, Lock, LogOut, RefreshCw, X } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { ConfirmModal } from '../ui/Modal';
import { bokkaToast } from '../ui/Toast';
import {
  useDesconectarGoogleCalendar,
  useGoogleCalendarAuthUrl,
  useGoogleCalendarStatus,
  useSincronizarGoogleCalendar,
} from '../../services/googleCalendarService';
import { ApiError } from '../../lib/api';
import { ehForaDoPlano } from '../../lib/assinatura';
import { AvisoForaDoPlano } from '../AvisoForaDoPlano';
import { useRecursoForaDoPlano } from '../../services/assinaturaService';
import {
  ATUALIZACAO_AUTOMATICA,
  SYNC_STATUS,
  assinarContaTrocada,
  chaveContaTrocada,
  gravarContaTrocada,
  lerContaTrocada,
  semAcessoAoGoogle,
  escoposGoogle,
  explicacaoSync,
  formatarUltimaSincronizacao,
  mensagemBloqueioGoogle,
  urlDeAutorizacaoSegura,
} from '../../lib/googleCalendar';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';
import type { ConexaoGoogleCalendar } from '../../types';
import { Recolhivel } from './Recolhivel';

/**
 * Card do Google Calendar em Configurações. Estados: carregando, erro ao consultar, conectado (qualquer status de
 * sincronização), sem permissão, integração ainda não configurada no ambiente, e o fluxo de conectar (um tipo
 * direto, ou a escolha entre vários).
 */
export const GoogleCalendarCard = () => {
  const t = useTermoClinica();
  const statusQ = useGoogleCalendarStatus();
  const status = statusQ.data;
  // O status responde 200 mesmo fora do plano (para ver e desconectar uma conexão antiga): o plano é checado aqui
  const foraDoPlano = useRecursoForaDoPlano('googleAgenda');

  return (
    <Card>
      <div className="flex items-start gap-4">
        <span className="w-11 h-11 rounded-xl bg-bokka-surface-2 border border-bokka-border text-bokka-primary-text flex items-center justify-center shrink-0">
          <Calendar className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-semibold text-bokka-ink">Google Agenda</h2>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-bokka-primary-soft text-bokka-primary-text">
              Agenda
            </span>
          </div>
          <p className="text-xs text-bokka-ink-3 mt-1">
            Sincronize os agendamentos com o Google Agenda.
          </p>
        </div>
      </div>

      {/* text-sm aqui: o reset global `button { font: inherit }` faz os botões herdarem o tamanho do contêiner. */}
      <div className="mt-4 text-sm">
        <AvisoContaTrocada />
        {statusQ.isLoading ? (
          <div className="space-y-2" aria-busy="true" aria-label="Carregando a integração">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-10 w-full" rounded="xl" />
          </div>
        ) : statusQ.isError || !status ? (
          <div role="alert" className="rounded-xl border border-bokka-danger/30 bg-bokka-danger-soft p-4 text-sm">
            <p className="text-bokka-danger-ink">
              Não foi possível consultar o Google Agenda agora.
              {statusQ.error instanceof ApiError && statusQ.error.status !== 0 ? '' : ' Verifique a conexão.'}
            </p>
            <Button
              size="sm"
              variant="secondary"
              className="mt-3"
              icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
              onClick={() => void statusQ.refetch()}
              loading={statusQ.isFetching}
            >
              Tentar novamente
            </Button>
          </div>
        ) : status.conexao ? (
          <ConexaoAtual
            conexao={status.conexao}
            podeReconectar={status.configurada && status.podeConectar === true}
          />
        ) : !status.permitido || status.motivoBloqueio === 'SEM_PERMISSAO' ? (
          <Aviso icone={<Lock className="w-4 h-4" strokeWidth={2} aria-hidden="true" />}>
            Seu usuário não tem a permissão da integração com o Google Agenda. Peça ao proprietário {t.doTermo} para
            liberar em Usuários e permissões.
          </Aviso>
        ) : foraDoPlano ? (
          <AvisoForaDoPlano compacto mensagem={foraDoPlano} />
        ) : !status.configurada ? (
          <Aviso icone={<Info className="w-4 h-4" strokeWidth={2} aria-hidden="true" />}>
            A conexão com o Google Agenda ainda não está disponível.
          </Aviso>
        ) : status.podeConectar === false ? (
          <Aviso icone={<Info className="w-4 h-4" strokeWidth={2} aria-hidden="true" />}>
            {status.motivoBloqueio
              ? mensagemBloqueioGoogle(t)[status.motivoBloqueio]
              : 'Não é possível conectar o Google Agenda para o seu usuário agora.'}
          </Aviso>
        ) : (
          <Conectar />
        )}
      </div>
    </Card>
  );
};

const Aviso = ({ icone, children }: { icone: ReactNode; children: ReactNode }) => (
  <div className="rounded-xl border border-bokka-border bg-bokka-surface-2 p-4 flex gap-3 text-sm text-bokka-ink-2 leading-relaxed">
    <span className="mt-0.5 shrink-0 text-bokka-ink-3">{icone}</span>
    <p>{children}</p>
  </div>
);

/** A conta anterior continua com os eventos, e o Bokka não os alcança mais. Fica até a pessoa fechar. */
const AvisoContaTrocada = () => {
  const { user } = useAuth();
  const chave = chaveContaTrocada(user?.email, user?.clinicaId);
  const mostrar = useSyncExternalStore(assinarContaTrocada, () => lerContaTrocada(chave));
  if (!mostrar) return null;
  return (
    <div role="alert" className="mb-4 flex gap-3 rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft p-4 text-bokka-warning-ink leading-relaxed">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <p className="min-w-0 flex-1">
        Você conectou outra conta Google. Os eventos já enviados, com nomes de pacientes, continuam na agenda da conta
        anterior, e o Bokka não consegue mais retirá-los. Apague-os manualmente por lá.
      </p>
      <button
        type="button"
        onClick={() => gravarContaTrocada(chave, false)}
        aria-label="Fechar aviso"
        className="-mr-1 -mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-bokka-warning/15"
      >
        <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
};

const CHAVE_COMO_FUNCIONA = 'bokka:gc-como-funciona-visto';

/** Bloco recolhível: aberto na primeira vez que a pessoa vê o card, recolhido depois (conveniência por navegador). */
const ComoFunciona = () => {
  const t = useTermoClinica();
  const [abertoInicial] = useState(() => {
    try {
      return localStorage.getItem(CHAVE_COMO_FUNCIONA) === null;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_COMO_FUNCIONA, '1');
    } catch {
      // Sem armazenamento (janela privada): o bloco só abre de novo na próxima visita.
    }
  }, []);

  return (
    <Recolhivel titulo="Como funciona" abertoInicial={abertoInicial}>
      <div className="space-y-2 text-xs text-bokka-ink-2 leading-relaxed">
        <p>
          <strong className="font-semibold text-bokka-ink">Do Bokka para o Google:</strong> cada consulta vira um
          evento com o nome do paciente, o procedimento, o dentista e um link para o prontuário (o link exige login no
          Bokka). As observações do agendamento nunca são enviadas.
        </p>
        <p>
          <strong className="font-semibold text-bokka-ink">Do Google para o Bokka:</strong> se você mudar o horário de
          um evento, o Bokka atualiza a consulta, desde que o dentista esteja livre. Se não estiver, vale o horário do
          Bokka e o evento volta ao horário certo. Isso acontece por atualização automática, sem você fazer nada.
          Excluir um evento no Google não cancela a consulta no Bokka.
        </p>
        <p>Para marcar, remarcar ou cancelar, use o Bokka. O Google serve para conferir e para ajustar horários.</p>
        <p>
          <strong className="font-semibold text-bokka-ink">Privacidade:</strong> os eventos levam o nome completo do
          paciente e o procedimento, que são dados de saúde (LGPD, art. 11). Ao conectar, esses dados passam a ficar
          também na conta Google escolhida, sob as regras e a segurança do Google. Conecte só contas que sigam o sigilo{' '}
          {t.doTermo}, com verificação em duas etapas, e não compartilhe essa agenda com quem não deve ver os
          pacientes.
        </p>
        {/* Vale enquanto o código gravar na agenda principal ("primary"); apagar se for adotado o calendário dedicado. */}
        <p>
          Na tela de permissão, o Google vai dizer "ver e editar eventos em todas as suas agendas". É assim que o
          Google descreve essa permissão; o Bokka só altera os eventos que ele mesmo criou.
        </p>
      </div>
    </Recolhivel>
  );
};

/** Leva ao Google para conectar ou reconectar (o backend decide pela conexão que já existe). */
const useIrParaGoogle = () => {
  const authUrlM = useGoogleCalendarAuthUrl();
  const statusQ = useGoogleCalendarStatus();
  const [erro, setErro] = useState<string | null>(null);
  const [foraDoPlano, setForaDoPlano] = useState<string | null>(null);

  const conectar = async () => {
    setErro(null);
    setForaDoPlano(null);
    try {
      const { url } = await authUrlM.mutateAsync();
      if (!urlDeAutorizacaoSegura(url)) {
        setErro('Por segurança, não abrimos a conexão com o Google. Avise o suporte.');
        return;
      }
      // Redirect de navegador inteiro: o Google devolve para o backend, que volta para /configuracoes.
      window.location.assign(url);
    } catch (err) {
      // Plano sem Google Agenda (Start): aviso de upgrade no lugar do erro
      if (ehForaDoPlano(err)) {
        setForaDoPlano(err.friendlyMessage());
        return;
      }
      setErro(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível iniciar a conexão.');
      // 409 e 403 indicam que o estado mudou desde a última consulta.
      if (err instanceof ApiError && (err.status === 409 || err.status === 403)) void statusQ.refetch();
    }
  };

  const avisos = (
    <>
      {foraDoPlano && <AvisoForaDoPlano compacto mensagem={foraDoPlano} />}
      {erro && (
        <p role="alert" className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2">
          {erro}
        </p>
      )}
    </>
  );

  return { conectar, indo: authUrlM.isPending, avisos };
};

/** Sem escolha de agenda: o escopo já vem definido pelo proprietário em Usuários & Permissões. */
const Conectar = () => {
  const { conectar, indo, avisos } = useIrParaGoogle();

  return (
    <div className="space-y-4">
      <ComoFunciona />
      {avisos}

      <Button
        onClick={() => void conectar()}
        loading={indo}
        icon={<CalendarCheck className="w-4 h-4" aria-hidden="true" />}
      >
        Conectar com o Google
      </Button>
    </div>
  );
};

const ESPERA_MINIMA_MS = 8_000;
const ESPERA_MAXIMA_MS = 90_000;
const INTERVALO_MS = 1_500;
const MSG_FALHA_SINCRONIZAR = 'Não foi possível sincronizar no momento. Tente novamente em instantes.';

const pausa = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Sincronização manual: POST (202) e depois polling do status até `sincronizando` voltar a false. Termina quando viu a
 * sincronização rodar, quando `ultimaSincronizacaoEm` mudou, ou depois de uma espera mínima (caso rápida demais para
 * ser vista). `ultimaSincronizacaoFalhou` decide entre o toast de sucesso e o de erro.
 */
const useSincronizarAgora = (conexao: ConexaoGoogleCalendar) => {
  const sincronizarM = useSincronizarGoogleCalendar();
  const statusQ = useGoogleCalendarStatus();
  const [acompanhando, setAcompanhando] = useState(false);
  const montado = useRef(true);
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const acompanhar = async (baseline: string | null | undefined) => {
    const inicio = Date.now();
    let viu = false;
    while (montado.current && Date.now() - inicio < ESPERA_MAXIMA_MS) {
      await pausa(INTERVALO_MS);
      const { data } = await statusQ.refetch();
      const c = data?.conexao;
      if (!c) return; // desconectou no meio do caminho
      if (c.sincronizando) {
        viu = true;
        continue;
      }
      if (viu || c.ultimaSincronizacaoEm !== baseline || Date.now() - inicio >= ESPERA_MINIMA_MS) {
        if (c.ultimaSincronizacaoFalhou) bokkaToast.error(MSG_FALHA_SINCRONIZAR);
        else bokkaToast.success('Sincronização concluída.');
        return;
      }
    }
    if (montado.current) bokkaToast.error('A sincronização excedeu o tempo esperado. Verifique a situação em instantes.');
  };

  const sincronizar = async () => {
    const baseline = conexao.ultimaSincronizacaoEm;
    try {
      // 202 com jaEmAndamento=true (já havia uma rodando) também é sucesso.
      await sincronizarM.mutateAsync();
    } catch (err) {
      const estadoMudou = err instanceof ApiError && (err.status === 404 || err.status === 409);
      // Fora do plano, a mensagem do backend já diz qual plano inclui o recurso
      bokkaToast.error(estadoMudou || ehForaDoPlano(err) ? err.friendlyMessage() : MSG_FALHA_SINCRONIZAR);
      if (estadoMudou) void statusQ.refetch();
      return;
    }
    setAcompanhando(true);
    try {
      await acompanhar(baseline);
    } finally {
      if (montado.current) setAcompanhando(false);
    }
  };

  return { sincronizar, emAndamento: sincronizarM.isPending || acompanhando || conexao.sincronizando === true };
};

const ConexaoAtual = ({ conexao, podeReconectar }: { conexao: ConexaoGoogleCalendar; podeReconectar: boolean }) => {
  const google = useIrParaGoogle();
  const desconectarM = useDesconectarGoogleCalendar();
  const { sincronizar, emAndamento } = useSincronizarAgora(conexao);
  const [confirmar, setConfirmar] = useState(false);
  const st = SYNC_STATUS[conexao.syncStatus] ?? SYNC_STATUS.ERRO_AUTENTICACAO;
  const t = useTermoClinica();
  const escopo = escoposGoogle(t)[conexao.escopo];
  const ativo = conexao.syncStatus === 'ATIVO';
  const ultima = formatarUltimaSincronizacao(conexao.ultimaSincronizacaoEm);
  const reconectar = !ativo && podeReconectar;
  const semAcesso = semAcessoAoGoogle(conexao.syncStatus);

  const desconectar = async () => {
    try {
      await desconectarM.mutateAsync();
      bokkaToast.success(
        semAcesso
          ? 'Google Agenda desconectado. Os eventos permanecem na agenda do Google. Apague-os por lá.'
          : 'Google Agenda desconectado. Os eventos do Bokka estão sendo removidos da sua agenda do Google.',
      );
    } catch (err) {
      bokkaToast.error(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível desconectar.');
    } finally {
      setConfirmar(false);
    }
  };

  return (
    <div className="rounded-xl border border-bokka-border bg-bokka-surface-2 p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={st.tom} dot>
          {st.rotulo}
        </Badge>
        <span className="text-sm font-semibold text-bokka-ink">{escopo?.titulo ?? conexao.escopo}</span>
      </div>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
        <dt className="text-bokka-ink-3">Conta Google</dt>
        <dd className="font-medium text-bokka-ink break-all">{conexao.googleEmail ?? 'Não informada'}</dd>
        {ativo && (
          <>
            <dt className="text-bokka-ink-3">Atualização automática</dt>
            <dd className="text-bokka-ink-2">
              {conexao.webhookAtivo ? ATUALIZACAO_AUTOMATICA.ativa : ATUALIZACAO_AUTOMATICA.desligada}
            </dd>
            <dt className="text-bokka-ink-3">Última sincronização</dt>
            <dd className="text-bokka-ink-2" title={ultima.completo}>
              {ultima.texto}
            </dd>
          </>
        )}
      </dl>
      <p className="text-xs text-bokka-ink-2 leading-relaxed">{explicacaoSync(conexao)}</p>
      {ativo && conexao.ultimaSincronizacaoFalhou && !emAndamento && (
        <p role="status" className="text-xs text-bokka-warning-ink leading-relaxed">
          Falha na última sincronização. Selecione Sincronizar agora para tentar novamente.
        </p>
      )}
      {reconectar && (
        <p className="text-xs text-bokka-ink-2 leading-relaxed">
          Ao reconectar, use a mesma conta Google
          {conexao.googleEmail ? <> (<span className="break-all">{conexao.googleEmail}</span>)</> : null}. Com outra
          conta, os eventos já enviados ficam na agenda anterior.
        </p>
      )}
      {!ativo && google.avisos}
      <div className="flex flex-wrap gap-2">
        {reconectar && (
          <Button
            size="sm"
            icon={<CalendarCheck className="w-4 h-4" aria-hidden="true" />}
            onClick={() => void google.conectar()}
            loading={google.indo}
          >
            Reconectar
          </Button>
        )}
        {ativo && (
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className={cn('w-4 h-4', emAndamento && 'animate-spin')} aria-hidden="true" />}
            onClick={() => void sincronizar()}
            disabled={emAndamento}
            aria-busy={emAndamento}
            title="Envia as consultas para o Google e busca as mudanças de horário feitas lá."
          >
            {emAndamento ? 'Sincronizando…' : 'Sincronizar agora'}
          </Button>
        )}
        <Button
          variant="secondary"
          size="sm"
          icon={<LogOut className="w-4 h-4" aria-hidden="true" />}
          onClick={() => setConfirmar(true)}
        >
          Desconectar
        </Button>
      </div>
      <ConfirmModal
        open={confirmar}
        onClose={() => setConfirmar(false)}
        onConfirm={() => void desconectar()}
        title="Desconectar o Google Agenda?"
        message={
          semAcesso
            ? `O Bokka não tem acesso a esta agenda. Os eventos que ele criou, com nomes de pacientes, permanecem no Google e precisam ser apagados por lá.${
                podeReconectar ? ' Para que o Bokka possa retirá-los, reconecte com a mesma conta antes de desconectar.' : ''
              }`
            : 'O Bokka deixa de enviar e receber consultas e remove da sua agenda do Google os eventos que ele criou. Seus outros eventos não são alterados. A remoção pode levar alguns instantes. É possível reconectar a qualquer momento.'
        }
        confirmLabel={semAcesso ? 'Desconectar' : 'Desconectar e remover eventos'}
        danger
        loading={desconectarM.isPending}
      />
    </div>
  );
};

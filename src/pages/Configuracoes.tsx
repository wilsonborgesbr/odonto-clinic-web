import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Calendar,
  Wallet,
  CreditCard,
  Building2,
  Tags,
  Plug,
  FileText,
} from 'lucide-react';
import { Card, CardHeader } from '../components/ui/Card';
import { bokkaToast } from '../components/ui/Toast';
import { AsaasFinanceiroCard } from '../components/integracoes/AsaasFinanceiroCard';
import { AsaasFiscalCard } from '../components/integracoes/AsaasFiscalCard';
import { GoogleCalendarCard } from '../components/integracoes/GoogleCalendarCard';
import { TabelaParticularCard } from '../components/configuracoes/TabelaParticularCard';
import { DadosClinicaCard } from '../components/configuracoes/DadosClinicaCard';
import { OrcamentosCard } from '../components/configuracoes/OrcamentosCard';
import { useAuth } from '../context/AuthContext';
import { Abas, type ItemAba } from '../components/ui/Abas';
import { useTermoClinica, useTermoClinicaPronto } from '../hooks/useTermoClinica';
import { googleCalendarKeys } from '../services/googleCalendarService';
import { chaveContaTrocada, gravarContaTrocada, mensagemRetornoGoogle } from '../lib/googleCalendar';
import { cn } from '../lib/utils';

type Prefs = {
  notifyPagamentos: boolean;
  notifyAgendamentos: boolean;
  notifyEstoqueBaixo: boolean;
  notifyDespesas: boolean;
};

const DEFAULTS: Prefs = {
  notifyPagamentos: true,
  notifyAgendamentos: true,
  notifyEstoqueBaixo: true,
  notifyDespesas: true,
};

const PREFS_KEY = 'bokka:preferences';

type Secao = 'clinica' | 'precos' | 'orcamentos' | 'integracoes' | 'notificacoes';

const readPrefs = (): Prefs => {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Prefs>) };
  } catch {
    return DEFAULTS;
  }
};

export const Configuracoes = () => {
  const { user, hasPermissao } = useAuth();
  // Pelo cargo, não pela permissão CONFIGURACOES: o backend só aceita proprietário ou sócio na conta Asaas
  const ehDono = user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO';
  const canFinanceiro = hasPermissao('AUDITORIA_FINANCEIRA');
  const canAgendamentos = hasPermissao('AGENDAMENTOS');
  const canEstoque = hasPermissao('ESTOQUE');

  const [prefs, setPrefs] = useState<Prefs>(readPrefs);
  useRetornoGoogleCalendar();
  const { Termo, doTermo } = useTermoClinica();
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const togglePref = <K extends keyof Prefs>(k: K) =>
    setPrefs((prev) => ({ ...prev, [k]: !prev[k] }));

  // Seções na ordem de mercado; as do proprietário ou sócio continuam restritas
  const temNotificacoes = canFinanceiro || canAgendamentos || canEstoque;
  const secoes: ItemAba<Secao>[] = [
    ...(ehDono ? [{ id: 'clinica' as const, rotulo: Termo, icone: <Building2 className="h-4 w-4" strokeWidth={1.75} /> }] : []),
    // Quem altera (TABELA_PRECOS) e, só para consulta, quem lança procedimentos (o GET aceita PROCEDIMENTOS)
    ...(hasPermissao('TABELA_PRECOS') || hasPermissao('PROCEDIMENTOS')
      ? [{ id: 'precos' as const, rotulo: 'Tabela de preços', icone: <Tags className="h-4 w-4" strokeWidth={1.75} /> }]
      : []),
    ...(ehDono ? [{ id: 'orcamentos' as const, rotulo: 'Orçamentos', icone: <FileText className="h-4 w-4" strokeWidth={1.75} /> }] : []),
    { id: 'integracoes', rotulo: 'Integrações', icone: <Plug className="h-4 w-4" strokeWidth={1.75} /> },
    ...(temNotificacoes
      ? [{ id: 'notificacoes' as const, rotulo: 'Notificações', icone: <Bell className="h-4 w-4" strokeWidth={1.75} /> }]
      : []),
  ];
  // ?secao= abre uma seção (atalhos de Relatórios e das notificações); a volta do Google cai em Integrações
  const pedida = params.get('secao') ?? (params.has('googleCalendar') ? 'integracoes' : null);
  const secao = secoes.find((x) => x.id === pedida)?.id ?? secoes[0].id;
  const escolher = (id: Secao) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        n.set('secao', id);
        return n;
      },
      { replace: true },
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-bokka-ink tracking-tight">Configurações</h1>
        <p className="text-sm text-bokka-ink-3 mt-1">
          Gerencie os dados, a tabela de preços, as integrações e os alertas {doTermo}.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start">
        <nav className="min-w-0 lg:sticky lg:top-20">
          <Abas itens={secoes} valor={secao} onValor={escolher} rotulo="Seções das configurações" prefixo="config" lateral />
        </nav>

        <div id={`config-painel-${secao}`} role="tabpanel" aria-labelledby={`config-aba-${secao}`} className="min-w-0 space-y-6">
          {secao === 'clinica' && <DadosClinicaCard />}

          {secao === 'precos' && <TabelaParticularCard />}

          {secao === 'orcamentos' && <OrcamentosCard />}

          {secao === 'integracoes' && (
            <>
              <GoogleCalendarCard />
              {/* Conta Asaas e NFS-e: o backend só aceita proprietário ou sócio */}
              {ehDono && <AsaasFinanceiroCard />}
              {ehDono && <AsaasFiscalCard />}
            </>
          )}

          {/* Notificações: só os alertas que o cargo do usuário acessa */}
          {secao === 'notificacoes' && (
            <Card>
              <CardHeader title="Notificações" subtitle="Defina os alertas exibidos na central de notificações." />
              <ul className="divide-y divide-bokka-border -mx-5 -my-1">
                {canFinanceiro && (
                  <ToggleRow
                    icon={<Wallet className="w-4 h-4" strokeWidth={1.75} />}
                    title="Pagamentos recebidos"
                    description="Cobranças quitadas por pacientes."
                    enabled={prefs.notifyPagamentos}
                    onToggle={() => togglePref('notifyPagamentos')}
                  />
                )}
                {canAgendamentos && (
                  <ToggleRow
                    icon={<Calendar className="w-4 h-4" strokeWidth={1.75} />}
                    title="Novos agendamentos"
                    description="Consultas marcadas na agenda."
                    enabled={prefs.notifyAgendamentos}
                    onToggle={() => togglePref('notifyAgendamentos')}
                  />
                )}
                {canEstoque && (
                  <ToggleRow
                    icon={<Bell className="w-4 h-4" strokeWidth={1.75} />}
                    title="Estoque baixo"
                    description="Itens abaixo do mínimo cadastrado."
                    enabled={prefs.notifyEstoqueBaixo}
                    onToggle={() => togglePref('notifyEstoqueBaixo')}
                  />
                )}
                {canFinanceiro && (
                  <ToggleRow
                    icon={<CreditCard className="w-4 h-4" strokeWidth={1.75} />}
                    title="Despesas próximas do vencimento"
                    description="Contas a pagar com vencimento em até 7 dias."
                    enabled={prefs.notifyDespesas}
                    onToggle={() => togglePref('notifyDespesas')}
                  />
                )}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Lê `?googleCalendar=conectado` ou `?googleCalendar=erro&motivo=...` (o backend devolve o navegador para cá depois do
 * Google), avisa o usuário, atualiza o estado da integração e limpa a URL para um F5 não repetir o aviso.
 */
const useRetornoGoogleCalendar = () => {
  const [params, setParams] = useSearchParams();
  const qc = useQueryClient();
  const tratado = useRef(false);
  const { user } = useAuth();
  // Espera o termo (clínica ou consultório) chegar: o aviso sai uma vez só
  const t = useTermoClinicaPronto();

  useEffect(() => {
    const resultado = params.get('googleCalendar');
    if (!resultado || tratado.current || !t) return;
    tratado.current = true;
    if (resultado === 'conectado') {
      bokkaToast.success('Google Agenda conectado.');
      if (params.get('contaTrocada') === 'true') gravarContaTrocada(chaveContaTrocada(user?.email, user?.clinicaId), true);
    } else {
      const m = mensagemRetornoGoogle(params.get('motivo'), t);
      if (m.tom === 'warning') bokkaToast.warning(m.texto, { duration: 9000 });
      else bokkaToast.error(m.texto, { duration: 9000 });
    }
    void qc.invalidateQueries({ queryKey: googleCalendarKeys.all });
    const proximo = new URLSearchParams(params);
    proximo.delete('googleCalendar');
    proximo.delete('motivo');
    proximo.delete('contaTrocada');
    proximo.set('secao', 'integracoes');
    setParams(proximo, { replace: true });
  }, [params, setParams, qc, t, user]);
};

// ============ Sub-components ============

const ToggleRow = ({
  icon,
  title,
  description,
  enabled,
  onToggle,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) => (
  <li className="flex items-center gap-4 px-5 py-4">
    <span className="w-9 h-9 rounded-lg bg-bokka-primary-soft text-bokka-primary-text flex items-center justify-center shrink-0">
      {icon}
    </span>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-semibold text-bokka-ink">{title}</p>
      <p className="text-xs text-bokka-ink-3 mt-0.5">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      className={cn(
        'w-11 h-6 rounded-full relative transition-colors shrink-0',
        enabled ? 'bg-bokka-primary' : 'bg-bokka-border-strong in-data-[theme=dark]:bg-bokka-field-edge',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform',
          enabled && 'translate-x-5',
        )}
      />
    </button>
  </li>
);

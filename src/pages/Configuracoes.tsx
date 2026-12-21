import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Calendar,
  Wallet,
  CreditCard,
} from 'lucide-react';
import { Card, CardHeader } from '../components/ui/Card';
import { bokkaToast } from '../components/ui/Toast';
import { AsaasFinanceiroCard } from '../components/integracoes/AsaasFinanceiroCard';
import { AsaasFiscalCard } from '../components/integracoes/AsaasFiscalCard';
import { GoogleCalendarCard } from '../components/integracoes/GoogleCalendarCard';
import { TabelaParticularCard } from '../components/configuracoes/TabelaParticularCard';
import { LogoClinicaCard } from '../components/configuracoes/LogoClinicaCard';
import { DadosClinicaCard } from '../components/configuracoes/DadosClinicaCard';
import { useAuth } from '../context/AuthContext';
import { googleCalendarKeys } from '../services/googleCalendarService';
import { mensagemRetornoGoogle } from '../lib/googleCalendar';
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

  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const togglePref = <K extends keyof Prefs>(k: K) =>
    setPrefs((prev) => ({ ...prev, [k]: !prev[k] }));

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-bokka-ink tracking-tight">Configurações</h1>
        <p className="text-sm text-bokka-ink-3 mt-1">
          Gerencie os dados, as notificações, os preços e as integrações da clínica.
        </p>
      </div>

      {/* ============ Notificações — mostra só toggles que o cargo do usuário acessa ============ */}
      {(canFinanceiro || canAgendamentos || canEstoque) && (
      <Card>
        <CardHeader
          title="Notificações"
          subtitle="Defina os alertas exibidos na central de notificações."
        />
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

      {/* ============ Dados da clínica e logotipo: só proprietário ou sócio ============ */}
      {ehDono && <DadosClinicaCard />}
      {ehDono && <LogoClinicaCard />}

      {/* ============ Tabela de preços particular: o backend só aceita proprietário ou sócio ============ */}
      {ehDono && hasPermissao('PROCEDIMENTOS') && <TabelaParticularCard />}

      {/* ============ Google Calendar (integração real) ============ */}
      <GoogleCalendarCard />

      {/* ============ Conta Asaas da clínica (cobrança de pacientes) ============ */}
      {ehDono && <AsaasFinanceiroCard />}

      {/* ============ Notas fiscais (NFS-e) pelo Asaas: só com a conta conectada e ativa ============ */}
      {ehDono && <AsaasFiscalCard />}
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

  useEffect(() => {
    const resultado = params.get('googleCalendar');
    if (!resultado || tratado.current) return;
    tratado.current = true;
    if (resultado === 'conectado') {
      bokkaToast.success('Google Agenda conectado.');
    } else {
      const m = mensagemRetornoGoogle(params.get('motivo'));
      if (m.tom === 'warning') bokkaToast.warning(m.texto, { duration: 9000 });
      else bokkaToast.error(m.texto, { duration: 9000 });
    }
    void qc.invalidateQueries({ queryKey: googleCalendarKeys.all });
    const proximo = new URLSearchParams(params);
    proximo.delete('googleCalendar');
    proximo.delete('motivo');
    setParams(proximo, { replace: true });
  }, [params, setParams, qc]);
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

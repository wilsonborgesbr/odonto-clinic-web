import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { UseQueryResult } from '@tanstack/react-query';
import { Landmark, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';
import { VisibilityToggle } from '../ui/Card';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { MASKED_CURRENCY, formatCurrency } from '../../lib/utils';
import type { MotivoSaldoAsaasIndisponivel, SaldoAsaasDTO } from '../../types';

const textoMotivo: Record<MotivoSaldoAsaasIndisponivel, string> = {
  SEM_CONEXAO: 'Conecte o Asaas para ver o saldo.',
  CHAVE_RECUSADA: 'Reconecte o Asaas com uma chave nova.',
  ASAAS_INDISPONIVEL: 'Saldo indisponível agora.',
};

/** Hora "HH:MM" do LocalDateTime de Brasília, sem passar por Date (não depende do fuso do navegador). */
const horaDe = (iso: string | null): string | null => {
  const m = /T([0-9]{2}):([0-9]{2})/.exec(iso ?? '');
  return m ? `${m[1]}:${m[2]}` : null;
};

/**
 * Saldo real da conta Asaas da clínica. Fica à parte do "Saldo em caixa" do Bokka e nunca soma com ele: quando a clínica
 * transfere o saldo do Asaas para o banco, este número cai, e o caixa não pode cair junto.
 */
export const SaldoAsaasCard = ({ consulta }: { consulta: UseQueryResult<SaldoAsaasDTO> }) => {
  const { visible } = useFinancialVisibility();
  const masked = !visible;
  const dados = consulta.data;
  const tentarNovamente = (
    <Button
      size="sm"
      variant="secondary"
      className="mt-3"
      icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
      onClick={() => void consulta.refetch()}
      loading={consulta.isFetching}
    >
      Tentar novamente
    </Button>
  );
  const linkConfiguracoes = (
    <Link
      to="/configuracoes"
      className="inline-block mt-2 text-sm font-semibold text-bokka-primary-text hover:underline"
    >
      Abrir Configurações
    </Link>
  );

  let conteudo: ReactNode;
  if (consulta.isLoading) {
    conteudo = <span className="inline-block w-40 h-9 rounded-md bg-bokka-surface-3 animate-pulse" />;
  } else if (consulta.isError || !dados) {
    conteudo = (
      <div role="alert">
        <p className="text-sm text-bokka-danger-ink">Não foi possível consultar o saldo.</p>
        {tentarNovamente}
      </div>
    );
  } else if (!dados.disponivel || dados.saldo === null) {
    const motivo = dados.motivo ?? 'ASAAS_INDISPONIVEL';
    conteudo = (
      <div>
        <p className="text-sm font-medium text-bokka-ink-2">{textoMotivo[motivo]}</p>
        {motivo === 'ASAAS_INDISPONIVEL' ? tentarNovamente : linkConfiguracoes}
      </div>
    );
  } else {
    const hora = horaDe(dados.consultadoEm);
    conteudo = (
      <div className="min-w-0">
        <span
          key={masked ? 'masked' : 'visible'}
          className="block text-[clamp(1.375rem,8cqw,1.875rem)] tv:text-[clamp(1.75rem,4.5cqw,3rem)] font-bold text-bokka-ink tabular-nums leading-tight tracking-tight break-words animate-[bokka-eye-pop_200ms_ease-out]"
        >
          {masked ? MASKED_CURRENCY : formatCurrency(dados.saldo)}
        </span>
        {hora && <p className="mt-3 text-xs tv:text-sm text-bokka-ink-3">Consultado às {hora}</p>}
      </div>
    );
  }

  return (
    <div className="@container bg-bokka-surface border border-bokka-border rounded-2xl p-5 lg:p-6 tv:p-9 flex flex-col justify-between gap-4 min-h-[180px] tv:min-h-[220px] shadow-sm min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-bokka-ink-3 text-xs tv:text-sm font-semibold uppercase tracking-wider">
            Saldo no Asaas
            <VisibilityToggle className="normal-case tracking-normal" />
          </div>
          <p className="text-bokka-ink-3 text-xs tv:text-sm mt-2">
            Na conta Asaas conectada. Fica fora do saldo em caixa.
          </p>
        </div>
        <span className="w-10 h-10 tv:w-12 tv:h-12 rounded-xl bg-bokka-primary-soft text-bokka-primary-text flex items-center justify-center shrink-0">
          <Landmark className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </div>
      {conteudo}
    </div>
  );
};

import { ExternalLink, RotateCw } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CICLO_ROTULO, NOME_PLANO, STATUS_ASSINATURA, dias, linkDeFaturaSeguro } from '../../lib/assinatura';
import { cn, formatDate } from '../../lib/utils';
import type { AssinaturaResumoDTO } from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import type { FrasesTermo } from '../../lib/termoClinica';

const nomeDoPlano = (a: AssinaturaResumoDTO) =>
  a.plano ? `Plano ${NOME_PLANO[a.plano]}${a.ciclo ? ` (${CICLO_ROTULO[a.ciclo]})` : ''}` : null;

/** Título e explicação de cada status; os prazos já vêm calculados pelo backend. */
const descrever = (a: AssinaturaResumoDTO, t: FrasesTermo): { titulo: string; texto: string } => {
  const plano = nomeDoPlano(a);
  switch (a.status) {
    case 'CORTESIA':
      return { titulo: 'Acesso cortesia', texto: 'Conta em regime de cortesia, sem cobrança.' };
    case 'TRIAL': {
      const d = a.diasRestantesTrial ?? 0;
      return {
        titulo: d <= 0 ? 'Último dia do teste grátis' : `Teste grátis: ${d === 1 ? 'falta' : 'faltam'} ${dias(d)}`,
        texto: `Todos os recursos estão liberados${a.trialFim ? ` até ${formatDate(a.trialFim)}` : ''}. Escolha um plano para continuar usando o Bokka depois disso.`,
      };
    }
    case 'TRIAL_EXPIRADO':
      return { titulo: 'Período de teste encerrado', texto: 'Escolha um plano para voltar a usar o Bokka.' };
    case 'ATIVA':
      return {
        titulo: plano ?? 'Assinatura ativa',
        texto: a.proximoVencimento
          ? `Assinatura em dia. Próximo vencimento em ${formatDate(a.proximoVencimento)}.`
          : 'Assinatura em dia.',
      };
    case 'INADIMPLENTE': {
      const c = a.diasRestantesCarencia ?? 0;
      const venceu = a.atrasadoDesde ? `A fatura venceu em ${formatDate(a.atrasadoDesde)}. ` : '';
      const prazo = c <= 0 ? 'O acesso continua somente até hoje' : `O acesso continua por mais ${dias(c)}`;
      return {
        titulo: 'Pagamento pendente',
        texto: `${venceu}${prazo}; após este prazo, o acesso será suspenso até a regularização.`,
      };
    }
    case 'SUSPENSA':
      return {
        titulo: 'Acesso suspenso',
        texto: `O acesso ${t.doTermo} está suspenso por pendência financeira. Pague a fatura para voltar a usar o sistema.`,
      };
    case 'CANCELAMENTO_AGENDADO':
      return {
        titulo: 'Assinatura cancelada',
        texto: `${a.acessoPagoAte ? `O acesso continua até ${formatDate(a.acessoPagoAte)}. ` : ''}Não haverá novas cobranças. Para continuar usando o Bokka, escolha um plano.`,
      };
    case 'CANCELADA':
      return { titulo: 'Assinatura cancelada', texto: 'Assine um plano para reativar o acesso.' };
  }
};

interface CartaoStatusProps {
  assinatura: AssinaturaResumoDTO;
  atualizando: boolean;
  onAtualizar: () => void;
  onCancelar: () => void;
}

/** Situação da assinatura: status, explicação, atualizar, fatura atual e cancelamento. */
export const CartaoStatus = ({ assinatura: a, atualizando, onAtualizar, onCancelar }: CartaoStatusProps) => {
  const termo = useTermoClinica();
  const { titulo, texto } = descrever(a, termo);
  const st = STATUS_ASSINATURA[a.status];
  const fatura = a.podeGerenciar && linkDeFaturaSeguro(a.ultimaInvoiceUrl) ? a.ultimaInvoiceUrl : null;
  const faturaUrgente = a.status === 'INADIMPLENTE' || a.status === 'SUSPENSA';
  const podeCancelar = a.podeGerenciar && (a.status === 'ATIVA' || a.status === 'INADIMPLENTE');

  return (
    <section
      aria-labelledby="status-assinatura-titulo"
      className={cn(
        'rounded-2xl border bg-bokka-surface p-5 sm:p-6 shadow-sm',
        a.bloqueada ? 'border-bokka-danger/40' : faturaUrgente ? 'border-bokka-warning/50' : 'border-bokka-border',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <Badge tone={st.tom} dot>
            {st.rotulo}
          </Badge>
          <h2 id="status-assinatura-titulo" className="text-xl font-semibold text-bokka-ink text-balance">
            {titulo}
          </h2>
          <p className="text-sm text-bokka-ink-2 max-w-2xl text-pretty">{texto}</p>
          {a.bloqueada && !a.podeGerenciar && (
            <p className="text-sm font-semibold text-bokka-ink max-w-2xl text-pretty">
              Para regularizar, contate o proprietário ou sócio {termo.doTermo}.
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          loading={atualizando}
          icon={<RotateCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />}
          onClick={onAtualizar}
        >
          Atualizar
        </Button>
      </div>

      {(fatura || podeCancelar) && (
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {fatura && (
            <a
              href={fatura}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md text-sm transition-colors',
                faturaUrgente
                  ? 'bg-bokka-primary text-white shadow-sm hover:bg-bokka-primary-hover'
                  : 'bg-bokka-surface text-bokka-ink border border-bokka-border-strong hover:bg-bokka-surface-3',
              )}
            >
              <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-semibold">{faturaUrgente ? 'Pagar fatura' : 'Ver fatura atual'}</span>
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          )}
          {podeCancelar && (
            // O reset global de <button> (color: inherit, fora de camada) vence a cor do Tailwind: ela vai no <span>
            <Button variant="ghost" onClick={onCancelar}>
              <span className="text-bokka-danger-ink">Cancelar assinatura</span>
            </Button>
          )}
        </div>
      )}
    </section>
  );
};

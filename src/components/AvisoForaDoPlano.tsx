import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROTA_ASSINATURA } from '../lib/assinatura';
import { cn } from '../lib/utils';
import { useTermoClinica } from '../hooks/useTermoClinica';

interface AvisoForaDoPlanoProps {
  /** Mensagem do backend ("O controle de estoque faz parte do plano Pro. ..."). */
  mensagem: string;
  /** Versão curta, para dentro de um card. */
  compacto?: boolean;
  className?: string;
}

/**
 * No lugar da tela de erro quando a API recusa um módulo que o plano contratado não inclui (403 "faz parte do plano").
 * Proprietário e sócio vão para os planos; os outros cargos são orientados a falar com eles.
 */
export const AvisoForaDoPlano = ({ mensagem, compacto = false, className }: AvisoForaDoPlanoProps) => {
  const termo = useTermoClinica();
  const { user } = useAuth();
  const podeMudarPlano = user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO';

  return (
    <div
      role="status"
      className={cn(
        'rounded-2xl border border-bokka-primary/25 bg-bokka-primary-soft text-bokka-ink',
        compacto ? 'p-4' : 'p-6 sm:p-8',
        className,
      )}
    >
      <div className={cn('flex gap-3', compacto ? 'items-start' : 'flex-col sm:flex-row sm:items-start sm:gap-4')}>
        <span
          className={cn(
            'rounded-xl bg-bokka-surface text-bokka-primary-text flex items-center justify-center shrink-0',
            compacto ? 'w-9 h-9' : 'w-12 h-12',
          )}
        >
          <Sparkles className={compacto ? 'w-4 h-4' : 'w-6 h-6'} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className={cn('font-semibold text-bokka-ink', compacto ? 'text-sm' : 'text-lg')}>
            Recurso disponível em outro plano
          </p>
          <p className={cn('text-bokka-ink-2 mt-1 text-pretty', compacto ? 'text-xs' : 'text-sm')}>{mensagem}</p>
          {podeMudarPlano ? (
            <Link
              to={ROTA_ASSINATURA}
              className={cn(
                'inline-flex items-center gap-1.5 font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover underline-offset-2 hover:underline',
                compacto ? 'mt-2 text-xs' : 'mt-4 text-sm',
              )}
            >
              Ver planos
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          ) : (
            <p className={cn('text-bokka-ink-3', compacto ? 'mt-2 text-xs' : 'mt-3 text-sm')}>
              Para mudar de plano, fale com o proprietário ou sócio {termo.doTermo}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

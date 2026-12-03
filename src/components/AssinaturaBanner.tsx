import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, CalendarClock, Sparkles, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ASSINATURA_AVISO_DISPENSADO_KEY } from '../lib/api';
import { ROTA_ASSINATURA, dias, ehRotaDeAssinatura, linkDeFaturaSeguro } from '../lib/assinatura';
import { cn, formatDate } from '../lib/utils';
import { useAssinatura } from '../services/assinaturaService';
import type { AssinaturaResumoDTO } from '../types';

const statusDispensado = (): string | null => {
  try {
    return sessionStorage.getItem(ASSINATURA_AVISO_DISPENSADO_KEY);
  } catch {
    return null;
  }
};

type Tom = 'info' | 'warning';

const TOM: Record<Tom, { caixa: string; fechar: string }> = {
  info: {
    caixa: 'border-bokka-info/30 bg-bokka-info-soft text-bokka-info-ink',
    fechar: 'hover:bg-bokka-info/10',
  },
  warning: {
    caixa: 'border-bokka-warning/30 bg-bokka-warning-soft text-bokka-warning-ink',
    fechar: 'hover:bg-bokka-warning/10',
  },
};

const linkClasse = 'font-semibold underline underline-offset-2 whitespace-nowrap';

interface Aviso {
  tom: Tom;
  icone: LucideIcon;
  texto: ReactNode;
  acao: ReactNode;
}

const avisoDe = (a: AssinaturaResumoDTO): Aviso | null => {
  const verPlanos = (
    <Link to={ROTA_ASSINATURA} className={linkClasse}>
      Escolher plano
    </Link>
  );
  switch (a.status) {
    case 'TRIAL': {
      const d = a.diasRestantesTrial ?? 0;
      return {
        tom: 'info',
        icone: Sparkles,
        texto: (
          <>
            <span className="font-semibold">Teste grátis:</span>{' '}
            {d <= 0 ? 'hoje é o último dia.' : `${d === 1 ? 'falta' : 'faltam'} ${dias(d)}.`}
          </>
        ),
        acao: verPlanos,
      };
    }
    case 'INADIMPLENTE': {
      const c = a.diasRestantesCarencia ?? 0;
      return {
        tom: 'warning',
        icone: AlertTriangle,
        texto: (
          <>
            <span className="font-semibold">Pagamento pendente.</span>{' '}
            {a.atrasadoDesde && <>A fatura venceu em {formatDate(a.atrasadoDesde)}. </>}
            {c <= 0 ? 'O acesso continua somente até hoje.' : `O acesso continua por mais ${dias(c)}.`}
          </>
        ),
        acao: linkDeFaturaSeguro(a.ultimaInvoiceUrl) ? (
          <a href={a.ultimaInvoiceUrl} target="_blank" rel="noopener noreferrer" className={linkClasse}>
            Pagar fatura
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
        ) : (
          <Link to={ROTA_ASSINATURA} className={linkClasse}>
            Ver assinatura
          </Link>
        ),
      };
    }
    case 'CANCELAMENTO_AGENDADO':
      return {
        tom: 'info',
        icone: CalendarClock,
        texto: (
          <>
            <span className="font-semibold">Assinatura cancelada.</span>
            {a.acessoPagoAte && <> Acesso disponível até {formatDate(a.acessoPagoAte)}.</>}
          </>
        ),
        acao: verPlanos,
      };
    default:
      return null;
  }
};

/**
 * Aviso discreto no topo para proprietário e sócio: teste grátis acabando, pagamento pendente (com o link da fatura)
 * ou cancelamento agendado. Some na página de assinatura e pode ser dispensado na sessão; volta se o status mudar.
 */
export const AssinaturaBanner = () => {
  const { pathname } = useLocation();
  const assinaturaQ = useAssinatura({ auxiliar: true });
  const [dispensado, setDispensado] = useState(statusDispensado);
  const a = assinaturaQ.data;

  if (!a?.podeGerenciar || ehRotaDeAssinatura(pathname) || dispensado === a.status) return null;
  const aviso = avisoDe(a);
  if (!aviso) return null;
  const { caixa, fechar } = TOM[aviso.tom];
  const Icone = aviso.icone;

  const dispensar = () => {
    try {
      sessionStorage.setItem(ASSINATURA_AVISO_DISPENSADO_KEY, a.status);
    } catch {
      /* sem sessionStorage: o aviso só some até a próxima navegação completa */
    }
    setDispensado(a.status);
  };

  return (
    <div role="status" className={cn('mb-4 flex items-start gap-3 rounded-lg border px-3 py-2 text-sm', caixa)}>
      <Icone className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <p className="min-w-0 flex-1">
        {aviso.texto} {aviso.acao}
      </p>
      <button
        type="button"
        onClick={dispensar}
        aria-label="Dispensar aviso"
        className={cn(
          '-my-2 -ml-2 -mr-3 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md sm:my-0 sm:ml-0 sm:-mr-1 sm:h-7 sm:w-7',
          fechar,
        )}
      >
        <X className="h-4 w-4" strokeWidth={1.75} />
      </button>
    </div>
  );
};

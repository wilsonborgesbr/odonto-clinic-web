import { useState, type ReactNode } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { iniciaisDaClinica, logotipoCabeNaPlacaDoCelular, tomDaClinica } from '../../lib/placaClinica';
import { cn } from '../../lib/utils';
import { useLogotipoClinica } from '../../services/contaClinicaService';
import type { OpcaoClinica } from './OpcaoLocal';

const PLACA = 'grid size-12 place-items-center overflow-hidden rounded-xl sm:size-full sm:rounded-none';

/**
 * Celular: faixa na cor do local com a placa pequena (logotipo sobre branco ou iniciais).
 * Tablet e PC: o quadro inteiro é a placa (logotipo sobre branco, como no PDF, ou iniciais sobre a cor do local).
 */
export const QuadroClinica = ({ clinica, ticket, entrando }: { clinica: OpcaoClinica; ticket?: string; entrando: boolean }) => {
  const logoQ = useLogotipoClinica(clinica.id, clinica.logotipoAtualizadoEm, ticket);
  const cor = tomDaClinica(clinica.id);
  // Proporção do logotipo, medida ao carregar: acima de 2:1, a placa do celular mostra as iniciais
  const [medida, setMedida] = useState<{ src: string; cabe: boolean } | null>(null);
  const largoDemais = !!logoQ.data && medida?.src === logoQ.data && !medida.cabe;
  const iniciais = (classe?: string) => (
    <span
      className={cn(
        PLACA,
        'bg-bokka-surface text-lg font-bold leading-none tracking-tight shadow-md ring-1 ring-bokka-border',
        'sm:bg-transparent sm:text-[calc(var(--tile)_*_0.28)] sm:shadow-none sm:ring-0',
        cor.tinta,
        classe,
      )}
    >
      {iniciaisDaClinica(clinica.nome)}
    </span>
  );
  let placa: ReactNode;
  if (logoQ.data) {
    const src = logoQ.data;
    placa = (
      <>
        <span className={cn(PLACA, 'bg-white shadow-md ring-1 ring-bokka-border sm:shadow-none sm:ring-0', largoDemais && 'max-sm:hidden')}>
          <img
            src={src}
            alt=""
            onLoad={(e) => setMedida({ src, cabe: logotipoCabeNaPlacaDoCelular(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight) })}
            className="max-h-[82%] max-w-[92%] object-contain sm:max-h-[76%] sm:max-w-[86%]"
          />
        </span>
        {largoDemais && iniciais('sm:hidden')}
      </>
    );
  } else if (clinica.logotipoAtualizadoEm && logoQ.isPending) {
    placa = <span className={cn(PLACA, 'bg-bokka-surface-3 motion-safe:animate-pulse')} aria-hidden="true" />;
  } else {
    placa = iniciais();
  }

  return (
    <span
      className={cn(
        'escolha-placa relative grid w-[72px] shrink-0 place-items-center transition duration-200',
        cor.fundo,
        'sm:aspect-square sm:w-full sm:overflow-hidden sm:rounded-2xl sm:shadow-sm sm:ring-1 sm:ring-bokka-border',
        logoQ.data && 'sm:bg-white',
        // Mouse (só com ponteiro que paira) ou teclado: o quadro cresce 4% e ganha anel; sem movimento se o sistema pedir
        'sm:group-hover:shadow-md sm:group-hover:outline-2 sm:group-hover:outline-offset-2 sm:group-hover:outline-bokka-focus',
        'sm:group-focus-visible:shadow-md sm:group-focus-visible:outline-3 sm:group-focus-visible:outline-offset-2 sm:group-focus-visible:outline-bokka-focus',
        'sm:motion-safe:group-hover:scale-[1.04] sm:motion-safe:group-focus-visible:scale-[1.04]',
        clinica.atual && 'sm:outline-2 sm:outline-offset-2 sm:outline-bokka-primary',
      )}
    >
      {placa}
      {clinica.atual && (
        <span className="absolute right-2 top-2 hidden size-6 place-items-center rounded-full bg-bokka-primary text-white ring-2 ring-white sm:grid">
          <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
        </span>
      )}
      {entrando && (
        <span className="absolute inset-0 grid place-items-center bg-bokka-surface/70 backdrop-blur-[2px]">
          <Loader2 className="size-6 animate-spin text-bokka-primary-text" aria-hidden="true" />
        </span>
      )}
    </span>
  );
};

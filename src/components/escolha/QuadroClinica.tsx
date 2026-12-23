import type { ReactNode } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useLogotipoClinica } from '../../services/contaClinicaService';
import type { OpcaoClinica } from './OpcaoLocal';

// Cor fixa por local: fundo e tinta do mesmo tom
const TONS = [
  { fundo: 'bg-bokka-tone-1', tinta: 'text-bokka-tone-1-ink' },
  { fundo: 'bg-bokka-tone-2', tinta: 'text-bokka-tone-2-ink' },
  { fundo: 'bg-bokka-tone-3', tinta: 'text-bokka-tone-3-ink' },
  { fundo: 'bg-bokka-tone-4', tinta: 'text-bokka-tone-4-ink' },
  { fundo: 'bg-bokka-tone-5', tinta: 'text-bokka-tone-5-ink' },
  { fundo: 'bg-bokka-tone-6', tinta: 'text-bokka-tone-6-ink' },
];
// Palavras que não distinguem um local do outro (e conectivos): ficam fora das iniciais
const GENERICAS = new Set([
  'clinica', 'clinicas', 'consultorio', 'consultorios', 'odontologia', 'odontologica', 'odontologico', 'odonto',
  'centro', 'dr', 'dra', 'de', 'da', 'do', 'das', 'dos', 'e',
]);
const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Até duas iniciais das palavras que identificam o local, sem o que está entre parênteses. */
const iniciaisDaClinica = (nome: string) => {
  const palavras = nome
    .replace(/\([^)]*\)/g, ' ')
    .split(/[\s.\-·]+/)
    .filter((p) => /\p{L}/u.test(p));
  const significativas = palavras.filter((p) => !GENERICAS.has(semAcento(p)));
  const base = significativas.length ? significativas : palavras;
  return base
    .slice(0, 2)
    .map((p) => p.match(/\p{L}/u)?.[0] ?? '')
    .join('')
    .toLocaleUpperCase('pt-BR');
};

const tom = (id: string) => TONS[([...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0) >>> 0) % TONS.length];

const PLACA = 'grid size-12 place-items-center overflow-hidden rounded-xl sm:size-full sm:rounded-none';

/**
 * Celular: faixa na cor do local com a placa pequena (logotipo sobre branco ou iniciais).
 * Tablet e PC: o quadro inteiro é a placa (logotipo sobre branco, como no PDF, ou iniciais sobre a cor do local).
 */
export const QuadroClinica = ({ clinica, ticket, entrando }: { clinica: OpcaoClinica; ticket?: string; entrando: boolean }) => {
  const logoQ = useLogotipoClinica(clinica.id, clinica.logotipoAtualizadoEm, ticket);
  const cor = tom(clinica.id);
  let placa: ReactNode;
  if (logoQ.data) {
    placa = (
      <span className={cn(PLACA, 'bg-white shadow-md ring-1 ring-bokka-border sm:shadow-none sm:ring-0')}>
        <img src={logoQ.data} alt="" className="max-h-[82%] max-w-[92%] object-contain sm:max-h-[76%] sm:max-w-[86%]" />
      </span>
    );
  } else if (clinica.logotipoAtualizadoEm && logoQ.isPending) {
    placa = <span className={cn(PLACA, 'bg-bokka-surface-3 motion-safe:animate-pulse')} aria-hidden="true" />;
  } else {
    placa = (
      <span
        className={cn(
          PLACA,
          'bg-bokka-surface text-lg font-bold leading-none tracking-tight shadow-md ring-1 ring-bokka-border',
          'sm:bg-transparent sm:text-[calc(var(--tile)_*_0.28)] sm:shadow-none sm:ring-0',
          cor.tinta,
        )}
      >
        {iniciaisDaClinica(clinica.nome)}
      </span>
    );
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

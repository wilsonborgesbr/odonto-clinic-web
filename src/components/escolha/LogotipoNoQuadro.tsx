import { useState } from 'react';
import { logotipoQuaseQuadrado } from '../../lib/placaClinica';
import { useFundoDoLogotipo } from '../../lib/fundoDoLogotipo';
import { cn } from '../../lib/utils';

/** quadro: tablet e computador. placa: 48 px do celular. responsivo: placa no celular e quadro a partir de sm. */
type Tamanho = 'quadro' | 'placa' | 'responsivo';

const ESTILO: Record<Tamanho, { desfoque: string; logo: string }> = {
  quadro: { desfoque: 'blur-[14px]', logo: 'max-h-[76%] max-w-[86%]' },
  placa: { desfoque: 'blur-[6px]', logo: 'max-h-[82%] max-w-[92%]' },
  responsivo: { desfoque: 'blur-[6px] sm:blur-[14px]', logo: 'max-h-[82%] max-w-[92%] sm:max-h-[76%] sm:max-w-[86%]' },
};

export type ModoLogotipo = 'cheio' | 'cor' | 'desfocado' | 'branco';

interface Props {
  src: string;
  tamanho: Tamanho;
  /** Medidas já conhecidas (prévia do ajuste); sem elas, mede ao carregar. */
  medida?: { w: number; h: number };
  /** Imagem de passagem (prévia do ajuste): não entra no cache da análise do fundo. */
  previa?: boolean;
  onMedida?: (w: number, h: number) => void;
}

/**
 * Logotipo dentro do quadro do local, sem etapa nova para quem cadastra. Preenche o elemento pai, que precisa de
 * `relative` e `overflow-hidden`.
 * - Quadrado (0,97 a 1,03) e com fundo próprio: ocupa o quadro inteiro, sem folga.
 * - Fora dessa faixa, aparece inteiro, e o resto do quadro é completado conforme o fundo do logotipo:
 *   com a mesma cor, se o fundo é liso (branco ou de uma cor só); com a própria imagem desfocada, se é variado
 *   (foto, degradê).
 * - Transparente: inteiro sobre branco, como no PDF; o desfoque de uma imagem transparente vira uma névoa sem forma.
 */
export const LogotipoNoQuadro = ({ src, tamanho, medida, previa = false, onMedida }: Props) => {
  const [carregada, setCarregada] = useState<{ src: string; w: number; h: number } | null>(null);
  const m = medida ?? (carregada?.src === src ? carregada : null);
  const fundo = useFundoDoLogotipo(src, { previa });
  let modo: ModoLogotipo | null = null;
  if (m && fundo) {
    if (fundo.tipo === 'transparente') modo = 'branco';
    else if (logotipoQuaseQuadrado(m.w, m.h)) modo = 'cheio';
    else modo = fundo.tipo === 'liso' ? 'cor' : 'desfocado';
  }
  const e = ESTILO[tamanho];

  return (
    <span
      data-modo={modo ?? 'carregando'}
      className={cn(
        // Linha e coluna de 100%: sem elas a linha da grade cresce com a imagem e o limite de altura não vale
        'absolute inset-0 grid grid-cols-[100%] grid-rows-[100%] place-items-center overflow-hidden',
        modo === 'branco' ? 'bg-white' : 'bg-bokka-surface-3',
        // Até saber o modo, nada aparece: evita o logotipo pular de um jeito para outro
        !modo && 'opacity-0',
      )}
      style={modo === 'cor' && fundo?.tipo === 'liso' ? { backgroundColor: fundo.cor } : undefined}
    >
      {modo === 'desfocado' && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          className={cn('absolute inset-0 size-full scale-125 object-cover brightness-[0.85] saturate-[1.1]', e.desfoque)}
        />
      )}
      <img
        src={src}
        alt=""
        onLoad={(ev) => {
          const { naturalWidth: w, naturalHeight: h } = ev.currentTarget;
          setCarregada({ src, w, h });
          onMedida?.(w, h);
        }}
        className={cn(modo === 'cheio' ? 'absolute inset-0 size-full object-cover' : cn('relative block object-contain', e.logo))}
      />
    </span>
  );
};

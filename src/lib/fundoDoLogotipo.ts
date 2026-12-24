// Fundo do logotipo, para o quadro da escolha do local e das prévias (components/escolha/LogotipoNoQuadro).
// - Transparente: o logotipo fica sobre branco, como no PDF.
// - Liso (branco ou de uma cor só): o quadro é completado com essa mesma cor, sem emenda.
// - Variado (foto, degradê): o quadro é completado com a própria imagem desfocada.
import { useEffect, useState } from 'react';
import { carregarImagem } from './logotipoAjuste';

export type FundoLogotipo = { tipo: 'transparente' } | { tipo: 'liso'; cor: string } | { tipo: 'variado' };

// O contorno é conferido numa cópia pequena: basta para saber como é o fundo, e é rápido
const LADO_AMOSTRA = 96;
// Canto abaixo de 50% de opacidade conta como transparente. A borda de 1 px meio transparente que o recorte às vezes
// deixa (alfa perto de 220) não conta: o logotipo continua sendo de fundo próprio.
const ALFA_TRANSPARENTE = 128;
// Para o fundo ser liso, a volta inteira da imagem precisa ser opaca e da mesma cor
const ALFA_OPACO = 200;
// Diferença máxima, por canal (0 a 255), entre um ponto da volta e a cor média: absorve o ruído do JPEG, mas não um degradê
const TOLERANCIA_COR = 18;
// Pontos fora da cor tolerados na volta (ruído e serrilhado), em fração do total
const FORA_TOLERADO = 0.03;

const hex = (v: number) => Math.round(v).toString(16).padStart(2, '0');

/** Analisa o fundo pela volta da imagem (a primeira e a última linha e coluna). */
export const analisarFundo = (img: HTMLImageElement): FundoLogotipo => {
  const escala = Math.min(1, LADO_AMOSTRA / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(2, Math.round(img.naturalWidth * escala));
  const h = Math.max(2, Math.round(img.naturalHeight * escala));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return { tipo: 'transparente' };
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const ponto = (x: number, y: number) => (y * w + x) * 4;

  const cantos = [ponto(0, 0), ponto(w - 1, 0), ponto(0, h - 1), ponto(w - 1, h - 1)];
  if (cantos.filter((i) => d[i + 3] < ALFA_TRANSPARENTE).length >= 2) return { tipo: 'transparente' };

  const volta: number[] = [];
  for (let x = 0; x < w; x++) volta.push(ponto(x, 0), ponto(x, h - 1));
  for (let y = 1; y < h - 1; y++) volta.push(ponto(0, y), ponto(w - 1, y));
  if (volta.some((i) => d[i + 3] < ALFA_OPACO)) return { tipo: 'variado' };

  const media = [0, 1, 2].map((k) => volta.reduce((s, i) => s + d[i + k], 0) / volta.length);
  const fora = volta.filter((i) => [0, 1, 2].some((k) => Math.abs(d[i + k] - media[k]) > TOLERANCIA_COR)).length;
  if (fora > volta.length * FORA_TOLERADO) return { tipo: 'variado' };
  return { tipo: 'liso', cor: `#${media.map(hex).join('')}` };
};

// Cache por imagem (endereço): calculado uma vez por logotipo, não a cada desenho da tela
const cache = new Map<string, FundoLogotipo>();
const MAXIMO_CACHE = 30;

const guardar = (src: string, valor: FundoLogotipo) => {
  if (cache.size >= MAXIMO_CACHE) cache.delete(cache.keys().next().value as string);
  cache.set(src, valor);
};

// Falha ao ler a imagem conta como transparente: o branco é o caminho seguro
const TRANSPARENTE: FundoLogotipo = { tipo: 'transparente' };
const calcular = (src: string): Promise<FundoLogotipo> =>
  carregarImagem(src).then(
    (img) => {
      try {
        return analisarFundo(img);
      } catch {
        return TRANSPARENTE;
      }
    },
    () => TRANSPARENTE,
  );

/**
 * O fundo do logotipo de `src`; null enquanto não se sabe. Enquanto uma imagem nova é conferida, continua o resultado
 * da anterior, para o quadro não mudar de aparência à toa. Com `previa`, a imagem é de passagem (cada ajuste do recorte
 * gera uma nova): não entra no cache, para não expulsar os logotipos da escolha do local.
 */
export const useFundoDoLogotipo = (src: string | null | undefined, { previa = false }: { previa?: boolean } = {}): FundoLogotipo | null => {
  const [ultimo, setUltimo] = useState<{ src: string; valor: FundoLogotipo } | null>(null);
  useEffect(() => {
    if (!src || (!previa && cache.has(src))) return;
    let vivo = true;
    void calcular(src).then((valor) => {
      if (!previa) guardar(src, valor);
      if (vivo) setUltimo({ src, valor });
    });
    return () => {
      vivo = false;
    };
  }, [src, previa]);
  if (!src) return null;
  if (!previa && cache.has(src)) return cache.get(src) ?? null;
  return ultimo?.valor ?? null;
};

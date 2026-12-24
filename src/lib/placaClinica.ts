// Placa do local na tela de escolha (QuadroClinica) e na prévia do ajuste do logotipo: iniciais, cor e regra do celular.

// Cor fixa por local: fundo e tinta do mesmo tom
const TONS = [
  { fundo: 'bg-bokka-tone-1', tinta: 'text-bokka-tone-1-ink' },
  { fundo: 'bg-bokka-tone-2', tinta: 'text-bokka-tone-2-ink' },
  { fundo: 'bg-bokka-tone-3', tinta: 'text-bokka-tone-3-ink' },
  { fundo: 'bg-bokka-tone-4', tinta: 'text-bokka-tone-4-ink' },
  { fundo: 'bg-bokka-tone-5', tinta: 'text-bokka-tone-5-ink' },
  { fundo: 'bg-bokka-tone-6', tinta: 'text-bokka-tone-6-ink' },
] as const;

// Palavras que não distinguem um local do outro (e conectivos): ficam fora das iniciais
const GENERICAS = new Set([
  'clinica', 'clinicas', 'consultorio', 'consultorios', 'odontologia', 'odontologica', 'odontologico', 'odonto',
  'centro', 'dr', 'dra', 'de', 'da', 'do', 'das', 'dos', 'e',
]);
const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Até duas iniciais das palavras que identificam o local, sem o que está entre parênteses. */
export const iniciaisDaClinica = (nome: string) => {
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

export const tomDaClinica = (id: string) =>
  TONS[([...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0) >>> 0) % TONS.length];

/**
 * Na placa de 48 px do celular, um logotipo largo fica ilegível: acima desta proporção (largura sobre altura), a placa
 * mostra as iniciais. Tablet e computador usam o logotipo sempre.
 */
export const PROPORCAO_MAXIMA_PLACA_CELULAR = 2;

export const logotipoCabeNaPlacaDoCelular = (largura: number, altura: number) =>
  altura > 0 && largura / altura <= PROPORCAO_MAXIMA_PLACA_CELULAR;

/**
 * Logotipo quadrado (largura sobre altura nesta faixa): ocupa o quadro inteiro, sem folga. A faixa é estreita porque o
 * corte nas bordas vai até 3%; com mais, letras encostadas na borda se perdem. Fora dela, o logotipo aparece inteiro.
 */
export const PROPORCAO_QUASE_QUADRADA = { minima: 0.97, maxima: 1.03 } as const;

export const logotipoQuaseQuadrado = (largura: number, altura: number) =>
  altura > 0 && largura / altura >= PROPORCAO_QUASE_QUADRADA.minima && largura / altura <= PROPORCAO_QUASE_QUADRADA.maxima;

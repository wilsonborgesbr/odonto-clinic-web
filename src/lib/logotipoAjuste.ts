// Ajuste do logotipo no navegador: apara das margens, recorte, imagem final e verificações (só avisos, sem bloquear).
// O servidor continua recebendo PNG ou JPEG de até 500 KB (docs/contrato-logo-clinica.md).

export const LADO_MAXIMO = 600;
export const TAMANHO_MAXIMO = 500 * 1024;
/** Espaço do logotipo no cabeçalho do PDF (lib/exportacao.ts). */
export const PDF_LARGURA_MM = 50;
export const PDF_ALTURA_MM = 10;
// A análise usa no máximo este lado: rápida e mais que suficiente para gerar 600 px
const LADO_ANALISE = 2400;
// Menor lado do recorte, em pixels da imagem analisada
export const RECORTE_MINIMO = 12;

export type TipoLogotipo = 'image/png' | 'image/jpeg';

export interface Recorte {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A imagem aberta para o ajuste. A cópia de análise (lado maior até 2400 px) serve para achar o recorte e desenhar o
 * palco; o arquivo final sai da original, para não perder nitidez quando o desenho é pequeno dentro de um arquivo grande.
 */
export interface ImagemAjuste {
  analise: HTMLCanvasElement;
  original: HTMLImageElement;
  /** Pixels da análise por pixel da original (até 1). */
  escala: number;
}

export interface Verificacao {
  ok: boolean;
  titulo: string;
  detalhe: string;
}

export const carregarImagem = (src: string): Promise<HTMLImageElement> =>
  new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => falha(new Error('logotipo'));
    img.src = src;
  });

/** Prepara a imagem: cópia de análise (lado maior até 2400 px) e a original, para o arquivo final. */
export const prepararImagem = (img: HTMLImageElement): ImagemAjuste => {
  const escala = Math.min(1, LADO_ANALISE / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * escala));
  c.height = Math.max(1, Math.round(img.naturalHeight * escala));
  const g = c.getContext('2d');
  if (!g) throw new Error('logotipo');
  g.drawImage(img, 0, 0, c.width, c.height);
  return { analise: c, original: img, escala: c.width / img.naturalWidth };
};

/**
 * Recorte automático: o fundo é a cor dos quatro cantos (transparente ou sólida) e o desenho, o que difere dele.
 * Deixa 2% de respiro para o desenho não encostar na borda. Sem desenho, a imagem inteira.
 */
export const aparar = (c: HTMLCanvasElement): Recorte => {
  const { width: w, height: h } = c;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return { x: 0, y: 0, w, h };
  const d = g.getImageData(0, 0, w, h).data;
  const canto = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return [d[i], d[i + 1], d[i + 2], d[i + 3]];
  };
  const cantos = [canto(0, 0), canto(w - 1, 0), canto(0, h - 1), canto(w - 1, h - 1)];
  const transparente = cantos.filter((p) => p[3] < 16).length >= 2;
  const fundo = transparente ? null : [0, 1, 2].map((k) => cantos.reduce((s, p) => s + p[k], 0) / 4);
  const TOLERANCIA = 28;
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 16) continue;
      if (fundo && Math.abs(d[i] - fundo[0]) <= TOLERANCIA && Math.abs(d[i + 1] - fundo[1]) <= TOLERANCIA && Math.abs(d[i + 2] - fundo[2]) <= TOLERANCIA) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return { x: 0, y: 0, w, h };
  const r = Math.round(Math.max(x1 - x0, y1 - y0) * 0.02);
  x0 = Math.max(0, x0 - r);
  y0 = Math.max(0, y0 - r);
  x1 = Math.min(w - 1, x1 + r);
  y1 = Math.min(h - 1, y1 + r);
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
};

export const imagemInteira = (c: HTMLCanvasElement): Recorte => ({ x: 0, y: 0, w: c.width, h: c.height });

export const mesmoRecorte = (a: Recorte, b: Recorte) =>
  Math.round(a.x) === Math.round(b.x) && Math.round(a.y) === Math.round(b.y) && Math.round(a.w) === Math.round(b.w) && Math.round(a.h) === Math.round(b.h);

/** Move um canto (nw, ne, sw, se) sem sair da imagem nem passar do tamanho mínimo. */
export const moverCanto = (c: Recorte, canto: string, dx: number, dy: number, largura: number, altura: number): Recorte => {
  let x = c.x;
  let y = c.y;
  let x2 = c.x + c.w;
  let y2 = c.y + c.h;
  if (canto.includes('w')) x = Math.max(0, Math.min(x + dx, x2 - RECORTE_MINIMO));
  if (canto.includes('e')) x2 = Math.min(largura, Math.max(x2 + dx, x + RECORTE_MINIMO));
  if (canto.includes('n')) y = Math.max(0, Math.min(y + dy, y2 - RECORTE_MINIMO));
  if (canto.includes('s')) y2 = Math.min(altura, Math.max(y2 + dy, y + RECORTE_MINIMO));
  return { x, y, w: x2 - x, h: y2 - y };
};

/** Desloca o recorte inteiro, sem sair da imagem. */
export const moverRecorte = (c: Recorte, dx: number, dy: number, largura: number, altura: number): Recorte => ({
  ...c,
  x: Math.max(0, Math.min(c.x + dx, largura - c.w)),
  y: Math.max(0, Math.min(c.y + dy, altura - c.h)),
});

/**
 * A imagem que vai para o servidor: o recorte (medido na cópia de análise) tirado da original, com o lado maior até
 * 600 px. JPEG ganha fundo branco, como a folha.
 */
export const desenharRecorte = (imagem: ImagemAjuste, recorte: Recorte, tipo: TipoLogotipo): HTMLCanvasElement => {
  const { original } = imagem;
  const k = 1 / imagem.escala;
  // Na original, sem passar da borda (o arredondamento da cópia pode sobrar meio pixel)
  const x = Math.max(0, recorte.x * k);
  const y = Math.max(0, recorte.y * k);
  const c = { x, y, w: Math.min(recorte.w * k, original.naturalWidth - x), h: Math.min(recorte.h * k, original.naturalHeight - y) };
  const escala = Math.min(1, LADO_MAXIMO / Math.max(c.w, c.h));
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(c.w * escala));
  out.height = Math.max(1, Math.round(c.h * escala));
  const g = out.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('logotipo');
  if (tipo === 'image/jpeg') {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, out.width, out.height);
  }
  g.imageSmoothingQuality = 'high';
  g.drawImage(original, c.x, c.y, c.w, c.h, 0, 0, out.width, out.height);
  return out;
};

const paraBlob = (c: HTMLCanvasElement, tipo: TipoLogotipo): Promise<Blob> =>
  new Promise((ok, falha) => c.toBlob((b) => (b ? ok(b) : falha(new Error('logotipo'))), tipo, 0.9));

/** PNG mantém a transparência; se passar de 500 KB, vai em JPEG com fundo branco, bem menor. */
export const gerarArquivo = async (imagem: ImagemAjuste, c: Recorte, tipo: TipoLogotipo): Promise<Blob> => {
  const arquivo = await paraBlob(desenharRecorte(imagem, c, tipo), tipo);
  if (arquivo.size <= TAMANHO_MAXIMO || tipo === 'image/jpeg') return arquivo;
  return paraBlob(desenharRecorte(imagem, c, 'image/jpeg'), 'image/jpeg');
};

/** Tamanho no cabeçalho do PDF, em milímetros: até 50 x 10, proporção mantida (como em lib/exportacao.ts). */
export const medidaNoPdf = (largura: number, altura: number) => {
  const escala = Math.min(PDF_ALTURA_MM / altura, PDF_LARGURA_MM / largura);
  return { largura: largura * escala, altura: altura * escala };
};

const luminancia = (r: number, g: number, b: number) => {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

/** As quatro verificações do ajuste: margens, nitidez na impressão, contraste com o branco e proporção. */
export const verificar = (fonte: HTMLCanvasElement, auto: Recorte, recorte: Recorte, out: HTMLCanvasElement): Verificacao[] => {
  const itens: Verificacao[] = [];
  const margem = 1 - (auto.w * auto.h) / (fonte.width * fonte.height);
  const automatico = mesmoRecorte(recorte, auto);
  if (automatico) {
    itens.push(
      margem > 0.03
        ? { ok: true, titulo: 'Margens removidas', detalhe: `${Math.round(margem * 100)}% da imagem era margem vazia.` }
        : { ok: true, titulo: 'Sem margens sobrando', detalhe: 'O desenho já ocupa a imagem inteira.' },
    );
  } else {
    const sobra = recorte.w * recorte.h > auto.w * auto.h * 1.05;
    itens.push(
      sobra
        ? { ok: false, titulo: 'Recorte com margem', detalhe: 'Sobra espaço vazio, e o desenho fica menor. Use o recorte automático.' }
        : { ok: true, titulo: 'Recorte manual', detalhe: 'Ajustado por você. O recorte automático pode ser restaurado.' },
    );
  }

  const pdf = medidaNoPdf(out.width, out.height);
  const ppp = Math.round(out.height / (pdf.altura / 25.4));
  itens.push(
    ppp >= 250
      ? { ok: true, titulo: 'Nítido na impressão', detalhe: `${ppp} pontos por polegada no PDF.` }
      : { ok: false, titulo: 'Pode sair borrado na impressão', detalhe: `Só ${ppp} pontos por polegada. Envie com pelo menos 600 px de largura.` },
  );

  // Contraste: parte do desenho precisa ter ao menos 3:1 contra o fundo branco. Pixels brancos ou quase brancos ficam
  // fora da conta: são o fundo do próprio arquivo (JPEG) ou partes que não aparecem na folha. Sem nenhum outro pixel,
  // o logotipo é todo branco e o aviso vale.
  const g = out.getContext('2d', { willReadFrequently: true });
  let opacos = 0;
  let visiveis = 0;
  if (g) {
    const d = g.getImageData(0, 0, out.width, out.height).data;
    for (let i = 0; i < d.length; i += 16) {
      if (d[i + 3] < 128) continue;
      if (d[i] >= 245 && d[i + 1] >= 245 && d[i + 2] >= 245) continue;
      opacos++;
      if (1.05 / (luminancia(d[i], d[i + 1], d[i + 2]) + 0.05) >= 3) visiveis++;
    }
  }
  itens.push(
    opacos && visiveis / opacos >= 0.04
      ? { ok: true, titulo: 'Visível no fundo branco', detalhe: 'Os relatórios e a tela de escolha usam fundo branco.' }
      : { ok: false, titulo: 'Claro demais para o fundo branco', detalhe: 'Envie a versão colorida ou escura do logotipo.' },
  );

  const proporcao = out.width / out.height;
  itens.push(
    proporcao > 4.5
      ? { ok: false, titulo: 'Muito alongado', detalhe: 'No quadro da tela de escolha ficará pequeno. Prefira a versão com o símbolo.' }
      : proporcao < 0.75
        ? { ok: false, titulo: 'Formato vertical', detalhe: 'No PDF ficará com só 10 mm de altura. Prefira a versão horizontal.' }
        : { ok: true, titulo: 'Proporção adequada', detalhe: `${Math.round(pdf.largura)} × ${Math.round(pdf.altura)} mm no PDF.` },
  );
  return itens;
};

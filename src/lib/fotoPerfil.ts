// Preparo das fotos (perfil e cadastros) antes do envio (docs/contrato-foto-perfil.md): PNG, JPEG ou WebP; até 500 KB no servidor.
export const TIPOS_FOTO = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const ACCEPT_FOTO = TIPOS_FOTO.join(',');
const MAX_ORIGINAL = 10 * 1024 * 1024;
const MAX_ENVIO = 500 * 1024;
// Avatares têm até 96 px na tela (192 px em tela de alta densidade): 320 px sobra e deixa a foto com 10 a 20 KB
const LADO_MAXIMO = 320;

export const MSG_FORMATO_FOTO = 'Formato não aceito. Envie uma imagem PNG, JPEG ou WebP.';

const paraBlob = (canvas: HTMLCanvasElement, tipo: 'image/webp' | 'image/jpeg', qualidade: number): Promise<Blob | null> =>
  new Promise((ok) => canvas.toBlob(ok, tipo, qualidade));

/** WebP; o navegador que não gera WebP (devolve PNG no lugar) fica com JPEG. */
const comprimir = async (canvas: HTMLCanvasElement, qualidade: number): Promise<Blob | null> => {
  const webp = await paraBlob(canvas, 'image/webp', qualidade);
  if (webp?.type === 'image/webp') return webp;
  return paraBlob(canvas, 'image/jpeg', qualidade);
};

/**
 * Confere tipo e tamanho e reduz a imagem (lado maior de 320 px, WebP ou JPEG) até caber em 500 KB.
 * Lança Error com a mensagem para o usuário.
 */
export const prepararFoto = async (arquivo: File): Promise<Blob> => {
  if (!(TIPOS_FOTO as readonly string[]).includes(arquivo.type)) throw new Error(MSG_FORMATO_FOTO);
  if (arquivo.size > MAX_ORIGINAL) throw new Error('A imagem deve ter no máximo 10 MB.');

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(arquivo);
  } catch {
    throw new Error('Não foi possível ler a imagem. Envie outro arquivo.');
  }
  try {
    const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * escala));
    canvas.height = Math.max(1, Math.round(bitmap.height * escala));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Não foi possível ler a imagem. Envie outro arquivo.');
    // Fundo branco: o JPEG não tem transparência, e o avatar fica igual nos dois formatos
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const q of [0.82, 0.7, 0.6, 0.5]) {
      const blob = await comprimir(canvas, q);
      if (blob && blob.size <= MAX_ENVIO) return blob;
    }
    throw new Error('A foto deve ter no máximo 500 KB.');
  } finally {
    bitmap.close();
  }
};

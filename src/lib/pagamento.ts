// Só caracteres de base64: o texto vai dentro de um data: URL de imagem
const ehBase64 = (s: string) => /^[A-Za-z0-9+/]+={0,2}$/.test(s);

/**
 * QR Code do Pix pronto para `data:image/png;base64,`, ou null se não der para confiar. Encoders de base64 costumam
 * quebrar a linha a cada 76 caracteres (CR LF): sem tirar os espaços, o QR sumiria.
 */
export const qrPixBase64 = (s: string | null | undefined): string | null => {
  const limpo = s ? s.replace(/\s+/g, '') : '';
  return limpo && ehBase64(limpo) ? limpo : null;
};

/** Linha digitável de 47 dígitos nos blocos do boleto bancário; outro tamanho (convênio) fica como veio. */
export const formatarLinhaDigitavel = (d: string) =>
  /^\d{47}$/.test(d)
    ? `${d.slice(0, 5)}.${d.slice(5, 10)} ${d.slice(10, 15)}.${d.slice(15, 21)} ${d.slice(21, 26)}.${d.slice(26, 32)} ${d.slice(32, 33)} ${d.slice(33)}`
    : d;

/** Logotipo da clínica no cabeçalho dos PDFs (relatórios e orçamento). */
import type { jsPDF } from 'jspdf';

export interface LogoPdf {
  dataUrl: string;
  formato: 'PNG' | 'JPEG';
  largura: number;
  altura: number;
}

/**
 * Desenha o logotipo com a proporção mantida, dentro de `alturaMax` x `larguraMax` (mm) e centrado em `centroY`.
 * Devolve a largura ocupada; 0 quando não há logotipo ou o jsPDF recusa a imagem (arquivo corrompido ou formato
 * inesperado), para quem chama seguir sem ele.
 */
export const desenharLogoClinica = (
  doc: jsPDF,
  logo: LogoPdf | null | undefined,
  { x, centroY, alturaMax, larguraMax }: { x: number; centroY: number; alturaMax: number; larguraMax: number },
): number => {
  if (!logo || logo.largura <= 0 || logo.altura <= 0) return 0;
  const escala = Math.min(alturaMax / logo.altura, larguraMax / logo.largura);
  const altura = logo.altura * escala;
  const largura = logo.largura * escala;
  try {
    doc.addImage(logo.dataUrl, logo.formato, x, centroY - altura / 2, largura, altura, 'logo-clinica', 'SLOW');
    return largura;
  } catch {
    return 0;
  }
};

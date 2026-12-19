/**
 * Contas de dinheiro em centavos inteiros: somar reais em ponto flutuante acumula erro (0,1 + 0,2 vira 0,30000000000000004).
 */

/** Reais para centavos inteiros, meio para cima, a partir da forma decimal do número (1.005 vira 101, não 100). */
export const paraCentavos = (valor: number | null | undefined): number => {
  const v = valor ?? 0;
  const deslocado = Number(`${v}e2`);
  return Math.round(Number.isFinite(deslocado) ? deslocado : v * 100);
};

export const deCentavos = (centavos: number): number => centavos / 100;

/** Soma em centavos e devolve em reais. */
export const somarReais = (valores: readonly (number | null | undefined)[]): number =>
  deCentavos(valores.reduce<number>((s, v) => s + paraCentavos(v), 0));

/** a - b, em centavos, devolvido em reais. */
export const subtrairReais = (a: number | null | undefined, b: number | null | undefined): number =>
  deCentavos(paraCentavos(a) - paraCentavos(b));

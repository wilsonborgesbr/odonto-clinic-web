import { formatCurrency } from './utils';

/** Reais para centavos inteiros, meio para cima, a partir da forma decimal do número (1.005 vira 101, não 100). */
const paraCentavos = (valor: number): number => {
  const deslocado = Number(`${valor}e2`);
  return Math.round(Number.isFinite(deslocado) ? deslocado : valor * 100);
};

/**
 * Mesma divisão do backend (util/Parcelamento): as primeiras parcelas recebem total/N arredondado a 2 casas
 * (meio para cima) e a última absorve a diferença, então a soma bate exato com o total. Se o total for pequeno
 * demais para N parcelas, a base é truncada para a última nunca ficar negativa. Valores em reais.
 */
export const dividirParcelas = (total: number, parcelas: number): number[] => {
  const n = Math.max(1, Math.floor(parcelas));
  const totalC = paraCentavos(total);
  let baseC = Math.floor((2 * totalC + n) / (2 * n));
  if (totalC > 0 && baseC * (n - 1) > totalC) baseC = Math.floor(totalC / n);
  const ultimaC = totalC - baseC * (n - 1);
  return [...Array<number>(n - 1).fill(baseC / 100), ultimaC / 100];
};

/** "3x de R$ 33,33" quando a divisão é exata; "2x de R$ 33,33 + 1x de R$ 33,34" quando a última difere. */
export const resumoParcelas = (total: number, parcelas: number): string => {
  const valores = dividirParcelas(total, parcelas);
  const base = valores[0];
  const ultima = valores[valores.length - 1];
  if (valores.length === 1 || base === ultima) return `${valores.length}x de ${formatCurrency(base)}`;
  return `${valores.length - 1}x de ${formatCurrency(base)} + 1x de ${formatCurrency(ultima)}`;
};

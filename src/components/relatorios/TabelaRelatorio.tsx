import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface ColunaTabela<T> {
  id: string;
  titulo: string;
  /** Alinha à direita e usa algarismos de largura fixa. */
  numerica?: boolean;
  render: (linha: T) => ReactNode;
}

interface TabelaRelatorioProps<T> {
  /** Legenda da tabela (lida pelo leitor de tela). */
  legenda: string;
  colunas: ColunaTabela<T>[];
  linhas: T[];
  chave: (linha: T) => string;
  /** Linha de total, em negrito (mesmas colunas). */
  total?: T;
}

/**
 * Tabela analítica: a partir de md é uma tabela de verdade (com rolagem só dentro do cartão se faltar largura); no
 * celular cada linha vira um bloco com a primeira coluna de título e as demais em pares rótulo e valor.
 */
export const TabelaRelatorio = <T,>({ legenda, colunas, linhas, chave, total }: TabelaRelatorioProps<T>) => {
  const [primeira, ...resto] = colunas;
  const todas = total ? [...linhas, total] : linhas;
  return (
    <>
      <div className="hidden min-w-0 overflow-x-auto md:block">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{legenda}</caption>
          <thead>
            <tr className="border-b border-bokka-border text-left text-xs font-semibold text-bokka-ink-3">
              {colunas.map((c) => (
                <th
                  key={c.id}
                  scope="col"
                  className={cn('whitespace-nowrap px-2.5 py-2.5 first:pl-0 last:pr-0', c.numerica && 'text-right')}
                >
                  {c.titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {todas.map((l, i) => {
              const ehTotal = !!total && i === todas.length - 1;
              return (
                <tr
                  key={ehTotal ? 'total' : chave(l)}
                  className={cn(
                    'border-b border-bokka-border last:border-b-0',
                    ehTotal && 'border-t-2 border-t-bokka-border-strong font-semibold',
                  )}
                >
                  {colunas.map((c, j) => {
                    const Celula = j === 0 ? 'th' : 'td';
                    return (
                      <Celula
                        key={c.id}
                        scope={j === 0 ? 'row' : undefined}
                        className={cn(
                          // Texto (nome longo) quebra linha; número não
                          'px-2.5 py-2.5 text-left first:pl-0 last:pr-0',
                          c.numerica ? 'whitespace-nowrap' : 'min-w-28',
                          j === 0 ? 'font-medium text-bokka-ink' : 'text-bokka-ink-2',
                          ehTotal && 'font-semibold text-bokka-ink',
                          c.numerica && 'text-right tabular-nums',
                        )}
                      >
                        {c.render(l)}
                      </Celula>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-bokka-border md:hidden" aria-label={legenda}>
        {todas.map((l, i) => {
          const ehTotal = !!total && i === todas.length - 1;
          return (
            <li key={ehTotal ? 'total' : chave(l)} className="py-3 first:pt-0 last:pb-0">
              <p className={cn('text-sm text-bokka-ink', ehTotal ? 'font-bold' : 'font-semibold')}>
                {primeira.render(l)}
              </p>
              <dl className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1.5">
                {resto.map((c) => {
                  // Célula vazia (ex.: ações e participação na linha de total) não vira um rótulo sem valor
                  const valor = c.render(l);
                  if (valor == null || valor === '' || valor === false) return null;
                  return (
                    <div key={c.id} className="min-w-0">
                      <dt className="text-xs text-bokka-ink-3">{c.titulo}</dt>
                      <dd className="break-words text-sm font-medium tabular-nums text-bokka-ink">{valor}</dd>
                    </div>
                  );
                })}
              </dl>
            </li>
          );
        })}
      </ul>
    </>
  );
};

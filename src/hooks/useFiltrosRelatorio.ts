import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { hojeBrasilIso } from '../lib/fusoBrasil';
import { ehAtalho, periodoDoAtalho, umAnoAntes, validarPeriodo, type AtalhoPeriodo } from '../lib/relatorios';
import type { ComparacaoRelatorio, GranularidadeRelatorio, PeriodoRelatorio } from '../types';

interface OpcoesFiltros {
  /** Atalhos oferecidos na tela; o primeiro que não for Personalizado é o padrão. */
  atalhos: AtalhoPeriodo[];
  /** Comparações oferecidas (vazio: a tela não compara). No Start do faturamento, só NENHUM e ANTERIOR. */
  comparacoes: ComparacaoRelatorio[];
  /**
   * Para conferir o teto do período e o da comparação (731 dias no diário, 60 meses no mensal). Uma função decide
   * pela duração do período, como o faturamento, que abre por dia nos períodos curtos.
   */
  granularidade?: GranularidadeRelatorio | ((p: PeriodoRelatorio) => GranularidadeRelatorio);
}

export interface FiltrosRelatorio {
  atalho: AtalhoPeriodo;
  /** Datas digitadas no Personalizado (podem estar incompletas). */
  deCampo: string;
  ateCampo: string;
  comparar: ComparacaoRelatorio;
  compDe: string;
  compAte: string;
  /** Período pronto para a API; null enquanto o Personalizado estiver incompleto ou inválido. */
  periodo: PeriodoRelatorio | null;
  /** Período de comparação pronto (só no CUSTOM). */
  periodoComparacao: PeriodoRelatorio | null;
  erroPeriodo: string | null;
  erroComparacao: string | null;
  /** Granularidade que vale para o período atual. */
  granularidade: GranularidadeRelatorio;
  /** Tudo certo para consultar. */
  valido: boolean;
  trocarAtalho: (a: AtalhoPeriodo) => void;
  trocarData: (campo: 'de' | 'ate', valor: string) => void;
  trocarComparar: (c: ComparacaoRelatorio) => void;
  trocarDataComparacao: (campo: 'compDe' | 'compAte', valor: string) => void;
  /** Parâmetros próprios da tela (granularidade, previsto, faixa...). */
  ler: (chave: string) => string | null;
  gravar: (valores: Record<string, string | null>) => void;
}

/**
 * Filtros de período e comparação dos relatórios, guardados na URL (o botão voltar e um link copiado mantêm o
 * recorte). Valor inválido ou não oferecido na URL volta ao padrão.
 */
export const useFiltrosRelatorio = ({ atalhos, comparacoes, granularidade = 'MES' }: OpcoesFiltros): FiltrosRelatorio => {
  const [params, setParams] = useSearchParams();
  const hoje = useMemo(() => hojeBrasilIso(), []);
  const padrao = atalhos.find((a) => a !== 'PERSONALIZADO') ?? 'MES_ATUAL';

  const bruto = params.get('periodo');
  const atalho: AtalhoPeriodo = ehAtalho(bruto) && atalhos.includes(bruto) ? bruto : padrao;
  const brutoComparar = params.get('comparar') as ComparacaoRelatorio | null;
  const comparar: ComparacaoRelatorio =
    brutoComparar && comparacoes.includes(brutoComparar) && brutoComparar !== 'NENHUM' ? brutoComparar : 'NENHUM';
  const deCampo = params.get('de') ?? '';
  const ateCampo = params.get('ate') ?? '';
  const compDe = params.get('compDe') ?? '';
  const compAte = params.get('compAte') ?? '';

  const gravar = useCallback(
    (valores: Record<string, string | null>) => {
      setParams(
        (atual) => {
          const novo = new URLSearchParams(atual);
          for (const [k, v] of Object.entries(valores)) {
            if (v == null || v === '') novo.delete(k);
            else novo.set(k, v);
          }
          return novo;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const resolver = typeof granularidade === 'function' ? granularidade : () => granularidade;
  const doAtalho = periodoDoAtalho(atalho, hoje, comparar !== 'NENHUM');
  const base = doAtalho ?? { de: deCampo, ate: ateCampo };
  const erroPeriodo = validarPeriodo(base.de, base.ate, resolver(base));
  const periodo = erroPeriodo ? null : base;
  // A comparação segue a granularidade do período principal: no diário, o teto dela também é de 731 dias
  const granularidadeAtual: GranularidadeRelatorio = periodo ? resolver(periodo) : 'MES';

  const erroComparacao =
    comparar === 'CUSTOM'
      ? validarPeriodo(compDe, compAte, granularidadeAtual, 'Informe o período de comparação.')
      : null;
  const periodoComparacao = comparar === 'CUSTOM' && !erroComparacao ? { de: compDe, ate: compAte } : null;

  const trocarAtalho = (a: AtalhoPeriodo) => {
    if (a === 'PERSONALIZADO') {
      // Abre o Personalizado com o período que estava na tela, para só ajustar
      const base = periodo ?? periodoDoAtalho(padrao, hoje, false);
      gravar({ periodo: a, de: base?.de ?? null, ate: base?.ate ?? null });
      return;
    }
    gravar({ periodo: a === padrao ? null : a, de: null, ate: null });
  };

  const trocarComparar = (c: ComparacaoRelatorio) => {
    if (c === 'CUSTOM' && !compDe && periodo) {
      // Sugere o mesmo intervalo um ano antes, que a pessoa ajusta
      gravar({ comparar: c, compDe: umAnoAntes(periodo.de), compAte: umAnoAntes(periodo.ate) });
      return;
    }
    gravar({ comparar: c === 'NENHUM' ? null : c, ...(c === 'CUSTOM' ? {} : { compDe: null, compAte: null }) });
  };

  return {
    atalho,
    deCampo,
    ateCampo,
    comparar,
    compDe,
    compAte,
    periodo,
    periodoComparacao,
    erroPeriodo,
    erroComparacao,
    granularidade: granularidadeAtual,
    valido: !!periodo && !erroComparacao,
    trocarAtalho,
    trocarData: (campo, valor) => gravar({ [campo]: valor }),
    trocarComparar,
    trocarDataComparacao: (campo, valor) => gravar({ [campo]: valor }),
    ler: (chave) => params.get(chave),
    gravar,
  };
};

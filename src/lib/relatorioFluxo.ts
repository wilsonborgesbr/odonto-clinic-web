import { notaDeExcluidos } from './caixa';
import type { CelulaRelatorio, ColunaRelatorio, ItemResumo, RelatorioTabular } from './exportacao';
import { rotuloPeriodo, rotuloPonto } from './relatorios';
import type { RelatorioFluxoCaixaDTO } from '../types';

/** Nada realizado nem previsto no período. */
export const fluxoRelatorioVazio = (d: RelatorioFluxoCaixaDTO): boolean =>
  d.totais.entradas === 0 &&
  d.totais.saidas === 0 &&
  (d.totais.previstoReceber ?? 0) === 0 &&
  (d.totais.previstoPagar ?? 0) === 0;

export const montarRelatorioFluxoCaixa = (
  d: RelatorioFluxoCaixaDTO,
  nomeClinica: string | undefined,
  agora: Date = new Date(),
): RelatorioTabular => {
  const previsto = d.incluirPrevisto;
  const diario = d.granularidade === 'DIA';
  const periodo = rotuloPeriodo(d.periodo);
  const ultimo = d.serie[d.serie.length - 1];

  const colunas: ColunaRelatorio[] = [
    diario ? { titulo: 'Dia', tipo: 'data' } : { titulo: 'Mês', tipo: 'texto' },
    { titulo: 'Entradas (R$)', tipo: 'moeda' },
    { titulo: 'Saídas (R$)', tipo: 'moeda' },
    { titulo: 'Resultado (R$)', tipo: 'moeda' },
    { titulo: 'Saldo acumulado no período (R$)', tipo: 'moeda' },
    ...(previsto
      ? ([
          { titulo: 'Previsto a receber (R$)', tipo: 'moeda' },
          { titulo: 'Previsto a pagar (R$)', tipo: 'moeda' },
          { titulo: 'Saldo projetado (R$)', tipo: 'moeda' },
        ] as ColunaRelatorio[])
      : []),
  ];

  const linhas: CelulaRelatorio[][] = d.serie.map((p) => [
    diario ? p.inicio : rotuloPonto(p, 'MES'),
    p.entradas,
    p.saidas,
    p.resultado,
    p.saldoAcumulado,
    ...(previsto ? [p.previstoReceber, p.previstoPagar, p.saldoProjetado] : []),
  ]);

  // Total: somas do período; nos saldos, o do último ponto (onde o período termina)
  const total: CelulaRelatorio[] = [
    'Total',
    d.totais.entradas,
    d.totais.saidas,
    d.totais.resultado,
    ultimo?.saldoAcumulado ?? null,
    ...(previsto ? [d.totais.previstoReceber, d.totais.previstoPagar, ultimo?.saldoProjetado ?? null] : []),
  ];

  const resumoLista: ItemResumo[] = [
    { rotulo: 'Entradas', valor: d.totais.entradas, tipo: 'moeda' },
    { rotulo: 'Saídas', valor: d.totais.saidas, tipo: 'moeda' },
    { rotulo: 'Resultado', valor: d.totais.resultado, tipo: 'moeda' },
    ...(previsto
      ? ([
          { rotulo: 'Previsto a receber', valor: d.totais.previstoReceber, tipo: 'moeda' },
          { rotulo: 'Previsto a pagar', valor: d.totais.previstoPagar, tipo: 'moeda' },
          { rotulo: 'Resultado com o previsto', valor: d.totais.resultadoPrevisto, tipo: 'moeda' },
        ] as ItemResumo[])
      : []),
  ];

  return {
    titulo: 'Fluxo de caixa',
    contexto: `${periodo} · ${diario ? 'por dia' : 'por mês'} · ${
      previsto ? 'realizado e previsto' : 'só o realizado'
    } · o saldo acumulado começa em zero no início do período e não é o saldo bancário`,
    periodo,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Resultado',
    resumoValor: d.totais.resultado,
    resumoTipo: 'moeda',
    resumoLista,
    colunas,
    linhas,
    total,
    orientacao: previsto ? 'landscape' : 'portrait',
    aba: 'Fluxo de caixa',
    nota: notaDeExcluidos(d.podeIncluirPacientesExcluidos),
    tituloDocumento: `Fluxo de caixa · ${periodo}`,
  };
};

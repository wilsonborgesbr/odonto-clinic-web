import type { CelulaRelatorio, ColunaRelatorio, ItemResumo, RelatorioTabular } from './exportacao';
import { rotuloPeriodo, textoComparacao } from './relatorios';
import { FRASES_CLINICA, type FrasesTermo } from './termoClinica';
import type { IndicadoresAgenda, ProdutividadeDentistaRelatorio, RelatorioProdutividadeDentistasDTO } from '../types';

/** Cadastro do dentista que não existe mais. */
export const NOME_DENTISTA_REMOVIDO = 'Dentista removido do cadastro';

export const nomeDentista = (d: ProdutividadeDentistaRelatorio): string => d.nome ?? NOME_DENTISTA_REMOVIDO;

export const situacaoDentista = (d: ProdutividadeDentistaRelatorio): string =>
  d.nome == null ? 'Removido' : d.ativo ? 'Ativo' : 'Inativo';

/** Nenhum agendamento no período, nem na clínica nem em dentista algum. */
export const produtividadeDentistasVazia = (d: RelatorioProdutividadeDentistasDTO): boolean =>
  d.totais.agendamentos === 0;

const indicadores = (i: IndicadoresAgenda): CelulaRelatorio[] => [
  i.agendamentos,
  i.realizadas,
  i.faltas,
  i.canceladas,
  i.emAberto,
  i.comparecimento ?? 'Não se aplica',
  i.pacientesAtendidos,
];

/** Comparativo entre dentistas: uma linha por dentista e a clínica no total. Sem valores em reais. */
export const montarRelatorioProdutividadeDentistas = (
  d: RelatorioProdutividadeDentistasDTO,
  nomeClinica: string | undefined,
  t: FrasesTermo = FRASES_CLINICA,
  agora: Date = new Date(),
): RelatorioTabular => {
  const comparando = !!d.anterior;
  const periodo = rotuloPeriodo(d.periodo);
  const comparacao = textoComparacao(d.periodoAnterior);

  const colunas: ColunaRelatorio[] = [
    { titulo: 'Dentista', tipo: 'texto' },
    { titulo: 'Situação', tipo: 'texto' },
    { titulo: 'Agendamentos', tipo: 'inteiro' },
    { titulo: 'Realizadas', tipo: 'inteiro' },
    { titulo: 'Faltas', tipo: 'inteiro' },
    { titulo: 'Cancelamentos', tipo: 'inteiro' },
    { titulo: 'Em aberto', tipo: 'inteiro' },
    { titulo: 'Comparecimento (%)', tipo: 'percentual' },
    { titulo: 'Pacientes atendidos', tipo: 'inteiro' },
    ...(comparando
      ? ([
          { titulo: 'Realizadas no período comparado', tipo: 'inteiro' },
          { titulo: 'Variação das realizadas (%)', tipo: 'percentual' },
          { titulo: 'Comparecimento no período comparado (%)', tipo: 'percentual' },
        ] as ColunaRelatorio[])
      : []),
  ];

  const comparacaoDe = (
    anterior: IndicadoresAgenda | null,
    variacaoRealizadas: number | null | undefined,
  ): CelulaRelatorio[] =>
    comparando
      ? [
          anterior?.realizadas ?? null,
          variacaoRealizadas ?? 'Não se aplica',
          anterior ? (anterior.comparecimento ?? 'Não se aplica') : null,
        ]
      : [];

  const linhas: CelulaRelatorio[][] = d.dentistas.map((x) => [
    nomeDentista(x),
    situacaoDentista(x),
    ...indicadores(x.atual),
    ...comparacaoDe(x.anterior, x.variacao?.realizadas),
  ]);

  const total: CelulaRelatorio[] = [
    t.Termo,
    null,
    ...indicadores(d.totais),
    ...comparacaoDe(d.anterior, d.variacao?.realizadas),
  ];

  const resumoLista: ItemResumo[] = [
    { rotulo: 'Agendamentos', valor: d.totais.agendamentos, tipo: 'inteiro' },
    { rotulo: 'Realizadas', valor: d.totais.realizadas, tipo: 'inteiro' },
    { rotulo: 'Faltas', valor: d.totais.faltas, tipo: 'inteiro' },
    { rotulo: 'Cancelamentos', valor: d.totais.canceladas, tipo: 'inteiro' },
    { rotulo: 'Comparecimento', valor: d.totais.comparecimento, tipo: 'percentual' },
    { rotulo: 'Pacientes atendidos', valor: d.totais.pacientesAtendidos, tipo: 'inteiro' },
  ];

  return {
    titulo: 'Produtividade por dentista',
    contexto: [
      periodo,
      comparacao,
      `${t.naTermo}, pacientes atendidos contam uma vez só, mesmo quando passaram por mais de um dentista`,
    ]
      .filter(Boolean)
      .join(' · '),
    periodo,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Realizadas',
    resumoValor: d.totais.realizadas,
    resumoTipo: 'inteiro',
    resumoLista,
    colunas,
    linhas,
    total,
    orientacao: 'landscape',
    aba: 'Produtividade por dentista',
    tituloDocumento: `Produtividade por dentista · ${periodo}`,
  };
};

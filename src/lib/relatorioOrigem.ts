import { notaDeExcluidos } from './caixa';
import type { CelulaRelatorio, ColunaRelatorio, RelatorioTabular } from './exportacao';
import { COMO_CONHECEU_LABEL } from './pacienteLabels';
import { rotuloPeriodo } from './relatorios';
import { FRASES_CLINICA, type FrasesTermo } from './termoClinica';
import type { CanalOrigemPaciente, RelatorioOrigemPacientesDTO } from '../types';

export const NOME_CANAL: Record<CanalOrigemPaciente, string> = {
  ...COMO_CONHECEU_LABEL,
  NAO_INFORMADO: 'Não informado',
};

/** Nenhum paciente novo e nenhuma receita no período. */
export const origemVazia = (d: RelatorioOrigemPacientesDTO): boolean =>
  d.totais.novosPacientes === 0 && (d.totais.receitaLiquida ?? 0) === 0 && (d.totais.pacientesPagantes ?? 0) === 0;

/** Novos pacientes por canal e, para quem vê o financeiro, a receita de cada canal. */
export const montarRelatorioOrigem = (
  d: RelatorioOrigemPacientesDTO,
  nomeClinica: string | undefined,
  t: FrasesTermo = FRASES_CLINICA,
  agora: Date = new Date(),
): RelatorioTabular => {
  const periodo = rotuloPeriodo(d.periodo);
  const receita = d.receitaVisivel;
  const colunas: ColunaRelatorio[] = [
    { titulo: `Como conheceu ${t.aTermo}`, tipo: 'texto' },
    { titulo: 'Novos pacientes', tipo: 'inteiro' },
    { titulo: '% dos novos', tipo: 'percentual' },
    ...(receita
      ? ([
          { titulo: 'Pacientes que pagaram', tipo: 'inteiro' },
          { titulo: 'Receita líquida (R$)', tipo: 'moeda' },
          { titulo: 'Receita dos novos (R$)', tipo: 'moeda' },
          { titulo: '% da receita', tipo: 'percentual' },
        ] as ColunaRelatorio[])
      : []),
  ];
  const linhas: CelulaRelatorio[][] = d.canais.map((c) => [
    NOME_CANAL[c.canal],
    c.novosPacientes,
    c.participacaoNovos ?? 'Não se aplica',
    ...(receita
      ? [c.pacientesPagantes, c.receitaLiquida, c.receitaLiquidaNovos, c.participacaoReceita ?? 'Não se aplica']
      : []),
  ]);
  const total: CelulaRelatorio[] = [
    'Total',
    d.totais.novosPacientes,
    null,
    ...(receita ? [d.totais.pacientesPagantes, d.totais.receitaLiquida, d.totais.receitaLiquidaNovos, null] : []),
  ];

  return {
    titulo: 'Origem de pacientes',
    contexto: [
      periodo,
      'novos pacientes pela data de cadastro',
      ...(receita ? ['receita líquida recebida no período de todos os pacientes de cada canal'] : []),
    ].join(' · '),
    periodo,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Novos pacientes',
    resumoValor: d.totais.novosPacientes,
    resumoTipo: 'inteiro',
    resumoLista: receita
      ? [
          { rotulo: 'Novos pacientes', valor: d.totais.novosPacientes, tipo: 'inteiro' },
          { rotulo: 'Pacientes que pagaram', valor: d.totais.pacientesPagantes, tipo: 'inteiro' },
          { rotulo: 'Receita líquida', valor: d.totais.receitaLiquida, tipo: 'moeda' },
          { rotulo: 'Receita dos novos', valor: d.totais.receitaLiquidaNovos, tipo: 'moeda' },
        ]
      : undefined,
    colunas,
    linhas,
    total,
    orientacao: receita ? 'landscape' : 'portrait',
    aba: 'Origem de pacientes',
    nota: notaDeExcluidos(d.podeIncluirPacientesExcluidos),
    tituloDocumento: `Origem de pacientes · ${periodo}`,
  };
};

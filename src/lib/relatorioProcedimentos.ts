import type { CelulaRelatorio, ColunaRelatorio, RelatorioTabular } from './exportacao';
import { nomeProcLabel, statusLabel } from './procedimentoLabels';
import { inteiro, rotuloPeriodo } from './relatorios';
import type { LinhaProcedimentoRelatorio, NomeProcedimentoEnum, RelatorioProcedimentosDTO } from '../types';

/** Procedimento sem tipo informado. */
export const PROCEDIMENTO_NAO_INFORMADO = 'Não informado';

export const nomeProcedimento = (p: NomeProcedimentoEnum | null): string =>
  p ? (nomeProcLabel[p] ?? p) : PROCEDIMENTO_NAO_INFORMADO;

/** Nenhum orçamento cadastrado nem procedimento concluído no período. */
export const procedimentosVazio = (d: RelatorioProcedimentosDTO): boolean =>
  d.totais.orcamentos === 0 && d.totais.concluidos === 0 && d.totais.concluidosSemData === 0;

export const textoSemData = (n: number): string =>
  n === 1
    ? '1 orçamento do período está concluído sem a data de realização e não entra nos concluídos.'
    : `${inteiro(n)} orçamentos do período estão concluídos sem a data de realização e não entram nos concluídos.`;

/** Uma linha por tipo de procedimento, com a linha de total vinda dos totais do backend (sem somar no navegador). */
export const montarRelatorioProcedimentos = (
  d: RelatorioProcedimentosDTO,
  nomeClinica: string | undefined,
  agora: Date = new Date(),
): RelatorioTabular => {
  const periodo = rotuloPeriodo(d.periodo);
  const colunas: ColunaRelatorio[] = [
    { titulo: 'Procedimento', tipo: 'texto' },
    { titulo: 'Orçamentos', tipo: 'inteiro' },
    { titulo: 'Valor orçado (R$)', tipo: 'moeda' },
    { titulo: 'Convertidos', tipo: 'inteiro' },
    { titulo: 'Valor convertido (R$)', tipo: 'moeda' },
    { titulo: 'Conversão (%)', tipo: 'percentual' },
    { titulo: 'Concluídos', tipo: 'inteiro' },
    { titulo: 'Valor concluído (R$)', tipo: 'moeda' },
  ];
  const linha = (nome: string, l: Omit<LinhaProcedimentoRelatorio, 'procedimento'>): CelulaRelatorio[] => [
    nome,
    l.orcamentos,
    l.valorOrcado,
    l.convertidos,
    l.valorConvertido,
    l.taxaConversao ?? 'Não se aplica',
    l.concluidos,
    l.valorConcluido,
  ];
  const status = d.totais.porStatus.map((s) => `${statusLabel[s.status]} ${inteiro(s.quantidade)}`).join(', ');

  return {
    titulo: 'Procedimentos e conversão de orçamentos',
    contexto: [
      periodo,
      `situação atual dos orçamentos do período: ${status}`,
      ...(d.totais.aprovadosSemAgenda ? [`aprovados ainda sem consulta: ${inteiro(d.totais.aprovadosSemAgenda)}`] : []),
      ...(d.totais.concluidosSemData > 0 ? [textoSemData(d.totais.concluidosSemData)] : []),
    ].join(' · '),
    periodo,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Valor orçado',
    resumoValor: d.totais.valorOrcado,
    resumoTipo: 'moeda',
    resumoLista: [
      { rotulo: 'Orçamentos', valor: d.totais.orcamentos, tipo: 'inteiro' },
      { rotulo: 'Valor orçado', valor: d.totais.valorOrcado, tipo: 'moeda' },
      { rotulo: 'Taxa de conversão', valor: d.totais.taxaConversao, tipo: 'percentual' },
      { rotulo: 'Valor concluído', valor: d.totais.valorConcluido, tipo: 'moeda' },
    ],
    colunas,
    linhas: d.procedimentos.map((p) => linha(nomeProcedimento(p.procedimento), p)),
    total: linha('Total', d.totais),
    orientacao: 'landscape',
    aba: 'Procedimentos',
    tituloDocumento: `Procedimentos e conversão de orçamentos · ${periodo}`,
  };
};

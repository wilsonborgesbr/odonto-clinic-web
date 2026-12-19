import type { RelatorioTabular } from './exportacao';
import { dataBr } from './produtividade';
import { inteiro, rotuloPeriodo } from './relatorios';
import type { MesesSemConsulta, PacienteInativoRelatorio, RelatorioRetencaoDTO } from '../types';

export const OPCOES_SEM_CONSULTA: MesesSemConsulta[] = [6, 12];

export const ehMesesSemConsulta = (v: number): v is MesesSemConsulta => v === 6 || v === 12;

/** Cadastro do paciente que não existe mais. */
export const NOME_PACIENTE_REMOVIDO = 'Paciente removido do cadastro';

export const nomeInativo = (p: PacienteInativoRelatorio): string => p.pacienteNome ?? NOME_PACIENTE_REMOVIDO;

export const textoMesesSemConsulta = (n: MesesSemConsulta): string => (n === 12 ? 'Mais de 12 meses' : 'Mais de 6 meses');

/** Ninguém atendido no período e ninguém na lista de inativos. */
export const retencaoVazia = (d: RelatorioRetencaoDTO): boolean =>
  d.totais.pacientesAtendidos === 0 && d.inativos.totalItens === 0;

/** Retorno no período e a lista de inativos (todas as páginas, buscadas antes de exportar). */
export const montarRelatorioRetencao = (
  d: RelatorioRetencaoDTO,
  itens: PacienteInativoRelatorio[],
  nomeClinica: string | undefined,
  agora: Date = new Date(),
): RelatorioTabular => {
  const periodo = rotuloPeriodo(d.periodo);
  const total = d.inativos.totalItens;
  return {
    titulo: 'Retenção de pacientes',
    contexto: [
      `Retorno em ${periodo.charAt(0).toLowerCase()}${periodo.slice(1)}`,
      `lista de pacientes sem consulta realizada desde ${dataBr(d.semConsultaDesde)} (${d.semConsultaHa} meses), sem retorno marcado`,
      ...(itens.length < total ? [`lista com os primeiros ${inteiro(itens.length)} de ${inteiro(total)} pacientes`] : []),
    ].join(' · '),
    periodo,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Taxa de retorno',
    resumoValor: d.totais.taxaRetorno,
    resumoTipo: 'percentual',
    resumoLista: [
      { rotulo: 'Pacientes atendidos', valor: d.totais.pacientesAtendidos, tipo: 'inteiro' },
      { rotulo: 'Com retorno', valor: d.totais.pacientesComRetorno, tipo: 'inteiro' },
      { rotulo: 'Taxa de retorno', valor: d.totais.taxaRetorno, tipo: 'percentual' },
      { rotulo: 'Sem consulta', valor: total, tipo: 'inteiro' },
    ],
    colunas: [
      { titulo: 'Paciente', tipo: 'texto' },
      { titulo: 'Última consulta', tipo: 'data' },
      { titulo: 'Dias sem consulta', tipo: 'inteiro' },
      { titulo: 'Consultas realizadas', tipo: 'inteiro' },
    ],
    linhas: itens.map((p) => [nomeInativo(p), p.ultimaConsulta, p.diasSemConsulta, p.consultasRealizadas]),
    aba: 'Retenção',
    tituloDocumento: `Retenção de pacientes · ${periodo}`,
  };
};

import type { CelulaRelatorio, ColunaRelatorio, ItemResumo, RelatorioTabular } from './exportacao';
import { somarReais } from './dinheiro';
import { somarDias } from './produtividade';
import { inteiro } from './relatorios';
import type { FaixaAtraso, FiltroFaixaAtraso, RelatorioInadimplenciaDTO, TituloEmAtraso } from '../types';

export const FAIXAS_ATRASO: FaixaAtraso[] = ['ATE_30', '31_60', '61_90', 'MAIS_90'];

export const NOME_FAIXA: Record<FaixaAtraso, string> = {
  ATE_30: 'Até 30 dias',
  '31_60': '31 a 60 dias',
  '61_90': '61 a 90 dias',
  MAIS_90: 'Mais de 90 dias',
};

export const NOME_FILTRO_FAIXA: Record<FiltroFaixaAtraso, string> = { TODAS: 'Todas', ...NOME_FAIXA };

export const ehFiltroFaixa = (v: string | null): v is FiltroFaixaAtraso => !!v && v in NOME_FILTRO_FAIXA;

/** Cadastro do paciente que não existe mais. */
export const NOME_PACIENTE_REMOVIDO = 'Paciente removido do cadastro';

export const nomePaciente = (t: TituloEmAtraso): string => t.pacienteNome ?? NOME_PACIENTE_REMOVIDO;

/** "2 de 5", "Parcela 2" ou "Não informada". */
export const textoParcela = (t: TituloEmAtraso): string => {
  // A conta à vista é gravada com uma parcela e sem a parcela atual
  if (t.parcelaAtual == null) return t.numeroParcelas === 1 ? 'Parcela única' : 'Não informada';
  return t.numeroParcelas == null ? `Parcela ${t.parcelaAtual}` : `${t.parcelaAtual} de ${t.numeroParcelas}`;
};

export const textoDias = (dias: number): string => `${inteiro(dias)} ${dias === 1 ? 'dia' : 'dias'}`;

/** dd/mm/aaaa de uma data AAAA-MM-DD. */
export const dataCurta = (iso: string): string => {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
};

export const inadimplenciaVazia = (d: RelatorioInadimplenciaDTO): boolean => d.totais.titulos === 0;

export const inadimplenciaResumida = (d: RelatorioInadimplenciaDTO): boolean => d.modo === 'RESUMIDO';

/**
 * Contas em atraso numa tabela (todas as páginas, buscadas antes de exportar). No modo completo o resumo traz a taxa
 * e as quatro faixas; no resumido, o valor, as contas e os pacientes.
 */
export const montarRelatorioInadimplencia = (
  d: RelatorioInadimplenciaDTO,
  itens: TituloEmAtraso[],
  nomeClinica: string | undefined,
  agora: Date = new Date(),
): RelatorioTabular => {
  const resumido = inadimplenciaResumida(d);
  const filtrando = !!d.faixa && d.faixa !== 'TODAS';
  const corte = d.ate === d.hoje ? `Data de corte: hoje, ${dataCurta(d.ate)}` : `Data de corte: ${dataCurta(d.ate)}`;

  const colunas: ColunaRelatorio[] = [
    { titulo: 'Paciente', tipo: 'texto' },
    { titulo: 'Parcela', tipo: 'texto' },
    { titulo: 'Vencimento', tipo: 'data' },
    { titulo: 'Dias de atraso', tipo: 'inteiro' },
    ...(resumido ? [] : ([{ titulo: 'Faixa de atraso', tipo: 'texto' }] as ColunaRelatorio[])),
    { titulo: 'Valor total (R$)', tipo: 'moeda' },
    { titulo: 'Valor pago (R$)', tipo: 'moeda' },
    { titulo: 'Saldo em atraso (R$)', tipo: 'moeda' },
  ];

  const linhas: CelulaRelatorio[][] = itens.map((t) => [
    nomePaciente(t),
    textoParcela(t),
    t.dataVencimento,
    t.diasAtraso,
    ...(resumido ? [] : [t.faixa ? NOME_FAIXA[t.faixa] : null]),
    t.valorTotal,
    t.valorPago,
    t.saldo,
  ]);

  const soma = (k: 'valorTotal' | 'valorPago' | 'saldo') => somarReais(itens.map((t) => t[k]));
  const total: CelulaRelatorio[] = [
    filtrando && d.faixa ? `Total (${NOME_FILTRO_FAIXA[d.faixa].toLowerCase()})` : 'Total',
    null,
    null,
    null,
    ...(resumido ? [] : [null]),
    soma('valorTotal'),
    soma('valorPago'),
    soma('saldo'),
  ];

  const resumoLista: ItemResumo[] = resumido
    ? [
        { rotulo: 'Valor em atraso', valor: d.totais.valorEmAtraso, tipo: 'moeda' },
        { rotulo: 'Contas em atraso', valor: d.totais.titulos, tipo: 'inteiro' },
        { rotulo: 'Pacientes', valor: d.totais.pacientes, tipo: 'inteiro' },
      ]
    : [
        { rotulo: 'Valor em atraso', valor: d.totais.valorEmAtraso, tipo: 'moeda' },
        { rotulo: 'Taxa de inadimplência', valor: d.taxa?.percentual ?? null, tipo: 'percentual' },
        ...FAIXAS_ATRASO.map(
          (f): ItemResumo => ({
            rotulo: NOME_FAIXA[f],
            valor: d.faixas?.find((x) => x.faixa === f)?.valor ?? 0,
            tipo: 'moeda',
          }),
        ),
      ];

  const contas = `${inteiro(d.totais.titulos)} ${d.totais.titulos === 1 ? 'conta' : 'contas'} de ${inteiro(d.totais.pacientes)} ${
    d.totais.pacientes === 1 ? 'paciente' : 'pacientes'
  }`;

  return {
    titulo: 'Inadimplência',
    contexto: [
      corte,
      ...(resumido ? [] : [contas]),
      ...(filtrando && d.faixa ? [`lista só com ${NOME_FILTRO_FAIXA[d.faixa].toLowerCase()} de atraso`] : []),
      // Exportação acima do teto: o arquivo diz que a lista não está completa
      ...(itens.length < d.titulos.totalItens
        ? [`lista com as primeiras ${inteiro(itens.length)} de ${inteiro(d.titulos.totalItens)} contas`]
        : []),
      'dias de atraso contados até hoje',
    ].join(' · '),
    // Linha "Período:" do Excel
    // Mesmo critério do backend: com o corte em hoje, só entram as vencidas até ontem (a que vence hoje ainda não atrasou)
    periodo:
      d.ate === d.hoje
        ? `vencidas até ${dataCurta(somarDias(d.hoje, -1))} (data de corte: hoje)`
        : `vencidas até ${dataCurta(d.ate)} (data de corte)`,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Valor em atraso',
    resumoValor: d.totais.valorEmAtraso,
    resumoTipo: 'moeda',
    resumoLista,
    colunas,
    linhas,
    total,
    orientacao: resumido ? 'portrait' : 'landscape',
    aba: 'Inadimplência',
    tituloDocumento: `Inadimplência · ${corte}`,
  };
};

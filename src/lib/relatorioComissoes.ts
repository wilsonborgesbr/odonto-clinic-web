import { ApiError } from './api';
import type { CelulaRelatorio, ColunaRelatorio, RelatorioTabular } from './exportacao';
import { deCentavos, paraCentavos, somarReais } from './dinheiro';
import { dataBr } from './produtividade';
import { nomeProcLabel } from './procedimentoLabels';
import { NAO_SE_APLICA, inteiro, moeda, rotuloPeriodo } from './relatorios';
import type {
  AjusteComissao,
  BaseComissao,
  EscopoRegraComissao,
  EspecialidadeEnum,
  FaturamentoDentistaBase,
  FechamentoComissaoDTO,
  ItemComissao,
  ModeloRemuneracao,
  MotivoAjusteComissao,
  NomeProcedimentoEnum,
  OrigemPercentual,
  PeriodoRelatorio,
  RegraComissao,
  RelatorioComissoesDTO,
  RelatorioFaturamentoDentistasDTO,
  SituacaoDiaria,
  StatusFechamentoComissao,
  TipoDiaria,
  TipoItemComissao,
} from '../types';

// Fase 3: comissões de dentistas parceiros e faturamento por dentista (docs/contrato-modulo-relatorios.md, 14 a 23).

// ============ RÓTULOS ============

export const TITULO_COMISSOES = 'Comissões de dentistas';
export const DESCRICAO_COMISSOES =
  'Comissões de cada dentista parceiro no período, pelo percentual sobre os procedimentos e pelas diárias de atendimento: o que já foi fechado, o que falta fechar e os ajustes de estornos e contestações.';

export const NOME_BASE: Record<BaseComissao, string> = {
  RECEBIDO_LIQUIDO: 'Recebido líquido',
  RECEBIDO_BRUTO: 'Recebido bruto',
  PRODUZIDO: 'Produzido',
};

export const EXPLICACAO_BASE: Record<BaseComissao, string> = {
  RECEBIDO_LIQUIDO:
    'Sobre o valor que o paciente pagou, já sem a taxa do Asaas, no dia do recebimento. Não paga comissão de conta em aberto.',
  RECEBIDO_BRUTO: 'Sobre o valor que o paciente pagou, antes da taxa do Asaas, no dia do recebimento.',
  PRODUZIDO: 'Sobre o valor do procedimento concluído, na data de realização, tenha o paciente pagado ou não.',
};

export const ORDEM_BASES: BaseComissao[] = ['RECEBIDO_LIQUIDO', 'RECEBIDO_BRUTO', 'PRODUZIDO'];

export const NOME_MOTIVO_AJUSTE: Record<MotivoAjusteComissao, string> = {
  ESTORNO: 'Ajuste por estorno ou contestação de período anterior',
  VALOR_ALTERADO: 'Ajuste por valor alterado depois do fechamento',
  EXCLUIDO: 'Ajuste por lançamento excluído depois do fechamento',
  PROCEDIMENTO_ALTERADO: 'Ajuste por procedimento que deixou de estar concluído',
};

/** Ajuste de uma diária: o backend manda só o diariaId (o tipo pode não vir). */
export const ehAjusteDiaria = (a: AjusteComissao): boolean => a.tipo === 'DIARIA' || Boolean(a.diariaId);

/** Motivo do ajuste, com o texto próprio quando é de uma diária alterada ou excluída depois de fechada. */
export const nomeMotivoAjuste = (a: AjusteComissao): string => {
  if (!ehAjusteDiaria(a)) return NOME_MOTIVO_AJUSTE[a.motivo];
  if (a.motivo === 'EXCLUIDO') return 'Ajuste por diária excluída depois do fechamento';
  if (a.motivo === 'VALOR_ALTERADO') return 'Ajuste por diária alterada depois do fechamento';
  return NOME_MOTIVO_AJUSTE[a.motivo];
};

/** Motivo curto para tabelas e arquivos. */
export const MOTIVO_CURTO: Record<MotivoAjusteComissao, string> = {
  ESTORNO: 'Estorno ou contestação',
  VALOR_ALTERADO: 'Valor alterado',
  EXCLUIDO: 'Lançamento excluído',
  PROCEDIMENTO_ALTERADO: 'Procedimento reaberto',
};

export const NOME_TIPO_ITEM: Record<TipoItemComissao, string> = {
  RECEBIMENTO: 'Recebimento',
  RECEBIMENTO_LEGADO: 'Recebimento anterior ao histórico',
  PROCEDIMENTO: 'Procedimento concluído',
  DIARIA: 'Diária de atendimento',
};

export const NOME_STATUS_FECHAMENTO: Record<StatusFechamentoComissao, string> = {
  FECHADO: 'Fechado',
  PAGO: 'Pago',
  CANCELADO: 'Cancelado',
};

export const SEM_DENTISTA = 'Sem dentista vinculado';

export const PACIENTE_NAO_INFORMADO = 'Paciente não informado';

export const origemDoItem = (i: ItemComissao): string =>
  i.disputaGanha
    ? 'Disputa de contestação ganha'
    : i.tipo === 'DIARIA' && i.tipoDiaria
      ? `${NOME_TIPO_ITEM.DIARIA} (${NOME_TIPO_DIARIA[i.tipoDiaria].toLowerCase()})`
      : NOME_TIPO_ITEM[i.tipo];

// ============ MODELO DE REPASSE E DIÁRIAS (etapa 1 da remuneração, seções 25 a 28) ============

/** Modelos oferecidos na tela, nesta ordem. VALOR_FIXO fica para a etapa 3 (aparece como "Em breve"). */
export const ORDEM_MODELOS: ModeloRemuneracao[] = ['NENHUM', 'PERCENTUAL', 'DIARIA', 'MISTO'];

export const NOME_MODELO: Record<ModeloRemuneracao, string> = {
  NENHUM: 'Sem comissão',
  PERCENTUAL: 'Percentual',
  DIARIA: 'Diária',
  MISTO: 'Diária mais percentual',
};

export const EXPLICACAO_MODELO: Record<ModeloRemuneracao, string> = {
  NENHUM: 'O dentista não recebe comissão nem diária pelo Bokka.',
  PERCENTUAL: 'Recebe um percentual sobre os procedimentos, pela base de cálculo da clínica.',
  DIARIA: 'Recebe um valor fixo por dia de atendimento, inteiro ou meia diária. Os procedimentos não geram percentual.',
  MISTO: 'Recebe a diária pelos dias de atendimento e, se informado, também um percentual sobre os procedimentos.',
};

export const NOME_TIPO_DIARIA: Record<TipoDiaria, string> = { INTEIRA: 'Inteira', MEIA: 'Meia diária' };

export const NOME_SITUACAO_DIARIA: Record<SituacaoDiaria, string> = {
  ABERTA: 'A fechar',
  FECHADA: 'Em fechamento',
  PAGA: 'Paga',
};

export const recebeDiaria = (m: ModeloRemuneracao): boolean => m === 'DIARIA' || m === 'MISTO';

// ---------------------------------------------------------------- regras (etapa 2, seções 30 a 33)

export const NOME_ESPECIALIDADE: Record<EspecialidadeEnum, string> = {
  CLINICO_GERAL: 'Clínico geral',
  ESTETICA: 'Estética',
  ENDODONTIA: 'Endodontia',
  PERIODONTIA: 'Periodontia',
  CIRURGIA: 'Cirurgia',
  IMPLANTODONTIA: 'Implantodontia',
  PROTESE: 'Prótese',
  ORTODONTIA: 'Ortodontia',
  ODONTOPEDIATRIA: 'Odontopediatria',
  RADIOLOGIA: 'Radiologia',
};

export const NOME_ORIGEM_PERCENTUAL: Record<OrigemPercentual, string> = {
  MANUAL: 'Ajuste manual',
  PROCEDIMENTO: 'Regra do procedimento',
  ESPECIALIDADE: 'Regra da especialidade',
  PADRAO: 'Padrão do dentista',
};

/** As regras só geram comissão nos modelos com percentual (seção 31). */
export const usaPercentual = (m: ModeloRemuneracao): boolean => m === 'PERCENTUAL' || m === 'MISTO';

export const PRIORIDADE_REGRAS =
  'Vale primeiro o ajuste feito à mão na ficha do procedimento, depois a regra do procedimento, depois a da especialidade e, por fim, o percentual padrão.';

/**
 * Percentual ajustado à mão no procedimento, ou null. Com as regras (seção 32), o servidor também retrata a regra em
 * percentualComissaoAplicado; só a origem MANUAL é ajuste. Retrato antigo (origem desconhecida) conta como ajuste,
 * como antes.
 */
export const percentualManual = (d: {
  percentualComissaoAplicado: number | null;
  origemPercentual?: OrigemPercentual | null;
}): number | null =>
  d.origemPercentual == null || d.origemPercentual === 'MANUAL' ? d.percentualComissaoAplicado : null;

/** Nome do alvo da regra: "Endodontia" ou "Extração de siso". */
export const alvoDaRegra = (r: RegraComissao): string =>
  r.escopo === 'ESPECIALIDADE'
    ? r.especialidade
      ? NOME_ESPECIALIDADE[r.especialidade]
      : 'Especialidade'
    : r.nomeProcedimento
      ? nomeProcLabel[r.nomeProcedimento]
      : 'Procedimento';

/** Resumo de uma linha: "Diária de R$ 300,00", "30% padrão", "Diária de R$ 250,00 mais 30%, Endodontia 30%, mais 2 regras". */
export const resumoRemuneracao = (
  modelo: ModeloRemuneracao,
  percentual: number | null,
  valorDiaria: number | null,
  mascarado: boolean,
  regras: readonly RegraComissao[] = [],
): string => {
  const diaria = valorDiaria == null ? 'valor a definir' : moeda(valorDiaria, mascarado);
  let base: string;
  switch (modelo) {
    case 'NENHUM':
      base = 'Sem comissão';
      break;
    case 'PERCENTUAL':
      base = percentual == null ? 'Percentual sem valor padrão' : `${percentualComissao(percentual)} padrão`;
      break;
    case 'DIARIA':
      base = `Diária de ${diaria}`;
      break;
    case 'MISTO':
      base =
        percentual == null ? `Diária de ${diaria}` : `Diária de ${diaria} mais ${percentualComissao(percentual)}`;
      break;
  }
  if (!regras.length) return modelo === 'MISTO' && percentual == null ? `${base}, sem percentual` : base;
  if (!usaPercentual(modelo)) return `${base} (${regras.length === 1 ? '1 regra guardada' : `${inteiro(regras.length)} regras guardadas`}, sem efeito)`;
  const [primeira, ...resto] = regras;
  const outras = resto.length ? `, mais ${resto.length === 1 ? '1 regra' : `${inteiro(resto.length)} regras`}` : '';
  return `${base}, ${alvoDaRegra(primeira)} ${percentualComissao(primeira.percentual)}${outras}`;
};

/** Valor padrão da diária pelo tipo: a meia é a metade, com o centavo arredondado para cima (seção 26). */
export const valorPadraoDiaria = (valorInteira: number, tipo: TipoDiaria): number =>
  tipo === 'INTEIRA' ? valorInteira : deCentavos(Math.ceil(paraCentavos(valorInteira) / 2));

export const MENSAGEM_VALOR_DIARIA = 'Informe o valor da diária, maior que zero e com até 2 casas decimais.';

/** Até 2 casas: confere na forma decimal (19.99 vira 1999 exato), sem o erro de v * 100 em ponto flutuante. */
export const valorDiariaValido = (v: number | undefined | null): v is number =>
  v != null && Number.isFinite(v) && v > 0 && v <= 100_000 && Number.isInteger(Number(`${v}e2`));

/** Até 62 datas por pedido de lote (seção 26). */
export const LIMITE_LOTE_DIARIAS = 62;

export const fatiarDatas = (datas: string[]): string[][] => {
  const partes: string[][] = [];
  for (let i = 0; i < datas.length; i += LIMITE_LOTE_DIARIAS) partes.push(datas.slice(i, i + LIMITE_LOTE_DIARIAS));
  return partes;
};

// ============ PERCENTUAL ============

const nfPct = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** "40%", "37,5%"; null vira o texto de vazio. */
export const percentualComissao = (v: number | null | undefined, vazio = 'Sem percentual'): string =>
  v == null ? vazio : `${nfPct.format(v)}%`;

/** Texto do campo a partir do número ("37,5"). */
export const percentualParaCampo = (v: number | null | undefined): string => (v == null ? '' : nfPct.format(v));

export const MENSAGEM_PERCENTUAL = 'Informe um percentual de 0 a 100, com até 2 casas decimais.';

/** Lê o campo: vazio é null (sem percentual); aceita vírgula ou ponto. A mesma regra do backend. */
export const lerPercentual = (texto: string): { valor: number | null; erro: string | null } => {
  const t = texto.trim().replace('%', '').trim();
  if (!t) return { valor: null, erro: null };
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(t)) return { valor: null, erro: MENSAGEM_PERCENTUAL };
  const v = Number(t.replace(',', '.'));
  if (v > 100) return { valor: null, erro: MENSAGEM_PERCENTUAL };
  return { valor: v, erro: null };
};

// ============ REGRAS DO DENTISTA (seção 31) ============

/** Linha editável de regra: o alvo é a especialidade ou o nomeProcedimento, conforme o escopo. */
export interface LinhaRegra {
  chave: number;
  escopo: EscopoRegraComissao;
  alvo: string;
  percentual: string;
}

export const regrasParaLinhas = (regras: readonly RegraComissao[] = []): LinhaRegra[] =>
  regras.map((r, i) => ({
    chave: i,
    escopo: r.escopo,
    alvo: (r.escopo === 'ESPECIALIDADE' ? r.especialidade : r.nomeProcedimento) ?? '',
    percentual: percentualParaCampo(r.percentual),
  }));

/** Valida no navegador com as mesmas mensagens do servidor; erros por posição (regras[i].campo). */
export const linhasParaRegras = (
  linhas: readonly LinhaRegra[],
): { regras: RegraComissao[]; erros: Record<string, string> } => {
  const erros: Record<string, string> = {};
  const vistos = new Set<string>();
  const regras = linhas.map((l, i) => {
    const campoAlvo = l.escopo === 'ESPECIALIDADE' ? 'especialidade' : 'nomeProcedimento';
    if (!l.alvo) {
      erros[`regras[${i}].${campoAlvo}`] =
        l.escopo === 'ESPECIALIDADE' ? 'Escolha a especialidade da regra.' : 'Escolha o procedimento da regra.';
    } else if (vistos.has(`${l.escopo}:${l.alvo}`)) {
      erros[`regras[${i}].${campoAlvo}`] =
        l.escopo === 'ESPECIALIDADE'
          ? 'Já existe uma regra para esta especialidade.'
          : 'Já existe uma regra para este procedimento.';
    }
    vistos.add(`${l.escopo}:${l.alvo}`);
    const lido = lerPercentual(l.percentual);
    if (lido.erro || lido.valor == null) erros[`regras[${i}].percentual`] = MENSAGEM_PERCENTUAL;
    return {
      escopo: l.escopo,
      especialidade: l.escopo === 'ESPECIALIDADE' ? ((l.alvo || null) as EspecialidadeEnum | null) : null,
      nomeProcedimento: l.escopo === 'PROCEDIMENTO' ? ((l.alvo || null) as NomeProcedimentoEnum | null) : null,
      tipoCalculo: 'PERCENTUAL' as const,
      percentual: lido.valor ?? 0,
    };
  });
  return { regras, erros };
};

/** Mesmas regras, na mesma ordem: evita o PUT quando nada mudou. */
export const mesmasRegras = (a: readonly RegraComissao[], b: readonly RegraComissao[]): boolean =>
  a.length === b.length &&
  a.every(
    (r, i) =>
      r.escopo === b[i].escopo &&
      (r.especialidade ?? null) === (b[i].especialidade ?? null) &&
      (r.nomeProcedimento ?? null) === (b[i].nomeProcedimento ?? null) &&
      r.percentual === b[i].percentual,
  );

// ============ APURAÇÃO ============

export const comissoesVazio = (d: RelatorioComissoesDTO): boolean =>
  d.dentistas.length === 0 && d.semDentista.itens === 0;

/**
 * Período que o fechamento pode usar: o da tela, cortado em hoje (o backend recusa data final no futuro). null quando o
 * período começa depois de hoje.
 */
export const periodoDoFechamento = (p: PeriodoRelatorio, hoje: string): PeriodoRelatorio | null => {
  if (p.de > hoje) return null;
  return { de: p.de, ate: p.ate > hoje ? hoje : p.ate };
};

/**
 * Por que não dá para fechar o repasse deste dentista agora (null quando dá). Conta itens (diárias incluídas) e ajustes,
 * não a soma: ajustes
 * que se anulam (+100 e -100) ainda precisam entrar num fechamento, e fechamento de valor zero é válido.
 */
export const motivoSemFechamento = (itensAFechar: number, quantidadeAjustes: number, totalAFechar: number): string | null => {
  if (itensAFechar === 0 && quantidadeAjustes === 0) return 'Não há comissão a fechar para este dentista no período.';
  if (totalAFechar < 0) {
    return 'O total do fechamento ficaria negativo. Os ajustes continuam pendentes para um próximo fechamento.';
  }
  return null;
};

export const textoSemDentista = (itens: number): string =>
  itens === 1
    ? '1 lançamento do período não tem dentista vinculado e fica fora das comissões.'
    : `${inteiro(itens)} lançamentos do período não têm dentista vinculado e ficam fora das comissões.`;

// ============ ERROS DAS AÇÕES ============

/** Mensagem da falha de uma ação (fechar, pagar, cancelar, salvar): o texto do backend, inclusive os de campo. */
export const textoDoErro = (erro: unknown, padrao = 'Não foi possível concluir. Tente novamente.'): string => {
  if (!(erro instanceof ApiError)) return padrao;
  const campos = Object.values(erro.fieldErrors());
  return campos.length ? campos.join(' ') : erro.friendlyMessage();
};

/** Conflito de gravação simultânea (409): a tela precisa recarregar antes de tentar de novo. */
export const ehConflito = (erro: unknown): boolean => erro instanceof ApiError && erro.status === 409;

/**
 * Fechar recusado porque a apuração mudou desde que a tela foi carregada: o 409 de gravação simultânea e os 400 de regra
 * ("nada a fechar", "total negativo"), que chegam quando outra aba ou outra pessoa fechou antes (contrato, seção 19).
 * Erro de campo (datas) não conta: a apuração continua a mesma.
 */
export const apuracaoMudou = (erro: unknown): boolean =>
  ehConflito(erro) || (erro instanceof ApiError && erro.status === 400 && Object.keys(erro.fieldErrors()).length === 0);

// ============ EXPORTAÇÃO ============

const NA = NAO_SE_APLICA;

/** Apuração por dentista: uma linha por dentista, a linha sem dentista e o total do backend. */
export const montarRelatorioComissoes = (
  d: RelatorioComissoesDTO,
  nomeClinica: string | undefined,
  agora: Date = new Date(),
): RelatorioTabular => {
  const periodo = rotuloPeriodo(d.periodo);
  const colunas: ColunaRelatorio[] = [
    { titulo: 'Dentista', tipo: 'texto' },
    { titulo: 'Modelo de comissão', tipo: 'texto' },
    { titulo: 'Percentual padrão (%)', tipo: 'percentualPreciso' },
    { titulo: 'Valor base (R$)', tipo: 'moeda' },
    { titulo: 'Comissão gerada (R$)', tipo: 'moeda' },
    { titulo: 'Diárias (R$)', tipo: 'moeda' },
    { titulo: 'Já fechado (R$)', tipo: 'moeda' },
    { titulo: 'A fechar no período (R$)', tipo: 'moeda' },
    { titulo: 'Itens a fechar', tipo: 'inteiro' },
    { titulo: 'Ajustes pendentes (R$)', tipo: 'moeda' },
    { titulo: 'Total a fechar (R$)', tipo: 'moeda' },
  ];
  const linhas: CelulaRelatorio[][] = d.dentistas.map((x) => [
    x.ativo ? x.nome : `${x.nome} (inativo)`,
    resumoRemuneracao(x.modeloRemuneracao, x.percentualPadrao, x.valorDiaria, false),
    x.percentualPadrao ?? 'Sem percentual',
    x.valorBase,
    x.comissaoGerada,
    x.diarias,
    somarReais([x.jaFechada, x.diariasJaFechadas]),
    somarReais([x.aFechar, x.diariasAFechar]),
    x.itensAFechar + x.quantidadeDiariasAFechar,
    x.ajustesPendentes,
    x.totalAFechar,
  ]);
  if (d.semDentista.itens > 0) {
    linhas.push([SEM_DENTISTA, NA, NA, d.semDentista.valorBase, NA, NA, NA, NA, d.semDentista.itens, NA, NA]);
  }
  const t = d.totais;
  return {
    titulo: TITULO_COMISSOES,
    contexto: [
      periodo,
      `base de cálculo: ${NOME_BASE[d.base].toLowerCase()}`,
      'ajustes pendentes de qualquer período',
      ...(d.semDentista.itens > 0 ? [textoSemDentista(d.semDentista.itens)] : []),
    ].join(' · '),
    periodo,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Total a fechar',
    resumoValor: t.totalAFechar,
    resumoTipo: 'moeda',
    resumoLista: [
      { rotulo: 'Comissão gerada', valor: t.comissaoGerada, tipo: 'moeda' },
      { rotulo: 'Diárias', valor: t.diarias, tipo: 'moeda' },
      { rotulo: 'Já fechado', valor: somarReais([t.jaFechada, t.diariasJaFechadas]), tipo: 'moeda' },
      { rotulo: 'Ajustes pendentes', valor: t.ajustesPendentes, tipo: 'moeda' },
      { rotulo: 'Total a fechar', valor: t.totalAFechar, tipo: 'moeda' },
    ],
    colunas,
    linhas,
    total: [
      'Total',
      null,
      null,
      t.valorBase,
      t.comissaoGerada,
      t.diarias,
      somarReais([t.jaFechada, t.diariasJaFechadas]),
      somarReais([t.aFechar, t.diariasAFechar]),
      null,
      t.ajustesPendentes,
      t.totalAFechar,
    ],
    orientacao: 'landscape',
    aba: 'Comissões',
    tituloDocumento: `${TITULO_COMISSOES} · ${periodo}`,
  };
};

const linhaItem = (i: ItemComissao): CelulaRelatorio[] =>
  i.tipo === 'DIARIA'
    ? ['Diária', i.data, NA, origemDoItem(i), NA, NA, NA, i.valorComissao]
    : [
        'Item',
        i.data,
        i.pacienteNome ?? PACIENTE_NAO_INFORMADO,
        origemDoItem(i),
        i.valorBase ?? NA,
        i.percentual ?? 'Sem percentual',
        i.origemPercentual ? NOME_ORIGEM_PERCENTUAL[i.origemPercentual] : '',
        i.valorComissao,
      ];

const linhaAjuste = (a: AjusteComissao): CelulaRelatorio[] =>
  ehAjusteDiaria(a)
    ? [
        'Ajuste',
        a.criadoEm.slice(0, 10),
        NA,
        `${a.motivo === 'EXCLUIDO' ? 'Diária excluída' : 'Diária alterada'} (de ${dinheiroTexto(a.valorBaseAnterior)} para ${dinheiroTexto(a.valorBaseAtual)})`,
        null,
        NA,
        NA,
        a.valor,
      ]
    : [
        'Ajuste',
        a.criadoEm.slice(0, 10),
        a.pacienteNome ?? PACIENTE_NAO_INFORMADO,
        `${MOTIVO_CURTO[a.motivo]} (base de ${dinheiroTexto(a.valorBaseAnterior)} para ${dinheiroTexto(a.valorBaseAtual)})`,
        null,
        a.percentual ?? 'Sem percentual',
        '',
        a.valor,
      ];

const nfMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const dinheiroTexto = (v: number) => nfMoeda.format(v);

const COLUNAS_ITENS: ColunaRelatorio[] = [
  { titulo: 'Lançamento', tipo: 'texto' },
  { titulo: 'Data', tipo: 'data' },
  { titulo: 'Paciente', tipo: 'texto' },
  { titulo: 'Origem', tipo: 'texto' },
  { titulo: 'Valor base (R$)', tipo: 'moeda' },
  { titulo: 'Percentual (%)', tipo: 'percentualPreciso' },
  { titulo: 'Origem do percentual', tipo: 'texto' },
  { titulo: 'Comissão (R$)', tipo: 'moeda' },
];

/** Comprovante de um fechamento: itens congelados e ajustes, com o valor final do repasse. */
export const montarRelatorioFechamento = (
  f: FechamentoComissaoDTO,
  nomeClinica: string | undefined,
  agora: Date = new Date(),
): RelatorioTabular => {
  const periodo = rotuloPeriodo({ de: f.periodoInicio, ate: f.periodoFim });
  const situacao =
    f.status === 'PAGO' && f.dataPagamento
      ? `pago em ${dataBr(f.dataPagamento)}`
      : f.status === 'CANCELADO'
        ? 'cancelado'
        : 'fechado, aguardando pagamento';
  return {
    titulo: `Fechamento de comissões: ${f.dentistaNome}`,
    contexto: [periodo, `base de cálculo: ${NOME_BASE[f.base].toLowerCase()}`, situacao].join(' · '),
    periodo,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Valor final',
    resumoValor: f.valorFinal,
    resumoTipo: 'moeda',
    resumoLista: [
      { rotulo: 'Valor base', valor: f.valorBase, tipo: 'moeda' },
      { rotulo: 'Comissão dos itens', valor: f.valorComissaoBruta, tipo: 'moeda' },
      { rotulo: 'Diárias', valor: f.valorDiarias ?? 0, tipo: 'moeda' },
      { rotulo: 'Ajustes', valor: f.valorAjustes, tipo: 'moeda' },
      { rotulo: 'Valor final', valor: f.valorFinal, tipo: 'moeda' },
    ],
    colunas: COLUNAS_ITENS,
    linhas: [...(f.itens ?? []).map(linhaItem), ...(f.ajustes ?? []).map(linhaAjuste)],
    total: ['Valor final', null, null, null, f.valorBase, null, null, f.valorFinal],
    orientacao: 'landscape',
    aba: 'Fechamento',
    tituloDocumento: `Fechamento de comissões de ${f.dentistaNome} · ${periodo}`,
  };
};

/** Faturamento, produção, comissão e margem por dentista, com a linha sem dentista e o total do backend. */
export const montarRelatorioFaturamentoDentistas = (
  d: RelatorioFaturamentoDentistasDTO,
  nomeClinica: string | undefined,
  agora: Date = new Date(),
): RelatorioTabular => {
  const periodo = rotuloPeriodo(d.periodo);
  const colunas: ColunaRelatorio[] = [
    { titulo: 'Dentista', tipo: 'texto' },
    { titulo: 'Receita bruta (R$)', tipo: 'moeda' },
    { titulo: 'Taxas (R$)', tipo: 'moeda' },
    { titulo: 'Receita líquida (R$)', tipo: 'moeda' },
    { titulo: 'Participação (%)', tipo: 'percentual' },
    { titulo: 'Pacientes pagantes', tipo: 'inteiro' },
    { titulo: 'Valor médio (R$)', tipo: 'moeda' },
    { titulo: 'Procedimentos concluídos', tipo: 'inteiro' },
    { titulo: 'Valor produzido (R$)', tipo: 'moeda' },
    { titulo: 'Comissão (R$)', tipo: 'moeda' },
    { titulo: 'Diárias (R$)', tipo: 'moeda' },
    { titulo: 'Remuneração total (R$)', tipo: 'moeda' },
    { titulo: 'Margem após comissões (R$)', tipo: 'moeda' },
  ];
  const base = (x: FaturamentoDentistaBase, participacao: number | null | undefined): CelulaRelatorio[] => [
    x.receitaBruta,
    x.taxas,
    x.receitaLiquida,
    participacao === undefined ? null : (participacao ?? NA),
    x.pacientesPagantes,
    x.ticketMedio ?? NA,
    x.procedimentosConcluidos,
    x.valorProduzido,
  ];
  const linhas: CelulaRelatorio[][] = d.dentistas.map((x) => [
    x.ativo ? x.nome : `${x.nome} (inativo)`,
    ...base(x, x.participacao),
    x.comissao,
    x.diarias ?? 0,
    x.remuneracaoTotal ?? x.comissao,
    x.margemAposComissao,
  ]);
  if (!faturamentoSemDentistaVazio(d)) {
    linhas.push([SEM_DENTISTA, ...base(d.semDentista, d.semDentista.participacao), NA, NA, NA, NA]);
  }
  const t = d.totais;
  return {
    titulo: 'Faturamento por dentista',
    contexto: [
      periodo,
      'receita pelo dinheiro recebido no período',
      `comissão pela base ${NOME_BASE[d.base].toLowerCase()}`,
      'margem descontando comissões e diárias',
    ].join(' · '),
    periodo,
    nomeClinica,
    geradoEm: agora,
    resumoRotulo: 'Receita líquida',
    resumoValor: t.receitaLiquida,
    resumoTipo: 'moeda',
    resumoLista: [
      { rotulo: 'Receita líquida', valor: t.receitaLiquida, tipo: 'moeda' },
      { rotulo: 'Valor produzido', valor: t.valorProduzido, tipo: 'moeda' },
      { rotulo: 'Comissões', valor: t.comissao, tipo: 'moeda' },
      { rotulo: 'Diárias', valor: t.diarias ?? 0, tipo: 'moeda' },
      { rotulo: 'Margem após comissões', valor: t.margemAposComissao, tipo: 'moeda' },
    ],
    colunas,
    linhas,
    total: ['Total', ...base(t, undefined), t.comissao, t.diarias ?? 0, t.remuneracaoTotal ?? t.comissao, t.margemAposComissao],
    orientacao: 'landscape',
    aba: 'Faturamento por dentista',
    tituloDocumento: `Faturamento por dentista · ${periodo}`,
  };
};

export const faturamentoSemDentistaVazio = (d: RelatorioFaturamentoDentistasDTO): boolean =>
  d.semDentista.recebimentos === 0 && d.semDentista.procedimentosConcluidos === 0 && d.semDentista.receitaBruta === 0;

export const faturamentoDentistasVazio = (d: RelatorioFaturamentoDentistasDTO): boolean =>
  d.dentistas.length === 0 && faturamentoSemDentistaVazio(d);

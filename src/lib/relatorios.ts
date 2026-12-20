import { ApiError } from './api';
import { ehForaDoPlano } from './assinatura';
import { dataBr, lerIso, montarIso, nomeMes, resumirVariacao, rotuloDia, type VariacaoResumo } from './produtividade';
import { formatCurrency, MASKED_CURRENCY } from './utils';
import type { GranularidadeRelatorio, PeriodoRelatorio, PontoSerieRelatorio } from '../types';

// Datas sempre como texto AAAA-MM-DD (sem passar pelo fuso do navegador), como em lib/produtividade.

// ============ ATALHOS DE PERÍODO ============

export type AtalhoPeriodo =
  | 'MES_ATUAL'
  | 'MES_PASSADO'
  | 'ULTIMOS_3_MESES'
  | 'ANO_ATUAL'
  | 'PROXIMOS_3_MESES'
  | 'PERSONALIZADO';

export const NOME_ATALHO: Record<AtalhoPeriodo, string> = {
  MES_ATUAL: 'Este mês',
  MES_PASSADO: 'Mês passado',
  ULTIMOS_3_MESES: 'Últimos 3 meses',
  ANO_ATUAL: 'Este ano',
  PROXIMOS_3_MESES: 'Próximos 3 meses',
  PERSONALIZADO: 'Personalizado',
};

export const ehAtalho = (v: unknown): v is AtalhoPeriodo => typeof v === 'string' && v in NOME_ATALHO;

/** Atalhos que terminam no futuro: com comparação, param em hoje para comparar os mesmos dias (contrato, seção 1). */
const ATALHOS_ATE_HOJE: AtalhoPeriodo[] = ['MES_ATUAL', 'ULTIMOS_3_MESES', 'ANO_ATUAL'];

export const ultimoDiaDoMes = (ano: number, mes: number): string => montarIso(ano, mes + 1, 0);

/** Período do atalho; null no Personalizado (as datas vêm dos campos). */
export const periodoDoAtalho = (
  atalho: AtalhoPeriodo,
  hoje: string,
  comComparacao: boolean,
): PeriodoRelatorio | null => {
  const { ano, mes } = lerIso(hoje);
  const ateHoje = comComparacao && ATALHOS_ATE_HOJE.includes(atalho);
  switch (atalho) {
    case 'MES_ATUAL':
      return { de: montarIso(ano, mes, 1), ate: ateHoje ? hoje : ultimoDiaDoMes(ano, mes) };
    case 'MES_PASSADO':
      return { de: montarIso(ano, mes - 1, 1), ate: ultimoDiaDoMes(ano, mes - 1) };
    case 'ULTIMOS_3_MESES':
      return { de: montarIso(ano, mes - 2, 1), ate: ateHoje ? hoje : ultimoDiaDoMes(ano, mes) };
    case 'ANO_ATUAL':
      return { de: montarIso(ano, 1, 1), ate: ateHoje ? hoje : montarIso(ano, 12, 31) };
    case 'PROXIMOS_3_MESES':
      return { de: hoje, ate: ultimoDiaDoMes(ano, mes + 2) };
    default:
      return null;
  }
};

// ============ VALIDAÇÃO (mesmas regras e textos do backend) ============

const DATA_VALIDA = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

/** AAAA-MM-DD que existe no calendário (2026-02-30 e 2026-13-01 não passam; o backend daria 400). */
export const dataIsoValida = (iso: string): boolean => {
  if (!DATA_VALIDA.test(iso)) return false;
  const { ano, mes, dia } = lerIso(iso);
  return mes >= 1 && mes <= 12 && dia >= 1 && montarIso(ano, mes, dia) === iso;
};

/** O mesmo dia um ano antes; 29 de fevereiro vira 28 de fevereiro no ano não bissexto (e não 1º de março). */
export const umAnoAntes = (iso: string): string => {
  const { ano, mes, dia } = lerIso(iso);
  const ultimoDia = new Date(Date.UTC(ano - 1, mes, 0)).getUTCDate();
  return montarIso(ano - 1, mes, Math.min(dia, ultimoDia));
};

const diaUtc = (iso: string) => {
  const { ano, mes, dia } = lerIso(iso);
  return Date.UTC(ano, mes - 1, dia);
};

/** Dias do período, contando o primeiro e o último. */
export const diasNoPeriodo = (p: PeriodoRelatorio): number => Math.round((diaUtc(p.ate) - diaUtc(p.de)) / 86_400_000) + 1;

/** Meses tocados pelo período, contando o de `de` e o de `ate`. */
export const mesesNoPeriodo = (p: PeriodoRelatorio): number => {
  const a = lerIso(p.de);
  const b = lerIso(p.ate);
  return (b.ano - a.ano) * 12 + (b.mes - a.mes) + 1;
};

export const LIMITE_DIAS = 731;
export const LIMITE_MESES = 60;

/**
 * Confere o período antes de chamar a API. `faltando` é o texto do campo vazio ("Informe a data inicial e a data final."
 * ou "Informe o período de comparação."). null quando está certo.
 */
export const validarPeriodo = (
  de: string,
  ate: string,
  granularidade: GranularidadeRelatorio,
  faltando = 'Informe a data inicial e a data final.',
): string | null => {
  if (!de || !ate) return faltando;
  if (!dataIsoValida(de) || !dataIsoValida(ate)) return 'Data inválida. Use o formato AAAA-MM-DD.';
  if (ate < de) return 'A data final não pode ser anterior à inicial.';
  const p = { de, ate };
  if (granularidade === 'DIA' && diasNoPeriodo(p) > LIMITE_DIAS) {
    return 'O período diário vai até 731 dias. Use um período menor ou a visão mensal.';
  }
  if (granularidade === 'MES' && mesesNoPeriodo(p) > LIMITE_MESES) {
    return 'O período vai até 60 meses. Escolha um período menor.';
  }
  return null;
};

// ============ RÓTULOS ============

const minusculo = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const MESES_CURTOS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const ehPrimeiroDia = (iso: string) => lerIso(iso).dia === 1;
const ehUltimoDia = (iso: string) => {
  const { ano, mes } = lerIso(iso);
  return ultimoDiaDoMes(ano, mes) === iso;
};

/** "Dezembro de 2026", "2026", "Outubro a dezembro de 2026", "1 a 17 de dezembro de 2026", "10/11/2025 a 16/12/2026". */
export const rotuloPeriodo = ({ de, ate }: PeriodoRelatorio): string => {
  const a = lerIso(de);
  const b = lerIso(ate);
  if (de === ate) return `${a.dia} de ${minusculo(nomeMes(a.mes))} de ${a.ano}`;
  const mesesInteiros = ehPrimeiroDia(de) && ehUltimoDia(ate);
  if (mesesInteiros) {
    if (a.ano === b.ano && a.mes === 1 && b.mes === 12) return String(a.ano);
    if (a.ano === b.ano && a.mes === b.mes) return `${nomeMes(a.mes)} de ${a.ano}`;
    if (a.ano === b.ano) return `${nomeMes(a.mes)} a ${minusculo(nomeMes(b.mes))} de ${a.ano}`;
    return `${nomeMes(a.mes)} de ${a.ano} a ${minusculo(nomeMes(b.mes))} de ${b.ano}`;
  }
  if (a.ano === b.ano && a.mes === b.mes) return `${a.dia} a ${b.dia} de ${minusculo(nomeMes(a.mes))} de ${a.ano}`;
  if (a.ano === b.ano) {
    return `${a.dia} de ${minusculo(nomeMes(a.mes))} a ${b.dia} de ${minusculo(nomeMes(b.mes))} de ${a.ano}`;
  }
  return `${dataBr(de)} a ${dataBr(ate)}`;
};

/** Nome completo do ponto da série: "Dezembro de 2026", "1 a 17 de dezembro de 2026" (mês cortado) ou "17/12/2026". */
export const rotuloPonto = (p: PontoSerieRelatorio, granularidade: GranularidadeRelatorio): string =>
  granularidade === 'DIA' ? dataBr(p.inicio) : rotuloPeriodo({ de: p.inicio, ate: p.fim });

/** Rótulo curto do eixo X: "Dez" (ou "Dez/26" quando a série passa de um ano) e "17/12" no diário. */
export const rotuloEixo = (p: PontoSerieRelatorio, granularidade: GranularidadeRelatorio, variosAnos: boolean): string => {
  const { ano, mes, dia } = lerIso(p.inicio);
  if (granularidade === 'DIA') return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}`;
  return variosAnos ? `${MESES_CURTOS[mes - 1]}/${String(ano).slice(2)}` : MESES_CURTOS[mes - 1];
};

/** Título do balão do gráfico a partir da chave (AAAA-MM ou AAAA-MM-DD). */
export const tituloDaChave = (chave: string): string => {
  if (chave.length > 7) return `${rotuloDia(chave)} de ${lerIso(chave).ano}`;
  const { ano, mes } = lerIso(`${chave}-01`);
  return `${nomeMes(mes)} de ${ano}`;
};

export const serieTemVariosAnos = (serie: PontoSerieRelatorio[]): boolean =>
  serie.length > 0 && lerIso(serie[0].inicio).ano !== lerIso(serie[serie.length - 1].fim).ano;

// ============ NÚMEROS ============

export const NAO_SE_APLICA = 'Não se aplica';

const nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

/** Dinheiro; com o olho fechado, a máscara de largura fixa. */
export const moeda = (v: number, mascarado: boolean): string => (mascarado ? MASKED_CURRENCY : formatCurrency(v));

/** Porcentagem de 0 a 100 com uma casa; null vira "Não se aplica" (nunca 0%). */
export const percentual = (v: number | null | undefined, vazio = NAO_SE_APLICA): string =>
  v == null || Number.isNaN(v) ? vazio : `${nf1.format(v)}%`;

export const inteiro = (v: number): string => nf0.format(v);

/** Fração de 0 a 100 de `v` sobre o maior valor da lista (a maior barra ocupa a largura toda). */
export const fracaoDoMaior = (v: number, maior: number): number => (maior > 0 ? (v / maior) * 100 : 0);

// ============ VARIAÇÃO ============

/** Se subir é bom (`maior`), ruim (`menor`: despesas, faltas, cancelamentos, taxas) ou só informativo. */
export type SentidoVariacao = 'maior' | 'menor' | 'neutro';

/**
 * Selo da variação. `pontos`: diferença em pontos percentuais (margem, comparecimento); senão, porcentagem sobre o
 * anterior. null quando o backend não calculou (anterior zero, negativo ou ausente).
 */
export const resumoVariacao = (
  v: number | null | undefined,
  sentido: SentidoVariacao,
  pontos = false,
): VariacaoResumo | null => resumirVariacao({ unidade: pontos ? 'PERCENTUAL' : 'CONTAGEM', melhor: sentido }, 'MES', v);

/** Texto da variação para arquivos e leitores de tela ("+12,5%", "−3,0 p.p."); vazio sem variação. */
export const textoVariacao = (v: number | null | undefined, pontos = false): string =>
  resumoVariacao(v, 'neutro', pontos)?.texto ?? '';

export const textoComparacao = (anterior: PeriodoRelatorio | null): string | null =>
  anterior ? `Comparado com ${minusculo(rotuloPeriodo(anterior))}` : null;

// ============ ERROS ============

export type ErroRelatorio =
  | { tipo: 'foraDoPlano'; mensagem: string }
  | { tipo: 'validacao'; campos: Record<string, string> }
  | { tipo: 'erro'; mensagem: string };

/** Classifica a falha da consulta: 403 fora do plano, 400 de campo (mostrado no filtro) ou erro geral. */
export const lerErroRelatorio = (erro: unknown): ErroRelatorio => {
  if (ehForaDoPlano(erro)) return { tipo: 'foraDoPlano', mensagem: erro.friendlyMessage() };
  if (erro instanceof ApiError && erro.status === 400) {
    const campos = erro.fieldErrors();
    if (Object.keys(campos).length) return { tipo: 'validacao', campos };
  }
  return {
    tipo: 'erro',
    mensagem: erro instanceof ApiError ? erro.friendlyMessage() : 'Não foi possível carregar o relatório.',
  };
};

// ============ ARQUIVOS ============

export const nomeArquivoRelatorio = (slug: string, p: PeriodoRelatorio, extensao: string): string =>
  `bokka-${slug}-${p.de}-a-${p.ate}.${extensao}`;

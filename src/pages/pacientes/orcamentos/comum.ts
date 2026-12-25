import type { BadgeTone } from '../../../components/ui/Badge';
import { ApiError } from '../../../lib/api';
import { deCentavos } from '../../../lib/dinheiro';
import { formatCurrency } from '../../../lib/utils';
import { letrasDasFaces } from '../../../lib/dentes';
import { nomeProcLabel } from '../../../lib/procedimentoLabels';
import type { FaceDenteEnum, MotivoRecusaOrcamento, NomeProcedimentoEnum, SituacaoOrcamento, VencimentoOrcamento } from '../../../types';

export const SITUACAO: Record<SituacaoOrcamento, { rotulo: string; tom: BadgeTone }> = {
  RASCUNHO: { rotulo: 'Rascunho', tom: 'neutral' },
  ENVIADO: { rotulo: 'Enviado', tom: 'info' },
  VENCIDO: { rotulo: 'Vencido', tom: 'warning' },
  SUBSTITUIDO: { rotulo: 'Substituído', tom: 'neutral' },
  APROVANDO: { rotulo: 'Aprovação em andamento', tom: 'warning' },
  APROVADO: { rotulo: 'Aprovado', tom: 'success' },
  APROVADO_PARCIAL: { rotulo: 'Aprovado em parte', tom: 'success' },
  DESFAZENDO: { rotulo: 'Correção em andamento', tom: 'warning' },
  RECUSADO: { rotulo: 'Recusado', tom: 'danger' },
};

/** "Dente 36 · Faces O, D"; vazio quando o item não tem localização. */
export const localDoItem = (item: { dente: string | null; faces: FaceDenteEnum[] | null }): string =>
  [item.dente ? `Dente ${item.dente}` : '', item.faces?.length ? `Faces ${letrasDasFaces(item.faces).join(', ')}` : '']
    .filter(Boolean)
    .join(' · ');

/**
 * Nome do procedimento como a tela escreve. O gravado no envio só prevalece quando difere além de maiúsculas e
 * minúsculas (o procedimento mudou de nome depois) ou quando o mapa da tela não tem o código.
 */
export const nomeDoItem = (item: { nomeProcedimento: NomeProcedimentoEnum; procedimentoRotulo?: string | null }): string => {
  const daTela = nomeProcLabel[item.nomeProcedimento];
  const gravado = item.procedimentoRotulo;
  if (!gravado) return daTela ?? '';
  return daTela && daTela.toLocaleLowerCase('pt-BR') === gravado.toLocaleLowerCase('pt-BR') ? daTela : gravado;
};

/** Uma conta por procedimento em cada vencimento. */
export const quantidadeDeContas = (vencimentos: VencimentoOrcamento[]) =>
  vencimentos.reduce((soma, v) => soma + v.divisao.length, 0);

export const MOTIVO_RECUSA: Record<MotivoRecusaOrcamento, string> = {
  PRECO: 'Preço',
  PRAZO: 'Prazo ou condição de pagamento',
  OUTRO_PROFISSIONAL: 'Fará com outro profissional',
  DESISTENCIA: 'Desistiu do tratamento',
  CANCELADO_PELA_CLINICA: 'Cancelado pela clínica',
  OUTRO: 'Outro',
};

export const dinheiro = (centavos: number): string => formatCurrency(deCentavos(centavos));

export const numeroOrcamento = (numero: number): string => String(numero).padStart(4, '0');

export const rotaOrcamento = (pacienteId: string, orcamentoId: string) =>
  `/pacientes/${pacienteId}/orcamentos/${orcamentoId}`;

export const rotaAbaOrcamentos = (pacienteId: string) => `/pacientes/${pacienteId}?aba=orcamentos`;

/** Texto de um erro da API, incluindo os erros por campo. */
export const mensagemDeErro = (err: unknown, padrao: string): string => {
  if (!(err instanceof ApiError)) return padrao;
  const campos = Object.values(err.fieldErrors());
  return campos.length ? campos.join(' ') : err.friendlyMessage();
};

/** Dias de `de` até `ate` (datas AAAA-MM-DD). */
export const diasEntre = (de: string, ate: string): number =>
  Math.round((Date.parse(ate) - Date.parse(de)) / 86_400_000);

import type {
  CampoRegistroEvolucao,
  ConsultaDisponivelEvolucao,
  ContextoEvolucao,
  FaceDenteEnum,
  ProcedimentoEvolucao,
  RegistroEvolucao,
  StatusAgendamentoEnum,
  TipoEvolucao,
} from '../types';
import { tipoAgendamentoLabel } from './agendamentoLabels';
import { partesBrasil } from './fusoBrasil';
import { nomeProcLabel, regiaoLabel } from './procedimentoLabels';
import { formatDate, formatTime } from './utils';

export const tipoEvolucaoLabel: Record<TipoEvolucao, string> = {
  ATENDIMENTO: 'Atendimento',
  FALTA: 'Falta',
  INTERCORRENCIA: 'Intercorrência',
};

export const tipoEvolucaoTom: Record<TipoEvolucao, 'info' | 'warning' | 'danger'> = {
  ATENDIMENTO: 'info',
  FALTA: 'warning',
  INTERCORRENCIA: 'danger',
};

const siglaFace: Record<FaceDenteEnum, string> = {
  MESIAL: 'M',
  DISTAL: 'D',
  OCLUSAL: 'O',
  VESTIBULAR: 'V',
  PALATINA: 'P',
  LINGUAL: 'L',
  INCISAL: 'I',
  CERVICAL: 'C',
};

/** Onde o procedimento foi feito: "Dente 26 · O, M", "Superior" ou vazio. */
export const localDoProcedimento = (p: ProcedimentoEvolucao): string =>
  [
    p.dente ? `Dente ${p.dente}` : p.regiao ? regiaoLabel[p.regiao] : '',
    p.faces?.length ? p.faces.map((f) => siglaFace[f]).join(', ') : '',
  ]
    .filter(Boolean)
    .join(' · ');

export const rotuloProcedimento = (p: ProcedimentoEvolucao): string =>
  [nomeProcLabel[p.nome], localDoProcedimento(p)].filter(Boolean).join(' · ');

export const dataHora = (iso: string): string => `${formatDate(iso)} às ${formatTime(iso)}`;

export const rotuloConsulta = (c: ConsultaDisponivelEvolucao): string =>
  [dataHora(c.inicio), c.tipo ? tipoAgendamentoLabel[c.tipo] : 'Consulta', c.status === 'FALTOU' ? 'Falta' : '']
    .filter(Boolean)
    .join(' · ');

/** Situações da consulta que aceitam evolução (mesma regra do servidor). */
export const aceitaEvolucao = (status?: StatusAgendamentoEnum): boolean =>
  status === 'EM_ATENDIMENTO' || status === 'REALIZADO' || status === 'FALTOU';

export const TEXTO_MINIMO = 3;
export const TEXTO_MAXIMO = 5000;
export const MAXIMO_PROCEDIMENTOS = 20;
export const DATA_MINIMA = '1900-01-01T00:00';

export interface ValoresRegistro {
  tipo: TipoEvolucao;
  /** AAAA-MM-DDTHH:mm, no horário de São Paulo. */
  quando: string;
  /** Vazio: sem consulta vinculada. */
  agendamentoId: string;
  procedimentoIds: string[];
  texto: string;
}

export const agoraSaoPaulo = (): string => {
  const { ano, mes, dia, hora, minuto } = partesBrasil();
  const d = (n: number) => String(n).padStart(2, '0');
  return `${ano}-${d(mes)}-${d(dia)}T${d(hora)}:${d(minuto)}`;
};

/**
 * Consultas do seletor: as sem evolução, mais a pedida pela agenda (mesmo antiga ou já registrada) ou, na edição, a que
 * o registro já tem.
 */
export const consultasDoSeletor = (
  contexto: ContextoEvolucao,
  registro?: RegistroEvolucao,
): ConsultaDisponivelEvolucao[] => {
  const lista = contexto.consultasSemEvolucao;
  const atual: ConsultaDisponivelEvolucao | null = registro?.consulta
    ? {
        ...registro.consulta,
        status: registro.consultaSituacaoAtual === 'FALTOU' ? 'FALTOU' : 'REALIZADO',
        dentistaNome: null,
        temEvolucao: false,
      }
    : contexto.consulta && aceitaEvolucao(contexto.consulta.status)
      ? contexto.consulta
      : null;
  return atual && !lista.some((c) => c.id === atual.id) ? [atual, ...lista] : lista;
};

/** Vincular a consulta traz a data dela (ou agora, se ainda não chegou) e o tipo Falta quando houve falta. */
export const comConsulta = (v: ValoresRegistro, c: ConsultaDisponivelEvolucao | undefined): ValoresRegistro => {
  if (!c) return { ...v, agendamentoId: '' };
  const agora = agoraSaoPaulo();
  const inicio = c.inicio.slice(0, 16);
  const tipo = c.status === 'FALTOU' ? 'FALTA' : v.tipo === 'FALTA' ? 'ATENDIMENTO' : v.tipo;
  return { ...v, agendamentoId: c.id, quando: inicio < agora ? inicio : agora, tipo };
};

export const valoresIniciais = (contexto: ContextoEvolucao, agendamentoId?: string): ValoresRegistro =>
  comConsulta(
    { tipo: 'ATENDIMENTO', quando: agoraSaoPaulo(), agendamentoId: '', procedimentoIds: [], texto: '' },
    consultasDoSeletor(contexto).find((c) => c.id === agendamentoId),
  );

export const valoresDoRegistro = (r: RegistroEvolucao): ValoresRegistro => ({
  tipo: r.tipo,
  quando: r.atendidoEm.slice(0, 16),
  agendamentoId: r.consulta?.id ?? '',
  procedimentoIds: r.procedimentos.map((p) => p.id),
  texto: r.texto,
});

/** Procedimentos para marcar: os do paciente e, na edição, os já marcados que tenham sido excluídos da ficha. */
export const procedimentosDoFormulario = (
  contexto: ContextoEvolucao,
  registro?: RegistroEvolucao,
): ProcedimentoEvolucao[] => [
  ...contexto.procedimentos,
  ...(registro?.procedimentos.filter((p) => !contexto.procedimentos.some((c) => c.id === p.id)) ?? []),
];

/** Mesmas mensagens do servidor. */
export const validarRegistro = (v: ValoresRegistro): Partial<Record<CampoRegistroEvolucao, string>> => {
  const erros: Partial<Record<CampoRegistroEvolucao, string>> = {};
  if (!v.quando) erros.atendidoEm = 'Informe a data e a hora do atendimento.';
  else if (v.quando > agoraSaoPaulo()) erros.atendidoEm = 'A data não pode ser posterior à data atual.';
  else if (v.quando < DATA_MINIMA) erros.atendidoEm = 'Confira a data do atendimento.';
  const tamanho = v.texto.trim().length;
  if (tamanho < TEXTO_MINIMO || tamanho > TEXTO_MAXIMO) erros.texto = 'Escreva de 3 a 5.000 caracteres.';
  return erros;
};

/** O que o formulário envia ao registrar ou editar (sem a chave de envio nem a versão). */
export const corpoDoRegistro = (valores: ValoresRegistro, registro?: RegistroEvolucao) => ({
  tipo: valores.tipo,
  // Sem mudar a data, devolve a original com os segundos, para o servidor não marcar como editado
  atendidoEm:
    registro && valores.quando === registro.atendidoEm.slice(0, 16)
      ? registro.atendidoEm.slice(0, 19)
      : `${valores.quando}:00`,
  agendamentoId: valores.agendamentoId || null,
  procedimentoIds: valores.tipo === 'FALTA' ? [] : valores.procedimentoIds,
  texto: valores.texto.trim(),
});

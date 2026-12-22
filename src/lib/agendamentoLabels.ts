import type { StatusAgendamentoEnum, TipoAgendamentoEnum } from '../types';

/** Nome do status da consulta. A cor nunca aparece sozinha: o status sempre vem escrito (DESIGN.md). */
export const statusAgendamentoLabel: Record<StatusAgendamentoEnum, string> = {
  AGENDADO: 'Agendado',
  CONFIRMADO: 'Confirmado',
  EM_ATENDIMENTO: 'Em atendimento',
  REALIZADO: 'Realizado',
  FALTOU: 'Faltou',
  CANCELADO: 'Cancelado',
};

/** Ordem de exibição dos status (seletor do cartão rápido e do formulário). */
export const statusAgendamentoOrdem: StatusAgendamentoEnum[] = [
  'AGENDADO',
  'CONFIRMADO',
  'EM_ATENDIMENTO',
  'REALIZADO',
  'FALTOU',
  'CANCELADO',
];

export const tipoAgendamentoLabel: Record<TipoAgendamentoEnum, string> = {
  AVALIACAO: 'Avaliação',
  CONSULTA: 'Consulta de rotina',
  RETORNO: 'Retorno',
  PROCEDIMENTO: 'Procedimento',
  MANUTENCAO: 'Manutenção (ortodontia / prótese)',
  URGENCIA: 'Urgência',
  DOCUMENTACAO: 'Documentação (radiografia / fotos)',
};

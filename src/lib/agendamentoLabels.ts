import type { StatusAgendamentoEnum } from '../types';

/** Nome do status da consulta. A cor nunca aparece sozinha: o status sempre vem escrito (DESIGN.md). */
export const statusAgendamentoLabel: Record<StatusAgendamentoEnum, string> = {
  AGENDADO: 'Agendado',
  CONFIRMADO: 'Confirmado',
  EM_ATENDIMENTO: 'Em atendimento',
  REALIZADO: 'Realizado',
  FALTOU: 'Faltou',
  CANCELADO: 'Cancelado',
};

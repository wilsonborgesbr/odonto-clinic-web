import type { ComoConheceu, EstadoCivil } from '../types';

/** Rótulos do estado civil, iguais às opções do formulário de cadastro. */
export const ESTADO_CIVIL_LABEL: Record<EstadoCivil, string> = {
  SOLTEIRO: 'Solteiro(a)',
  CASADO: 'Casado(a)',
  DIVORCIADO: 'Divorciado(a)',
  VIUVO: 'Viúvo(a)',
  OUTRO: 'Outro',
};

/** Rótulos do campo "Como conheceu a clínica", com os valores do enum Paciente.ComoConheceu do backend. */
export const COMO_CONHECEU_LABEL: Record<ComoConheceu, string> = {
  INDICACAO: 'Indicação',
  INSTAGRAM: 'Instagram',
  GOOGLE: 'Google',
  OUTRO: 'Outro',
};

export const ehComoConheceu = (v: string): v is ComoConheceu => Object.hasOwn(COMO_CONHECEU_LABEL, v);

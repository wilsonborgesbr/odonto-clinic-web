import type { DenominacaoClinica, TipoPessoaClinica } from '../services/dadosClinicaService';

/**
 * Como o sistema chama o estabelecimento: "clínica" ou "consultório" (docs/contrato-perfil-clinica.md, campo
 * `denominacao`). Frases prontas por termo, para a concordância sair certa ("na clínica", "no consultório").
 */
export interface FrasesTermo {
  /** O estabelecimento se chama "consultório". */
  consultorio: boolean;
  /** "clínica" ou "consultório" */
  termo: string;
  /** "Clínica" ou "Consultório" */
  Termo: string;
  /** "a clínica" ou "o consultório" */
  aTermo: string;
  /** "A clínica" ou "O consultório" */
  ATermo: string;
  /** "da clínica" ou "do consultório" */
  doTermo: string;
  /** "na clínica" ou "no consultório" */
  naTermo: string;
  /** "sua clínica" ou "seu consultório" */
  suaTermo: string;
  /** "da sua clínica" ou "do seu consultório" */
  daSuaTermo: string;
  /** "na sua clínica" ou "no seu consultório" */
  naSuaTermo: string;
  /** "desta clínica" ou "deste consultório" */
  destaTermo: string;
  /** "nesta clínica" ou "neste consultório" */
  nestaTermo: string;
}

const CLINICA: FrasesTermo = {
  consultorio: false,
  termo: 'clínica',
  Termo: 'Clínica',
  aTermo: 'a clínica',
  ATermo: 'A clínica',
  doTermo: 'da clínica',
  naTermo: 'na clínica',
  suaTermo: 'sua clínica',
  daSuaTermo: 'da sua clínica',
  naSuaTermo: 'na sua clínica',
  destaTermo: 'desta clínica',
  nestaTermo: 'nesta clínica',
};

const CONSULTORIO: FrasesTermo = {
  consultorio: true,
  termo: 'consultório',
  Termo: 'Consultório',
  aTermo: 'o consultório',
  ATermo: 'O consultório',
  doTermo: 'do consultório',
  naTermo: 'no consultório',
  suaTermo: 'seu consultório',
  daSuaTermo: 'do seu consultório',
  naSuaTermo: 'no seu consultório',
  destaTermo: 'deste consultório',
  nestaTermo: 'neste consultório',
};

export const frasesDoTermo = (consultorio: boolean): FrasesTermo => (consultorio ? CONSULTORIO : CLINICA);

/** Frases de "clínica": o padrão enquanto os dados não chegam e nos textos sem dados do local. */
export const FRASES_CLINICA = CLINICA;

/**
 * Termo efetivo: o servidor já manda `denominacao` preenchida (PF é sempre consultório; PJ sem escolha é clínica).
 * Sem o campo (servidor antigo), vale o tipo de cadastro, como antes. Sem dados, "clínica".
 */
export const ehConsultorio = (dados?: { tipoPessoa?: TipoPessoaClinica; denominacao?: DenominacaoClinica | null } | null): boolean => {
  if (!dados) return false;
  if (dados.tipoPessoa === 'PF') return true;
  return dados.denominacao === 'CONSULTORIO';
};

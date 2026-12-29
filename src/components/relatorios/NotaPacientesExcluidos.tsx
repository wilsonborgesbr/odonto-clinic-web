import { NotaRelatorio } from './NotaRelatorio';
import { TEXTO_PACIENTES_EXCLUIDOS } from '../../lib/caixa';

/** Sem número de propósito: o valor isolado, em um período curto, apontaria para uma pessoa. */
export const NotaPacientesExcluidos = () => <NotaRelatorio>{TEXTO_PACIENTES_EXCLUIDOS}</NotaRelatorio>;

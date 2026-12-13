import type { CargoFuncionarioEnum } from '../types';

/**
 * Nome do cargo do funcionário, com acentuação e maiúscula só na primeira letra. Fonte ÚNICA: lista, ficha, formulário e
 * busca global usam este mapa, e nenhuma tela mostra o nome cru do enum (como "AUXILIAR_SAUDE_BUCAL").
 * A ordem das chaves é a ordem das opções no formulário.
 */
export const cargoFuncionarioLabel: Record<CargoFuncionarioEnum, string> = {
  RECEPCIONISTA: 'Recepcionista',
  SECRETARIA: 'Secretária(o)',
  AUXILIAR_SAUDE_BUCAL: 'Auxiliar em saúde bucal (ASB)',
  AUXILIAR_DENTARIO: 'Auxiliar dentário',
  TECNICO_SAUDE_BUCAL: 'Técnico em saúde bucal (TSB)',
  TECNICO_PROTESE_DENTARIA: 'Técnico em prótese dentária (TPD)',
  TECNICO_RADIOLOGIA: 'Técnico em radiologia',
  AUXILIAR_ADMINISTRATIVO: 'Auxiliar administrativo',
  ADMINISTRATIVO: 'Administrativo',
  SOCIO: 'Sócio(a)',
  COORDENADOR_CLINICO: 'Coordenador(a) clínico(a)',
  GERENTE: 'Gerente',
  FINANCEIRO: 'Financeiro',
  MARKETING: 'Marketing',
  COMERCIAL: 'Comercial e vendas',
  SERVICOS_GERAIS: 'Serviços gerais e limpeza',
  SEGURANCA: 'Segurança',
  ESTAGIARIO: 'Estagiário(a)',
  OUTRO: 'Outro',
};

/** Rótulo do cargo; valor ausente ou desconhecido (backend mais novo que o front) vira "Outro", nunca o nome do enum. */
export const rotuloCargo = (cargo?: string | null): string =>
  cargo && cargo in cargoFuncionarioLabel
    ? cargoFuncionarioLabel[cargo as CargoFuncionarioEnum]
    : cargoFuncionarioLabel.OUTRO;

/** Opções do campo Cargo, na ordem do mapa. */
export const opcoesCargoFuncionario = (Object.keys(cargoFuncionarioLabel) as CargoFuncionarioEnum[]).map((value) => ({
  value,
  label: cargoFuncionarioLabel[value],
}));

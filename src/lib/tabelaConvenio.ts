import { formatCurrency } from './utils';
import { paraCentavos, deCentavos } from './dinheiro';
import { nomeProcLabel } from './procedimentoLabels';
import { NOME_ESPECIALIDADE } from './relatorioComissoes';
import type { EspecialidadeEnum, ItemTabelaConvenio, NomeProcedimentoEnum } from '../types';

// Tabela de preços por convênio, fatia 1 (docs/contrato-tabela-convenio.md). Valores da tabela em centavos.

/** Especialidade fixa de cada procedimento, na ordem do catálogo (NomeProcedimentoEnum do backend). */
export const ESPECIALIDADE_DO_PROCEDIMENTO: Record<NomeProcedimentoEnum, EspecialidadeEnum> = {
  RESTAURACAO_RESINA: 'CLINICO_GERAL',
  RESTAURACAO_AMALGAMA: 'CLINICO_GERAL',
  INLAY: 'CLINICO_GERAL',
  ONLAY: 'CLINICO_GERAL',
  FACETA_PORCELANA: 'ESTETICA',
  FACETA_RESINA: 'ESTETICA',
  TRATAMENTO_CANAL_UNIRRADICULAR: 'ENDODONTIA',
  TRATAMENTO_CANAL_BIRRADICULAR: 'ENDODONTIA',
  TRATAMENTO_CANAL_MULTIRRADICULAR: 'ENDODONTIA',
  RETRATAMENTO_CANAL: 'ENDODONTIA',
  PROFILAXIA: 'CLINICO_GERAL',
  RASPAGEM_SUPRAGENGIVAL: 'PERIODONTIA',
  RASPAGEM_SUBGENGIVAL: 'PERIODONTIA',
  GENGIVECTOMIA: 'PERIODONTIA',
  ENXERTO_GENGIVAL: 'PERIODONTIA',
  EXTRACAO_SIMPLES: 'CIRURGIA',
  EXTRACAO_DENTE_SISO: 'CIRURGIA',
  CIRURGIA_PERIODONTAL: 'PERIODONTIA',
  FRENECTOMIA: 'CIRURGIA',
  BIOPSIA: 'CIRURGIA',
  INSTALACAO_IMPLANTE: 'IMPLANTODONTIA',
  INSTALACAO_PROTESE_SOBRE_IMPLANTE: 'IMPLANTODONTIA',
  ENXERTO_OSSEO: 'IMPLANTODONTIA',
  PROTESE_PARCIAL_REMOVIVEL: 'PROTESE',
  PROTESE_TOTAL: 'PROTESE',
  COROA_PORCELANA: 'PROTESE',
  COROA_METALICA: 'PROTESE',
  PONTE_FIXA: 'PROTESE',
  APARELHO_METALICO: 'ORTODONTIA',
  APARELHO_ESTETICO: 'ORTODONTIA',
  APARELHO_INVISIVEL: 'ORTODONTIA',
  MANUTENCAO_ORTODONTICA: 'ORTODONTIA',
  CONTENCAO: 'ORTODONTIA',
  SELANTE: 'ODONTOPEDIATRIA',
  FLUORTERAPIA: 'ODONTOPEDIATRIA',
  COROA_PEDIATRICA: 'ODONTOPEDIATRIA',
  PULPOTOMIA: 'ODONTOPEDIATRIA',
  CLAREAMENTO_CASEIRO: 'ESTETICA',
  CLAREAMENTO_CONSULTORIO: 'ESTETICA',
  MICROABRASAO: 'ESTETICA',
  RADIOGRAFIA_PERIAPICAL: 'RADIOLOGIA',
  RADIOGRAFIA_PANORAMICA: 'RADIOLOGIA',
  TOMOGRAFIA: 'RADIOLOGIA',
};

const ORDEM_ESPECIALIDADES: EspecialidadeEnum[] = [
  'CLINICO_GERAL',
  'ESTETICA',
  'ENDODONTIA',
  'PERIODONTIA',
  'CIRURGIA',
  'IMPLANTODONTIA',
  'PROTESE',
  'ORTODONTIA',
  'ODONTOPEDIATRIA',
  'RADIOLOGIA',
];

const PROCEDIMENTOS = Object.keys(ESPECIALIDADE_DO_PROCEDIMENTO) as NomeProcedimentoEnum[];

/** Os procedimentos agrupados por especialidade, na ordem do catálogo. */
export const GRUPOS_TABELA: { especialidade: EspecialidadeEnum; rotulo: string; procedimentos: NomeProcedimentoEnum[] }[] =
  ORDEM_ESPECIALIDADES.map((e) => ({
    especialidade: e,
    rotulo: NOME_ESPECIALIDADE[e],
    procedimentos: PROCEDIMENTOS.filter((p) => ESPECIALIDADE_DO_PROCEDIMENTO[p] === e),
  })).filter((g) => g.procedimentos.length > 0);

export const TOTAL_PROCEDIMENTOS = PROCEDIMENTOS.length;

/** Campo editável de um procedimento: valor em reais (CurrencyInput) e código TUSS. */
export interface CampoTabela {
  valor: number | undefined;
  tuss: string;
}

export type CamposTabela = Partial<Record<NomeProcedimentoEnum, CampoTabela>>;

export const MENSAGEM_VALOR_TABELA = 'Informe um valor maior que zero e de até R$ 100.000,00.';
export const MENSAGEM_TUSS = 'O código TUSS deve ter no máximo 20 caracteres.';

export const tabelaParaCampos = (itens: readonly ItemTabelaConvenio[] = []): CamposTabela =>
  Object.fromEntries(
    itens.map((i) => [i.nomeProcedimento, { valor: deCentavos(i.valorCentavos), tuss: i.codigoTuss ?? '' }]),
  );

const valorValido = (v: number | undefined): v is number =>
  v != null && Number.isFinite(v) && v > 0 && v <= 100_000 && Number.isInteger(Number(`${v}e2`));

/**
 * Itens a enviar: só os procedimentos com valor (preenchimento gradual), na ordem do catálogo. Código TUSS sem valor é
 * descartado. Erros por procedimento: "NOME.valorCentavos" ou "NOME.codigoTuss".
 */
export const camposParaItens = (campos: CamposTabela): { itens: ItemTabelaConvenio[]; erros: Record<string, string> } => {
  const erros: Record<string, string> = {};
  const itens: ItemTabelaConvenio[] = [];
  for (const p of PROCEDIMENTOS) {
    const c = campos[p];
    if (!c || c.valor == null) continue;
    const tuss = c.tuss.trim();
    if (!valorValido(c.valor)) erros[`${p}.valorCentavos`] = MENSAGEM_VALOR_TABELA;
    if (tuss.length > 20) erros[`${p}.codigoTuss`] = MENSAGEM_TUSS;
    itens.push({ nomeProcedimento: p, valorCentavos: paraCentavos(c.valor), codigoTuss: tuss || null });
  }
  return { itens, erros };
};

export const mesmaTabela = (a: readonly ItemTabelaConvenio[], b: readonly ItemTabelaConvenio[]): boolean =>
  a.length === b.length &&
  a.every(
    (x, i) =>
      x.nomeProcedimento === b[i].nomeProcedimento &&
      x.valorCentavos === b[i].valorCentavos &&
      (x.codigoTuss ?? null) === (b[i].codigoTuss ?? null),
  );

/** Erros do servidor por posição (itens[i].campo) para o procedimento enviado naquela posição. */
export const errosPorProcedimento = (
  fieldErrors: Record<string, string>,
  enviados: readonly ItemTabelaConvenio[],
): { porProcedimento: Record<string, string>; outros: string[] } => {
  const porProcedimento: Record<string, string> = {};
  const outros: string[] = [];
  for (const [campo, msg] of Object.entries(fieldErrors)) {
    const m = /^itens\[(\d+)\]\.(\w+)$/.exec(campo);
    const item = m ? enviados[Number(m[1])] : undefined;
    if (m && item) porProcedimento[`${item.nomeProcedimento}.${m[2] === 'codigoTuss' ? 'codigoTuss' : 'valorCentavos'}`] = msg;
    else outros.push(msg);
  }
  return { porProcedimento, outros };
};

export type ModoCopiaTabela = 'PREENCHER_VAZIOS' | 'SOBRESCREVER';

/** Copia a tabela de outro convênio para os campos (mesma regra de POST .../copiar), sem gravar. */
export const copiarTabela = (campos: CamposTabela, origem: readonly ItemTabelaConvenio[], modo: ModoCopiaTabela): CamposTabela => {
  const novos: CamposTabela = { ...campos };
  for (const i of origem) {
    const atual = novos[i.nomeProcedimento];
    if (modo === 'PREENCHER_VAZIOS' && atual?.valor != null) continue;
    novos[i.nomeProcedimento] = { valor: deCentavos(i.valorCentavos), tuss: i.codigoTuss ?? '' };
  }
  return novos;
};

/** Busca sem acento e sem diferença de maiúsculas. */
const normalizar = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export const procedimentoCombina = (p: NomeProcedimentoEnum, busca: string): boolean =>
  !busca.trim() || normalizar(nomeProcLabel[p] ?? p).includes(normalizar(busca.trim()));

export const preenchidos = (campos: CamposTabela): number =>
  Object.values(campos).filter((c) => c?.valor != null).length;

/** Valor da tabela (centavos) formatado em reais. */
export const centavosEmReais = (centavos: number): string => formatCurrency(centavos / 100);

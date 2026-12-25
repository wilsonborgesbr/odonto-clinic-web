import type { RegiaoEnum, NomeProcedimentoEnum, StatusProcedimentoEnum } from '../types';

export const nomeProcLabel: Record<NomeProcedimentoEnum, string> = {
  RESTAURACAO_RESINA: 'Restauração em resina',
  RESTAURACAO_AMALGAMA: 'Restauração em amálgama',
  INLAY: 'Inlay',
  ONLAY: 'Onlay',
  FACETA_PORCELANA: 'Faceta de porcelana',
  FACETA_RESINA: 'Faceta de resina',
  TRATAMENTO_CANAL_UNIRRADICULAR: 'Tratamento de canal (Uni)',
  TRATAMENTO_CANAL_BIRRADICULAR: 'Tratamento de canal (Bi)',
  TRATAMENTO_CANAL_MULTIRRADICULAR: 'Tratamento de canal (Multi)',
  RETRATAMENTO_CANAL: 'Retratamento de canal',
  PROFILAXIA: 'Profilaxia',
  RASPAGEM_SUPRAGENGIVAL: 'Raspagem supragengival',
  RASPAGEM_SUBGENGIVAL: 'Raspagem subgengival',
  GENGIVECTOMIA: 'Gengivectomia',
  ENXERTO_GENGIVAL: 'Enxerto gengival',
  EXTRACAO_SIMPLES: 'Extração simples',
  EXTRACAO_DENTE_SISO: 'Extração de siso',
  CIRURGIA_PERIODONTAL: 'Cirurgia periodontal',
  FRENECTOMIA: 'Frenectomia',
  BIOPSIA: 'Biópsia',
  INSTALACAO_IMPLANTE: 'Instalação de implante',
  INSTALACAO_PROTESE_SOBRE_IMPLANTE: 'Prótese sobre implante',
  ENXERTO_OSSEO: 'Enxerto ósseo',
  PROTESE_PARCIAL_REMOVIVEL: 'Prótese parcial removível',
  PROTESE_TOTAL: 'Prótese total',
  COROA_PORCELANA: 'Coroa de porcelana',
  COROA_METALICA: 'Coroa metálica',
  PONTE_FIXA: 'Ponte fixa',
  APARELHO_METALICO: 'Aparelho metálico',
  APARELHO_ESTETICO: 'Aparelho estético',
  APARELHO_INVISIVEL: 'Aparelho invisível',
  MANUTENCAO_ORTODONTICA: 'Manutenção ortodôntica',
  CONTENCAO: 'Contenção',
  SELANTE: 'Selante',
  FLUORTERAPIA: 'Fluorterapia',
  COROA_PEDIATRICA: 'Coroa pediátrica',
  PULPOTOMIA: 'Pulpotomia',
  CLAREAMENTO_CASEIRO: 'Clareamento caseiro',
  CLAREAMENTO_CONSULTORIO: 'Clareamento em consultório',
  MICROABRASAO: 'Microabrasão',
  RADIOGRAFIA_PERIAPICAL: 'Radiografia periapical',
  RADIOGRAFIA_PANORAMICA: 'Radiografia panorâmica',
  TOMOGRAFIA: 'Tomografia',
};

export const statusLabel: Record<StatusProcedimentoEnum, string> = {
  ORCADO: 'Orçado',
  AGENDADO: 'Agendado',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
};

export const nomeProcOptions = (Object.entries(nomeProcLabel) as [NomeProcedimentoEnum, string][]).map(
  ([value, label]) => ({ value, label }),
);

export const statusOptions = (Object.keys(statusLabel) as StatusProcedimentoEnum[]).map((s) => ({
  value: s,
  label: statusLabel[s],
}));

export const regiaoLabel: Record<RegiaoEnum, string> = {
  SUPERIOR: 'Superior',
  INFERIOR: 'Inferior',
  ANTERIOR: 'Anterior',
  POSTERIOR: 'Posterior',
};

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { TABELA_VALORES_RAIZ, convenioKeys } from './convenioService';
import { procedimentoKeys } from './procedimentoService';
import { tabelaParticularKeys } from './tabelaParticularService';
import type {
  Convenio,
  ItemTabelaConvenio,
  ReajusteTabelaRequest,
  TabelaParticularDTO,
  VersaoTabelaDetalhe,
  VersaoTabelaResumo,
} from '../types';

// Reajuste em lote e histórico de vigências (contrato-tabela-convenio, seção 9), para convênio e particular.
export type AlvoTabela = { tipo: 'convenio'; id: string } | { tipo: 'particular' };

const base = (a: AlvoTabela) =>
  a.tipo === 'convenio' ? `/api/convenios/${a.id}/tabela-valores` : '/api/clinica/tabela-valores-particular';
const chave = (a: AlvoTabela) => (a.tipo === 'convenio' ? a.id : 'particular');

export const tabelaValoresKeys = {
  all: TABELA_VALORES_RAIZ,
  historico: (a: AlvoTabela) => [...TABELA_VALORES_RAIZ, chave(a), 'historico'] as const,
  versao: (a: AlvoTabela, id: string) => [...TABELA_VALORES_RAIZ, chave(a), 'historico', id] as const,
};

interface RespostaReajusteApi {
  itensAlterados: number;
  convenio?: Convenio;
  tabela?: TabelaParticularDTO;
}

/** Resultado do reajuste com a tabela resultante já no formato comum. */
export interface ResultadoReajuste {
  itensAlterados: number;
  itens: ItemTabelaConvenio[];
  tabelaVigenteDesde: string | null;
  convenio?: Convenio;
}

export const useReajustarTabela = (alvo: AlvoTabela) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: ReajusteTabelaRequest): Promise<ResultadoReajuste> => {
      const { data } = await api.post<RespostaReajusteApi>(`${base(alvo)}/reajuste`, req);
      const fonte = data.convenio
        ? { itens: data.convenio.tabelaValores ?? [], tabelaVigenteDesde: data.convenio.tabelaVigenteDesde ?? null }
        : { itens: data.tabela?.itens ?? [], tabelaVigenteDesde: data.tabela?.tabelaVigenteDesde ?? null };
      return { itensAlterados: data.itensAlterados, ...fonte, convenio: data.convenio };
    },
    onSuccess: async (_r, req) => {
      if (req.simular) return;
      if (alvo.tipo === 'convenio') await qc.invalidateQueries({ queryKey: convenioKeys.all });
      else await qc.invalidateQueries({ queryKey: tabelaParticularKeys.all });
      // O valor sugerido lê a tabela; o reajuste com nova vigência guarda a versão anterior
      await Promise.all([
        qc.invalidateQueries({ queryKey: procedimentoKeys.all }),
        qc.invalidateQueries({ queryKey: tabelaValoresKeys.historico(alvo) }),
      ]);
    },
  });
};

export const useHistoricoTabela = (alvo: AlvoTabela | null, enabled: boolean) =>
  useQuery({
    queryKey: alvo ? tabelaValoresKeys.historico(alvo) : ['tabela-valores', 'sem-alvo'],
    queryFn: async () => (await api.get<VersaoTabelaResumo[]>(`${base(alvo as AlvoTabela)}/historico`)).data,
    enabled: enabled && !!alvo,
  });

export const useVersaoTabela = (alvo: AlvoTabela | null, versaoId: string | null) =>
  useQuery({
    queryKey: alvo && versaoId ? tabelaValoresKeys.versao(alvo, versaoId) : ['tabela-valores', 'sem-versao'],
    queryFn: async () =>
      (await api.get<VersaoTabelaDetalhe>(`${base(alvo as AlvoTabela)}/historico/${versaoId}`)).data,
    enabled: !!alvo && !!versaoId,
  });

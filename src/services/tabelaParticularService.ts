import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { procedimentoKeys } from './procedimentoService';
import type { SalvarTabelaConvenioRequest, TabelaParticularDTO } from '../types';

// Tabela de preços particular da clínica (contrato-tabela-convenio, seção 8). Valores em centavos.
const ROTA = '/api/clinica/tabela-valores-particular';

export const tabelaParticularKeys = { all: ['tabela-particular'] as const };

export const useTabelaParticular = (enabled = true) =>
  useQuery({
    queryKey: tabelaParticularKeys.all,
    queryFn: async () => (await api.get<TabelaParticularDTO>(ROTA)).data,
    enabled,
  });

/** Substitui a tabela inteira (lista vazia apaga). Só proprietário ou sócio. */
export const useSalvarTabelaParticular = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: SalvarTabelaConvenioRequest) => (await api.put<TabelaParticularDTO>(ROTA, req)).data,
    onSuccess: (dados) => {
      qc.setQueryData(tabelaParticularKeys.all, dados);
      // O valor sugerido lê a tabela
      return qc.invalidateQueries({ queryKey: procedimentoKeys.all });
    },
  });
};

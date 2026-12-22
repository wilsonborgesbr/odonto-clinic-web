import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { TABELA_VALORES_RAIZ } from './convenioService';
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

/** Lê a tabela de novo (o formulário remonta com os valores do servidor): usado depois de um 409. */
export const useRecarregarTabelaParticular = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: tabelaParticularKeys.all });
};

/** Substitui a tabela inteira (lista vazia apaga). Só proprietário ou sócio. */
export const useSalvarTabelaParticular = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: SalvarTabelaConvenioRequest) => (await api.put<TabelaParticularDTO>(ROTA, req)).data,
    onSuccess: (dados) => {
      qc.setQueryData(tabelaParticularKeys.all, dados);
      // O valor sugerido lê a tabela; gravar com nova vigência guarda a versão anterior no histórico
      return Promise.all([
        qc.invalidateQueries({ queryKey: procedimentoKeys.all }),
        qc.invalidateQueries({ queryKey: TABELA_VALORES_RAIZ }),
      ]);
    },
  });
};

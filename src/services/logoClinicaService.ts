import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api } from '../lib/api';
import { contaClinicaKeys } from './contaClinicaService';

// Logotipo da clínica nos PDFs (docs/contrato-logo-clinica.md). Guardado como data URL, com as medidas da imagem.
const ROTA = '/api/clinica/logo';

export interface LogoClinica {
  dataUrl: string;
  formato: 'PNG' | 'JPEG';
  largura: number;
  altura: number;
}

const lerComoDataUrl = (blob: Blob): Promise<string> =>
  new Promise((ok, falha) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(String(leitor.result));
    leitor.onerror = () => falha(new Error('logotipo'));
    leitor.readAsDataURL(blob);
  });

const medidas = (src: string): Promise<{ largura: number; altura: number }> =>
  new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => ok({ largura: img.naturalWidth, altura: img.naturalHeight });
    img.onerror = () => falha(new Error('logotipo'));
    img.src = src;
  });

/** null quando a clínica não tem logotipo (404). */
const buscar = async (): Promise<LogoClinica | null> => {
  try {
    const { data } = await api.get<Blob>(ROTA, { responseType: 'blob' });
    const dataUrl = await lerComoDataUrl(data);
    return { dataUrl, formato: data.type === 'image/jpeg' ? 'JPEG' : 'PNG', ...(await medidas(dataUrl)) };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
};

export const logoClinicaKeys = { all: ['logo-clinica'] as const };

export const useLogoClinica = (enabled = true) =>
  useQuery({ queryKey: logoClinicaKeys.all, queryFn: buscar, enabled, staleTime: 5 * 60_000 });

/** Para o PDF: o logotipo pela cache, sem derrubar a exportação se falhar (volta ao logotipo do Bokka). */
export const useBuscarLogoParaPdf = () => {
  const qc = useQueryClient();
  return useCallback(async () => {
    try {
      return await qc.fetchQuery({ queryKey: logoClinicaKeys.all, queryFn: buscar, staleTime: 5 * 60_000 });
    } catch {
      return null;
    }
  }, [qc]);
};

export const useEnviarLogoClinica = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arquivo: Blob) => {
      const corpo = new FormData();
      corpo.append('arquivo', arquivo, arquivo.type === 'image/jpeg' ? 'logotipo.jpg' : 'logotipo.png');
      await api.put(ROTA, corpo, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
    // A lista de locais da conta traz a versão do logotipo: sem atualizar, a escolha do local mostraria o antigo
    onSuccess: () =>
      Promise.all([qc.invalidateQueries({ queryKey: logoClinicaKeys.all }), qc.invalidateQueries({ queryKey: contaClinicaKeys.all })]),
  });
};

export const useRemoverLogoClinica = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.delete(ROTA);
    },
    onSuccess: () => {
      qc.setQueryData(logoClinicaKeys.all, null);
      return qc.invalidateQueries({ queryKey: contaClinicaKeys.all });
    },
  });
};

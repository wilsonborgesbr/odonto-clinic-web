import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { PermissaoEnum } from '../types';
import { dentistaKeys } from './dentistaService';
import { funcionarioKeys } from './funcionarioService';
import { buscarImagem, comVersao } from './fotoPerfilService';
import { pacienteKeys } from './pacienteService';

// Fotos de dentistas, funcionários e pacientes no servidor (docs/contrato-fotos-cadastros.md).
export type TipoCadastroFoto = 'dentista' | 'funcionario' | 'paciente';
export interface AlvoFoto {
  tipo: TipoCadastroFoto;
  id: string;
}

const rota = (a: AlvoFoto) => `/api/${a.tipo}s/${a.id}/foto`;

/** Quem lê e quem altera cada foto (mesmas permissões das fichas). */
const LEITURA: Record<TipoCadastroFoto, PermissaoEnum[]> = {
  dentista: ['DENTISTAS', 'AGENDAMENTOS'],
  funcionario: ['FUNCIONARIOS'],
  paciente: ['PACIENTES', 'AGENDAMENTOS', 'ODONTOGRAMA'],
};
const ESCRITA: Record<TipoCadastroFoto, PermissaoEnum> = {
  dentista: 'DENTISTAS',
  funcionario: 'FUNCIONARIOS',
  paciente: 'PACIENTES',
};

export const usePermissaoFoto = (tipo: TipoCadastroFoto) => {
  const { hasPermissao } = useAuth();
  return { ler: LEITURA[tipo].some(hasPermissao), alterar: hasPermissao(ESCRITA[tipo]) };
};

export const fotoCadastroKeys = {
  all: ['foto-cadastro'] as const,
  alvo: (a: AlvoFoto, versao?: string | null) => [...fotoCadastroKeys.all, a.tipo, a.id, versao ?? null] as const,
};

/** Listagens e fichas trazem fotoAtualizadaEm: depois de enviar ou remover, elas são relidas com a versão nova. */
const chavesDoCadastro = { dentista: dentistaKeys.all, funcionario: funcionarioKeys.all, paciente: pacienteKeys.all };

/**
 * Imagem da foto. `versao` é o fotoAtualizadaEm do cadastro: null (sem foto) não faz GET; com valor, o endereço leva a
 * versão. undefined (cadastro sem o campo) consulta e trata o 404 como sem foto. Sem permissão de leitura, não consulta.
 */
export const useFotoCadastro = (alvo: AlvoFoto | null, versao: string | null | undefined) => {
  const { ler } = usePermissaoFoto(alvo?.tipo ?? 'paciente');
  return useQuery({
    queryKey: alvo ? fotoCadastroKeys.alvo(alvo, versao) : [...fotoCadastroKeys.all, 'nenhum'],
    queryFn: () => buscarImagem(comVersao(rota(alvo!), versao)),
    enabled: !!alvo && ler && versao !== null,
    staleTime: versao ? Infinity : 5 * 60_000,
  });
};

export const useEnviarFotoCadastro = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ alvo, arquivo }: { alvo: AlvoFoto; arquivo: Blob }) => {
      const corpo = new FormData();
      corpo.append('arquivo', arquivo, arquivo.type === 'image/png' ? 'foto.png' : arquivo.type === 'image/webp' ? 'foto.webp' : 'foto.jpg');
      await api.put(rota(alvo), corpo, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
    onSuccess: (_r, { alvo }) => qc.invalidateQueries({ queryKey: chavesDoCadastro[alvo.tipo] }),
  });
};

export const useRemoverFotoCadastro = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (alvo: AlvoFoto) => {
      await api.delete(rota(alvo));
    },
    onSuccess: (_r, alvo) => qc.invalidateQueries({ queryKey: chavesDoCadastro[alvo.tipo] }),
  });
};

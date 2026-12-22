import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import { getPhoto, photoKeys, removePhoto } from '../lib/profilePhotos';
import { usuarioKeys, useUsuarioMe } from './usuarioService';

// Foto de perfil do usuário no servidor (docs/contrato-foto-perfil.md). Guardada na cache como data URL.
const ROTA_MINHA = '/api/usuarios/me/foto';

export const fotoPerfilKeys = {
  all: ['foto-perfil'] as const,
  minha: (versao?: string | null) => [...fotoPerfilKeys.all, 'me', versao ?? null] as const,
  usuario: (id: string, versao?: string | null) => [...fotoPerfilKeys.all, 'usuario', id, versao ?? null] as const,
};

export const lerComoDataUrl = (blob: Blob): Promise<string> =>
  new Promise((ok, falha) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(String(leitor.result));
    leitor.onerror = () => falha(new Error('foto'));
    leitor.readAsDataURL(blob);
  });

/** null quando não há foto (404): o avatar mostra as iniciais. */
export const buscarImagem = async (rota: string): Promise<string | null> => {
  try {
    const { data } = await api.get<Blob>(rota, { responseType: 'blob' });
    return await lerComoDataUrl(data);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
};

/** Endereço da imagem com a versão (fotoAtualizadaEm): foto nova, endereço novo, sem imagem velha no cache. */
export const comVersao = (rota: string, versao?: string | null) => (versao ? `${rota}?v=${encodeURIComponent(versao)}` : rota);

/**
 * Minha foto: o /me diz se há foto (fotoAtualizadaEm). Sem foto, nenhum GET da imagem; com foto, o endereço leva a versão.
 * `temFoto` fica undefined enquanto o /me não chega.
 */
export const useMinhaFoto = () => {
  const { user } = useAuth();
  const meQ = useUsuarioMe({ enabled: !!user });
  const versao = meQ.data?.fotoAtualizadaEm ?? null;
  const q = useQuery({
    queryKey: fotoPerfilKeys.minha(versao),
    queryFn: () => buscarImagem(comVersao(ROTA_MINHA, versao)),
    enabled: !!user && !!versao,
    staleTime: Infinity,
  });
  const carregou = meQ.isSuccess;
  return {
    data: carregou ? (versao ? (q.data ?? null) : null) : null,
    temFoto: carregou ? !!versao : undefined,
    isError: meQ.isError || q.isError,
  };
};

/** Foto de outro usuário da mesma clínica (lista de Usuários); sem foto (versão null), nenhum GET. */
export const useFotoUsuario = (id: string | undefined, versao: string | null | undefined) =>
  useQuery({
    queryKey: fotoPerfilKeys.usuario(id ?? '', versao),
    queryFn: () => buscarImagem(comVersao(`/api/usuarios/${id}/foto`, versao)),
    enabled: !!id && !!versao,
    staleTime: Infinity,
  });

const enviar = async (arquivo: Blob) => {
  const corpo = new FormData();
  const ext = arquivo.type === 'image/png' ? 'png' : arquivo.type === 'image/webp' ? 'webp' : 'jpg';
  corpo.append('arquivo', arquivo, `foto.${ext}`);
  await api.put(ROTA_MINHA, corpo, { headers: { 'Content-Type': 'multipart/form-data' } });
};

export const useEnviarMinhaFoto = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: enviar,
    // O /me e a lista de Usuários trazem a nova versão (fotoAtualizadaEm)
    onSuccess: () => qc.invalidateQueries({ queryKey: usuarioKeys.all }),
  });
};

export const useRemoverMinhaFoto = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.delete(ROTA_MINHA);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: usuarioKeys.all }),
  });
};

/** "data:image/jpeg;base64,..." em Blob, sem rede; null se o conteúdo estiver corrompido (o chamador descarta a chave). */
export const dataUrlParaBlob = (dataUrl: string): Blob | null => {
  try {
    const m = /^data:([^;,]+);base64,(.*)$/.exec(dataUrl);
    if (!m) return null;
    const bin = atob(m[2]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: m[1] });
  } catch {
    return null;
  }
};

/**
 * Migração da foto que ficava só no navegador (localStorage), uma vez por sessão e sem perguntar nada:
 * se o servidor ainda não tem foto, a antiga é enviada; em seguida a cópia local é apagada.
 * Se o servidor já tem foto, a local é só apagada. Falha de rede mantém a local para a próxima tentativa.
 */
export const useMigrarFotoLocal = () => {
  const { user } = useAuth();
  const fotoQ = useMinhaFoto();
  const enviarM = useEnviarMinhaFoto();
  const feito = useRef(false);
  const chave = photoKeys.user(user?.email);

  useEffect(() => {
    if (feito.current || !chave || fotoQ.temFoto === undefined) return;
    const local = getPhoto(chave);
    if (!local) return;
    feito.current = true;
    if (fotoQ.temFoto) {
      removePhoto(chave);
      return;
    }
    const blob = dataUrlParaBlob(local);
    if (!blob) {
      removePhoto(chave);
      return;
    }
    // Promessa (não os callbacks do mutate): conclui mesmo se o topo remontar quando o /me é relido
    enviarM
      .mutateAsync(blob)
      .then(() => removePhoto(chave))
      .catch((err: unknown) => {
        // Recusada pelo servidor (formato ou tamanho): não há o que aproveitar
        if (err instanceof ApiError && err.status === 400) removePhoto(chave);
      });
  }, [chave, fotoQ.temFoto, enviarM]);
};

import { useEffect, useMemo, useState } from 'react';
import { ApiError } from '../../lib/api';
import { ACCEPT_FOTO, prepararFoto } from '../../lib/fotoPerfil';
import { getPhoto, photoKeys, removePhoto } from '../../lib/profilePhotos';
import {
  useEnviarFotoCadastro,
  useFotoCadastro,
  usePermissaoFoto,
  type AlvoFoto,
  type TipoCadastroFoto,
} from '../../services/fotoCadastroService';
import { dataUrlParaBlob } from '../../services/fotoPerfilService';
import { Avatar } from '../ui/Avatar';
import { bokkaToast } from '../ui/Toast';

type Tamanho = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

// Chaves de foto antiga já tratadas nesta sessão (a migração roda uma vez por cadastro)
const migradas = new Set<string>();

/**
 * Migração da foto que ficava só no navegador: se o servidor não tem foto e o usuário pode alterar o cadastro, ela é
 * enviada uma vez e a cópia local apagada; se o servidor já tem, a local só é apagada. Recusa de formato descarta;
 * outras falhas (sem permissão, cadastro inativo, rede) mantêm a local para outra tentativa.
 */
const useMigrarFotoCadastro = (alvo: AlvoFoto | null, temFoto: boolean | undefined) => {
  const { alterar } = usePermissaoFoto(alvo?.tipo ?? 'paciente');
  const enviarM = useEnviarFotoCadastro();
  const chave = alvo ? photoKeys[alvo.tipo](alvo.id) : null;
  useEffect(() => {
    if (!alvo || !chave || temFoto === undefined || migradas.has(chave)) return;
    const local = getPhoto(chave);
    if (!local) return;
    if (temFoto) {
      migradas.add(chave);
      removePhoto(chave);
      return;
    }
    if (!alterar) return;
    migradas.add(chave);
    const blob = dataUrlParaBlob(local);
    if (!blob) {
      removePhoto(chave);
      return;
    }
    // Promessa (não os callbacks do mutate): conclui mesmo se o avatar remontar quando a lista é relida
    enviarM
      .mutateAsync({ alvo, arquivo: blob })
      .then(() => removePhoto(chave))
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 400) removePhoto(chave);
      });
  }, [alvo, chave, temFoto, alterar, enviarM]);
};

interface AvatarCadastroProps {
  tipo: TipoCadastroFoto;
  id?: string | null;
  /** fotoAtualizadaEm do cadastro: null sem foto (nenhum GET); undefined quando o dado não traz o campo. */
  versao?: string | null;
  name?: string | null;
  size?: Tamanho;
  ring?: boolean;
  className?: string;
  /** Troca a foto direto no servidor ao escolher o arquivo (só para quem pode alterar o cadastro). */
  editable?: boolean;
}

/** Avatar de dentista, funcionário ou paciente com a foto do servidor; sem foto, as iniciais. */
export const AvatarCadastro = ({ tipo, id, versao, name, size, ring, className, editable }: AvatarCadastroProps) => {
  const alvo = useMemo<AlvoFoto | null>(() => (id ? { tipo, id } : null), [tipo, id]);
  const fotoQ = useFotoCadastro(alvo, versao);
  const { alterar } = usePermissaoFoto(tipo);
  const enviarM = useEnviarFotoCadastro();
  const [preparando, setPreparando] = useState(false);
  // Há foto no servidor? Pela versão, quando o cadastro a traz; senão, pela consulta
  const temFoto = versao !== undefined ? !!versao : fotoQ.isSuccess ? !!fotoQ.data : undefined;
  useMigrarFotoCadastro(alvo, temFoto);

  const trocar = async (arquivo: File) => {
    if (!alvo) return;
    setPreparando(true);
    try {
      const foto = await prepararFoto(arquivo);
      await enviarM.mutateAsync({ alvo, arquivo: foto });
      bokkaToast.success('Foto atualizada.');
    } catch (err) {
      const msg =
        err instanceof ApiError ? (err.fieldErrors().arquivo ?? err.friendlyMessage()) : err instanceof Error ? err.message : null;
      bokkaToast.error(msg ?? 'Não foi possível enviar a foto. Tente novamente.');
    } finally {
      setPreparando(false);
    }
  };

  const podeEditar = !!editable && alterar && !!alvo;
  return (
    <Avatar
      remoteSrc={fotoQ.data}
      carregando={!!versao && fotoQ.isPending}
      name={name}
      size={size}
      ring={ring}
      className={className}
      editable={podeEditar}
      accept={ACCEPT_FOTO}
      rotuloArquivo="Trocar foto"
      enviando={preparando}
      onFileSelect={podeEditar ? (f) => void trocar(f) : undefined}
    />
  );
};

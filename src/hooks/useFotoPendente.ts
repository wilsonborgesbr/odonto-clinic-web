import { useMemo, useState } from 'react';
import { bokkaToast } from '../components/ui/Toast';
import { ApiError } from '../lib/api';
import { prepararFoto } from '../lib/fotoPerfil';
import {
  useEnviarFotoCadastro,
  useFotoCadastro,
  useRemoverFotoCadastro,
  type AlvoFoto,
  type TipoCadastroFoto,
} from '../services/fotoCadastroService';
import { lerComoDataUrl } from '../services/fotoPerfilService';

type Pendente = { tipo: 'nova'; arquivo: Blob; previa: string } | { tipo: 'remover' } | null;

/**
 * Foto escolhida no formulário de dentista, funcionário ou paciente: fica pendente e é gravada no servidor
 * depois que o cadastro é salvo (gravar()).
 */
/** `id` ausente: cadastro novo; a foto escolhida é gravada com o id devolvido depois de salvar os dados. */
export const useFotoPendente = (tipo: TipoCadastroFoto, id: string | null | undefined, versao: string | null | undefined) => {
  const alvo = useMemo<AlvoFoto | null>(() => (id ? { tipo, id } : null), [tipo, id]);
  const fotoQ = useFotoCadastro(alvo, versao);
  const enviarM = useEnviarFotoCadastro();
  const removerM = useRemoverFotoCadastro();
  const [pendente, setPendente] = useState<Pendente>(null);
  const [preparando, setPreparando] = useState(false);

  const escolher = async (arquivo: File) => {
    setPreparando(true);
    try {
      const reduzida = await prepararFoto(arquivo);
      setPendente({ tipo: 'nova', arquivo: reduzida, previa: await lerComoDataUrl(reduzida) });
    } catch (err) {
      bokkaToast.error(err instanceof Error ? err.message : 'Não foi possível ler a imagem. Envie outro arquivo.');
    } finally {
      setPreparando(false);
    }
  };

  /**
   * Edição: chamada antes dos dados, com o botão em carregamento; false se falhar (o formulário fica aberto e os dados
   * não são enviados). Cadastro novo: chamada depois de salvar, com o id devolvido; se falhar, o cadastro continua salvo
   * e o aviso diz isso.
   */
  const gravar = async (idNovo?: string): Promise<boolean> => {
    const destino: AlvoFoto | null = idNovo ? { tipo, id: idNovo } : alvo;
    if (!destino || !pendente) return true;
    try {
      if (pendente.tipo === 'nova') await enviarM.mutateAsync({ alvo: destino, arquivo: pendente.arquivo });
      else await removerM.mutateAsync(destino);
      setPendente(null);
      return true;
    } catch (err) {
      const detalhe = err instanceof ApiError ? (err.fieldErrors().arquivo ?? err.friendlyMessage()) : 'Tente novamente.';
      bokkaToast.error(
        idNovo
          ? `O cadastro foi salvo, mas a foto não. ${detalhe} Envie a foto novamente pela edição do cadastro.`
          : `Não foi possível salvar a foto. ${detalhe}`,
      );
      return false;
    }
  };

  return { atual: fotoQ.data ?? null, pendente, preparando, escolher, setPendente, gravar };
};

export type EstadoFotoPendente = ReturnType<typeof useFotoPendente>;

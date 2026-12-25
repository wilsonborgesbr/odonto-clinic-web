import { useRef } from 'react';
import { bokkaToast } from '../../../components/ui/Toast';
import { useAprovarOrcamento, useDesfazerAprovacao } from '../../../services/orcamentoService';
import type { AcaoOrcamento } from '../../../types';
import { mensagemDeErro } from './comum';

/** A operação que ficou pela metade, quando o servidor oferece concluir. */
export const pendencia = (acoes: AcaoOrcamento[]) =>
  acoes.includes('CONCLUIR_APROVACAO') ? 'aprovacao' : acoes.includes('CONCLUIR_CORRECAO') ? 'correcao' : null;

export const useConcluirOperacao = () => {
  const aprovarM = useAprovarOrcamento();
  const desfazerM = useDesfazerAprovacao();
  // Dois cliques antes de a tela redesenhar o botão não podem virar dois pedidos
  const emCurso = useRef(false);

  const concluir = async (id: string, tipo: 'aprovacao' | 'correcao') => {
    if (emCurso.current) return;
    emCurso.current = true;
    try {
      if (tipo === 'aprovacao') await aprovarM.mutateAsync({ id });
      else await desfazerM.mutateAsync(id);
      bokkaToast.success(tipo === 'aprovacao' ? 'Aprovação concluída.' : 'Correção concluída.');
    } catch (err) {
      bokkaToast.error(mensagemDeErro(err, 'Não foi possível concluir. Tente novamente.'));
    } finally {
      emCurso.current = false;
    }
  };

  return { concluir, concluindo: aprovarM.isPending || desfazerM.isPending };
};

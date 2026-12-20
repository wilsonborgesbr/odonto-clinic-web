import { useState } from 'react';
import { ApiError } from '../../lib/api';
import {
  linhasParaRegras,
  mesmasRegras,
  regrasParaLinhas,
  textoDoErro,
  type LinhaRegra,
} from '../../lib/relatorioComissoes';
import { useSalvarRegras } from '../../services/comissaoService';
import type { RegraComissao } from '../../types';

/**
 * Estado das regras no modal de comissões (seção 31): linhas editáveis, bloco aberto, erros por posição e o PUT
 * próprio, enviado só quando as regras mudaram.
 */
export const useRegrasEditaveis = (salvas: readonly RegraComissao[] = []) => {
  const [linhas, setLinhasEstado] = useState<LinhaRegra[]>(() => regrasParaLinhas(salvas));
  const [aberto, setAberto] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const salvar = useSalvarRegras();

  const setLinhas = (l: LinhaRegra[]) => {
    setLinhasEstado(l);
    setErros({});
  };

  /** Valida no navegador; com erro, abre o bloco e devolve null. */
  const validar = (): RegraComissao[] | null => {
    const { regras, erros: locais } = linhasParaRegras(linhas);
    setErros(locais);
    if (!Object.keys(locais).length) return regras;
    setAberto(true);
    return null;
  };

  /** Grava se mudou. Devolve as regras finais ou, na falha, a mensagem geral (os erros de campo ficam nas linhas). */
  const gravar = async (
    dentistaId: string,
    regras: RegraComissao[],
  ): Promise<{ regras: RegraComissao[] } | { falha: string }> => {
    if (mesmasRegras(regras, salvas)) return { regras };
    try {
      return { regras: (await salvar.mutateAsync({ dentistaId, regras })).regras };
    } catch (e) {
      const campos = e instanceof ApiError ? e.fieldErrors() : {};
      setErros(campos);
      setAberto(true);
      return {
        falha: `O modelo foi salvo, mas as regras não. ${Object.keys(campos).length ? 'Corrija as regras indicadas e salve de novo.' : textoDoErro(e, 'Tente salvar de novo.')}`,
      };
    }
  };

  return { linhas, setLinhas, aberto, setAberto, erros, validar, gravar, pendente: salvar.isPending };
};

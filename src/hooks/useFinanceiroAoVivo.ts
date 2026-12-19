import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { asaasFinanceiroKeys } from '../services/asaasFinanceiroService';
import { contaPagarKeys, contaReceberKeys, useVersaoFinanceiro } from '../services/financeiroService';
import { notaFiscalKeys } from '../services/notaFiscalAsaasService';
import { invalidarRelatoriosFinanceiros } from '../services/relatorioService';

/**
 * Mantém a tela do financeiro em dia sem F5: lê a versão do financeiro a cada 10 s e, quando ela muda (baixa de outro
 * usuário, pagamento no Asaas, conta nova), recarrega as contas a receber e a pagar e o saldo do Asaas.
 * A primeira versão lida só serve de base: as listas acabaram de carregar com a tela.
 */
export const useFinanceiroAoVivo = () => {
  const qc = useQueryClient();
  const versao = useVersaoFinanceiro().data?.versao;
  const ultima = useRef<number | null>(null);

  useEffect(() => {
    if (versao === undefined) return;
    if (ultima.current !== null && ultima.current !== versao) {
      void qc.invalidateQueries({ queryKey: contaReceberKeys.all });
      void qc.invalidateQueries({ queryKey: contaPagarKeys.all });
      void qc.invalidateQueries({ queryKey: asaasFinanceiroKeys.saldo() });
      // Nota autorizada, recusada ou cancelada pelo webhook também sobe a versão
      void qc.invalidateQueries({ queryKey: notaFiscalKeys.notas() });
      // Baixa de outro usuário ou do Asaas também muda os relatórios financeiros
      void invalidarRelatoriosFinanceiros(qc);
    }
    ultima.current = versao;
  }, [versao, qc]);
};

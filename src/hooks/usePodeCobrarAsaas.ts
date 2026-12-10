import { useAuth } from '../context/AuthContext';
import { useStatusAsaasFinanceiro } from '../services/asaasFinanceiroService';
import { useRecursoForaDoPlano } from '../services/assinaturaService';

/**
 * Mostra o "Cobrar" das contas a receber? Só para proprietário e sócio (o status da conexão é só deles), com o Asaas
 * conectado e aceitando a chave, e no Pro ou Master. Em qualquer outro caso, inclusive enquanto carrega ou se a consulta
 * falhar, a resposta é false e a tela fica só com o fluxo manual: a integração soma, nunca obriga.
 * `ativo` false: nem consulta o status (que vai ao Asaas e é lento), para telas em que a cobrança não aparece.
 */
export const usePodeCobrarAsaas = (ativo = true): boolean => {
  const { user } = useAuth();
  const ehDono = ativo && (user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO');
  const status = useStatusAsaasFinanceiro(ehDono).data;
  const foraDoPlano = useRecursoForaDoPlano('asaasFinanceiro');
  return ehDono && !!status?.conectado && status.syncStatus === 'ATIVO' && !foraDoPlano;
};

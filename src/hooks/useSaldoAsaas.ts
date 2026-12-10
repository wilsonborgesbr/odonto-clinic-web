import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';
import { useConsultaSaldoAsaas } from '../services/asaasFinanceiroService';
import { useAssinatura, usePlanosAssinatura, useRecursoForaDoPlano } from '../services/assinaturaService';

/**
 * Saldo da conta Asaas para o card do financeiro. Só proprietário e sócio veem (os outros cargos nem consultam), e fora
 * do plano com Asaas o card some: a integração soma, nunca obriga. Um 403 do backend também esconde o card.
 * Só consulta depois de saber o plano, para o card não piscar (e levar 403) no plano sem Asaas.
 */
export const useSaldoAsaas = () => {
  const { user } = useAuth();
  const ehDono = user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO';
  const assinaturaQ = useAssinatura({ auxiliar: true });
  const planosQ = usePlanosAssinatura();
  const planoConhecido = (!!assinaturaQ.data && !!planosQ.data) || assinaturaQ.isError || planosQ.isError;
  const foraDoPlano = useRecursoForaDoPlano('asaasFinanceiro');
  const ativo = ehDono && planoConhecido && !foraDoPlano;
  const consulta = useConsultaSaldoAsaas(ativo);
  const recusado = consulta.error instanceof ApiError && consulta.error.status === 403;
  return { mostrar: ativo && !recusado, consulta };
};

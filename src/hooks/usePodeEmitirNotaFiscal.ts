import { useAuth } from '../context/AuthContext';
import { useStatusAsaasFinanceiro } from '../services/asaasFinanceiroService';
import { useAssinatura, usePlanosAssinatura, useRecursoForaDoPlano } from '../services/assinaturaService';

/**
 * Mostra o "Nota fiscal" nas contas a receber? Exige a permissão EMITIR_NOTA_FISCAL e o plano Pro ou Master (só depois
 * de saber o plano, para não piscar). Para proprietário e sócio, exige também a conta Asaas conectada e ativa (os
 * outros cargos não leem a conexão: o backend responde 403 a quem não é dono).
 *
 * A aptidão fiscal (aptaParaEmitir) vem por conta, no GET /notas/conta/{id}, que o backend guarda em cache: a janela
 * mostra o aviso antes do botão de emitir, para qualquer cargo. Assim a lista não consulta o Asaas a cada visita (a
 * situação fiscal completa leva até ~22 s). `ativo` false: nem consulta (telas em que a nota não aparece).
 */
export const usePodeEmitirNotaFiscal = (ativo = true): boolean => {
  const { user, hasPermissao } = useAuth();
  const temPermissao = ativo && hasPermissao('EMITIR_NOTA_FISCAL');
  const ehDono = user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO';
  const assinaturaQ = useAssinatura({ auxiliar: true });
  const planosQ = usePlanosAssinatura();
  const planoConhecido = (!!assinaturaQ.data && !!planosQ.data) || assinaturaQ.isError || planosQ.isError;
  const foraDoPlano = useRecursoForaDoPlano('notaFiscal');
  const planoOk = temPermissao && planoConhecido && !foraDoPlano;

  const status = useStatusAsaasFinanceiro(planoOk && ehDono).data;

  if (!planoOk) return false;
  if (!ehDono) return true;
  return !!status?.conectado && status.syncStatus === 'ATIVO';
};

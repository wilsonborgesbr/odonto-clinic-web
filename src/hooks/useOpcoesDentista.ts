import { useAuth } from '../context/AuthContext';
import { usePlanoRelatorios } from '../services/assinaturaService';
import { useConfiguracaoComissao } from '../services/comissaoService';
import { useDentistasAtivos } from '../services/dentistaService';

export interface OpcoesDentista {
  /** Há de onde listar os dentistas para este perfil; sem isso o campo não aparece e o vínculo atual fica como está. */
  disponivel: boolean;
  carregando: boolean;
  opcoes: { value: string; label: string }[];
}

/**
 * Dentistas para o campo "Dentista" do procedimento e da conta a receber. A lista vem de `/api/dentistas` (quem tem
 * Dentistas ou Agenda) ou, para o financeiro do plano com relatórios avançados, da configuração das comissões, que
 * também traz os inativos pelo nome. O dentista já vinculado entra na lista mesmo inativo, para não sumir da tela.
 */
export const useOpcoesDentista = (atualId: string | null | undefined): OpcoesDentista => {
  const { hasPermissao } = useAuth();
  const plano = usePlanoRelatorios();
  const pelaAgenda = hasPermissao('DENTISTAS') || hasPermissao('AGENDAMENTOS');
  const pelaComissao =
    !pelaAgenda && hasPermissao('AUDITORIA_FINANCEIRA') && plano.conhecido && !plano.foraDoPlano;
  const ativosQ = useDentistasAtivos({ enabled: pelaAgenda });
  const configQ = useConfiguracaoComissao(pelaComissao);

  if (pelaAgenda) {
    const lista = (ativosQ.data ?? []).map((d) => ({ value: d.id, label: d.nomeCompleto }));
    if (atualId && ativosQ.data && !lista.some((o) => o.value === atualId)) {
      lista.push({ value: atualId, label: 'Dentista atual (inativo)' });
    }
    return { disponivel: !ativosQ.isError, carregando: ativosQ.isLoading, opcoes: lista };
  }
  if (pelaComissao) {
    const todos = configQ.data?.dentistas ?? [];
    const lista = todos
      .filter((d) => d.ativo || d.dentistaId === atualId)
      .map((d) => ({ value: d.dentistaId, label: d.ativo ? d.nome : `${d.nome} (inativo)` }));
    return { disponivel: !configQ.isError, carregando: configQ.isLoading, opcoes: lista };
  }
  return { disponivel: false, carregando: false, opcoes: [] };
};

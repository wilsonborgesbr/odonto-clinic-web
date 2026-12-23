import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EscolhaClinica } from '../components/EscolhaClinica';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';
import { useMinhasClinicas } from '../services/contaClinicaService';

/** Rótulo da troca no topo (tooltip), no menu do perfil e em Meu perfil (conta com 2 ou mais locais). */
export const ROTULO_TROCAR_LOCAL = 'Trocar de clínica ou consultório';
/** Com 1 local só: título da vitrine e dica do botão do topo (não há para onde trocar). */
export const ROTULO_LOCAIS_DA_CONTA = 'Clínicas e consultórios da conta';

const MSG_INDISPONIVEL = 'Este local não está mais disponível para a sua conta.';
const MSG_FALHA = 'Não foi possível entrar neste local.';

/**
 * Abre a vitrine de locais com a sessão (sem senha). Usado no topo e em Meu perfil. Com 1 local só, mostra o local
 * atual e, para o proprietário ou sócio, o cartão "Cadastrar outra clínica ou consultório" (que também aparece com 2 ou mais).
 */
export const useTrocaDeClinica = () => {
  const { trocarClinica, user } = useAuth();
  const navigate = useNavigate();
  const clinicasQ = useMinhasClinicas();
  const [aberta, setAberta] = useState(false);
  const [escolhendoId, setEscolhendoId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const clinicas = clinicasQ.data ?? [];

  const escolher = async (clinicaId: string) => {
    setErro(null);
    setEscolhendoId(clinicaId);
    try {
      await trocarClinica(clinicaId);
      setAberta(false);
      // Começa do início na outra clínica: nenhuma tela da anterior fica no histórico
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setErro(MSG_INDISPONIVEL);
        void clinicasQ.refetch();
      } else {
        setErro(MSG_FALHA);
      }
    } finally {
      setEscolhendoId(null);
    }
  };

  // Cadastro de outro local na mesma conta: proprietário (clínica ou dentista autônomo) e sócio. O novo local tem
  // assinatura própria e quem cadastra vira o proprietário dele. O cadastro pede a senha da conta
  // (POST /auth/register-clinica com conta existente).
  const cadastrarOutro =
    user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO'
      ? () => {
          setAberta(false);
          // Nome e e-mail o cadastro lê da sessão
          navigate('/registro', { state: { novoLocal: true } });
        }
      : undefined;
  const varios = clinicas.length >= 2;

  return {
    /** Troca de verdade (menu do perfil e Meu perfil): 2 ou mais clínicas ativas na conta. */
    disponivel: varios,
    /** O botão do topo abre a vitrine com qualquer quantidade de locais (sem a lista, fica só o nome). */
    temLocal: clinicas.length >= 1,
    /** Dica e rótulo acessível do botão do topo. */
    rotulo: varios ? ROTULO_TROCAR_LOCAL : ROTULO_LOCAIS_DA_CONTA,
    total: clinicas.length,
    abrir: () => {
      setErro(null);
      setAberta(true);
      void clinicasQ.refetch();
    },
    tela: (
      <EscolhaClinica
        open={aberta}
        titulo={varios ? undefined : ROTULO_LOCAIS_DA_CONTA}
        clinicas={clinicas}
        escolhendoId={escolhendoId}
        erro={erro}
        onEscolher={(id) => void escolher(id)}
        onSair={() => setAberta(false)}
        rotuloSair="Voltar"
        email={user?.email}
        onCadastrar={cadastrarOutro}
      />
    ),
  };
};

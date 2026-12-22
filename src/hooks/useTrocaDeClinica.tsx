import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EscolhaClinica } from '../components/EscolhaClinica';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';
import { useMinhasClinicas } from '../services/contaClinicaService';

const MSG_INDISPONIVEL = 'Esta clínica não está mais disponível para a sua conta.';
const MSG_FALHA = 'Não foi possível trocar de clínica. Tente novamente.';

/** Abre a tela "Escolha a clínica" com a sessão (sem senha). Usado no topo e em Meu perfil. */
export const useTrocaDeClinica = () => {
  const { trocarClinica } = useAuth();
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

  return {
    /** O botão só existe com 2 ou mais clínicas ativas na conta. */
    disponivel: clinicas.length >= 2,
    total: clinicas.length,
    abrir: () => {
      setErro(null);
      setAberta(true);
      void clinicasQ.refetch();
    },
    tela: (
      <EscolhaClinica
        open={aberta}
        clinicas={clinicas}
        escolhendoId={escolhendoId}
        erro={erro}
        onEscolher={(id) => void escolher(id)}
        onSair={() => setAberta(false)}
        rotuloSair="Voltar"
      />
    ),
  };
};

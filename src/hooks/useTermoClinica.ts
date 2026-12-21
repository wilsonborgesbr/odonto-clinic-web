import { useAuth } from '../context/AuthContext';
import { useDadosClinica } from '../services/dadosClinicaService';

/**
 * Termo do estabelecimento pelo tipo de cadastro: pessoa jurídica é "clínica", pessoa física (dentista autônomo) é
 * "consultório". Enquanto os dados não chegam, vale "clínica".
 */
export const useTermoClinica = () => {
  const { isAuthenticated } = useAuth();
  const pf = useDadosClinica(isAuthenticated).data?.tipoPessoa === 'PF';
  return {
    pf,
    termo: pf ? 'consultório' : 'clínica',
    Termo: pf ? 'Consultório' : 'Clínica',
    /** "da clínica" ou "do consultório" */
    doTermo: pf ? 'do consultório' : 'da clínica',
  };
};

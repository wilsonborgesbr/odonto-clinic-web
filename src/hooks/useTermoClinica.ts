import { useAuth } from '../context/AuthContext';
import { ehConsultorio, frasesDoTermo, type FrasesTermo } from '../lib/termoClinica';
import { useDadosClinica } from '../services/dadosClinicaService';

/**
 * Termo do estabelecimento ("clínica" ou "consultório") pelo campo `denominacao` dos dados do local, com frases
 * prontas para a concordância. Pessoa física é sempre consultório; pessoa jurídica escolhe em Configurações.
 * Enquanto os dados não chegam, vale "clínica".
 */
export const useTermoClinica = (): FrasesTermo => {
  const { isAuthenticated } = useAuth();
  const dados = useDadosClinica(isAuthenticated).data;
  return frasesDoTermo(ehConsultorio(dados));
};

/**
 * Como `useTermoClinica`, mas null enquanto a primeira consulta dos dados está em andamento: para avisos que saem uma
 * vez só (toast) e não podem aparecer com o termo provisório. Com erro na consulta, vale "clínica".
 */
export const useTermoClinicaPronto = (): FrasesTermo | null => {
  const { isAuthenticated } = useAuth();
  const dadosQ = useDadosClinica(isAuthenticated);
  return dadosQ.isLoading ? null : frasesDoTermo(ehConsultorio(dadosQ.data));
};

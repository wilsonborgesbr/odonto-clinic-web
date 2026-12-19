import { useAuth } from '../context/AuthContext';
import type { PermissaoEnum } from '../types';

export const ROTA_PENDENCIAS = '/cadastros/pendencias';

// Os módulos que têm cadastro com pendência; a mesma lista do backend (PendenciaCadastroService)
const MODULOS_COM_PENDENCIA: PermissaoEnum[] = ['PACIENTES', 'FUNCIONARIOS', 'DENTISTAS', 'CONVENIOS', 'CONFIGURACOES'];

/** Pode consultar as pendências quem tem permissão em ao menos um módulo com cadastro (senão o backend dá 403). */
export const usePodeVerPendencias = (): boolean => {
  const { user, hasPermissao } = useAuth();
  if (!user) return false;
  return MODULOS_COM_PENDENCIA.some(hasPermissao);
};

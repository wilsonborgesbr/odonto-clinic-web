import { limparPendenciasDispensado } from './api';
import { PREF_COMPARAR, PREF_METRICA, PREF_PERIODO } from './produtividade';

/**
 * Conta única (docs/contrato-conta-unica.md): o login não pede mais o código da clínica.
 * Fica só a última clínica acessada (pelo id), para destacá-la na tela "Escolha onde deseja entrar".
 * Links antigos com ?c= continuam abrindo as telas: o parâmetro é ignorado.
 */
const ULTIMA_CLINICA_KEY = 'bokka:ultimaClinicaId';
// Chave antiga (código digitado no login): apagada na primeira entrada da versão nova
const CHAVE_ANTIGA = 'bokka:lastClinicaCodigo';

export const lerUltimaClinica = (): string | null => {
  try {
    return localStorage.getItem(ULTIMA_CLINICA_KEY);
  } catch {
    return null;
  }
};

export const salvarUltimaClinica = (clinicaId?: string | null) => {
  try {
    localStorage.removeItem(CHAVE_ANTIGA);
    if (clinicaId) localStorage.setItem(ULTIMA_CLINICA_KEY, clinicaId);
  } catch {
    /* sem localStorage: só não destaca a última clínica */
  }
};

/**
 * Estado de tela que pertence à clínica da sessão: ao trocar de clínica, nada dele pode aparecer na outra.
 * Ficam as preferências da pessoa (tema, olho do financeiro, avisos de ajuda já vistos).
 */
const CHAVES_DA_CLINICA = ['bokka:notifications:lastSeen', PREF_METRICA, PREF_PERIODO, PREF_COMPARAR];

export const limparEstadoDaClinica = () => {
  try {
    CHAVES_DA_CLINICA.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* sem localStorage: nada a limpar */
  }
  // Avisos dispensados nesta sessão (pendências, e-mail, assinatura) valiam para a clínica anterior
  limparPendenciasDispensado();
};

import type { BadgeTone } from '../components/ui/Badge';
import { FRASES_CLINICA, type FrasesTermo } from './termoClinica';
import type {
  ConexaoGoogleCalendar,
  EscopoGoogleCalendar,
  MotivoBloqueioGoogle,
  SyncStatusGoogle,
} from '../types';

/** Escopos da sincronização, com o termo do local ("da clínica" ou "do consultório"). */
export const escoposGoogle = (t: FrasesTermo): Record<EscopoGoogleCalendar, { titulo: string; descricao: string }> => ({
  SOMENTE_PROPRIO: {
    titulo: 'Minha agenda de profissional',
    descricao:
      'Só as consultas do dentista vinculado ao seu usuário, na sua agenda do Google. Seu usuário precisa estar ligado a um dentista ativo.',
  },
  TODOS_DA_CLINICA: {
    titulo: `Agenda completa ${t.doTermo}`,
    descricao: `Todas as consultas ${t.doTermo}, na sua agenda do Google. Não precisa ser dentista. Para quem organiza a agenda de todos, como a recepção. Só o proprietário ou sócio escolhe quem recebe esse acesso.`,
  },
});

/** Mensagem do card de Configurações quando `podeConectar` é false (SEM_PERMISSAO e JA_CONECTADO têm tratamento próprio). */
export const mensagemBloqueioGoogle = (t: FrasesTermo): Record<Exclude<MotivoBloqueioGoogle, 'SEM_PERMISSAO'>, string> => ({
  SEM_DENTISTA_VINCULADO: `Peça ao proprietário para liberar "Agenda completa ${t.doTermo}" para você.`,
  DENTISTA_INATIVO: 'O cadastro do dentista vinculado a você está inativo. Fale com o proprietário.',
  JA_CONECTADO: 'Já existe uma conexão ativa para o seu usuário.',
});

export const SYNC_STATUS: Record<
  SyncStatusGoogle,
  { rotulo: string; curto: string; tom: BadgeTone; explicacao: string }
> = {
  ATIVO: {
    rotulo: 'Sincronizando',
    curto: 'Sincronizando',
    tom: 'success',
    explicacao:
      'As consultas do Bokka estão sendo enviadas ao Google. Mudanças de horário feitas no Google chegam sozinhas ao Bokka.',
  },
  PAUSADO_PELO_DONO: {
    rotulo: 'Pausado pelo proprietário',
    curto: 'Pausado',
    tom: 'warning',
    explicacao:
      'O proprietário retirou a permissão desta integração. Nada é enviado nem recebido enquanto isso. Os eventos que já estão no Google continuam lá e não serão atualizados. Solicite ao proprietário nova liberação e, em seguida, reconecte.',
  },
  REVOGADO_PELO_GOOGLE: {
    rotulo: 'Acesso revogado no Google',
    curto: 'Revogado',
    tom: 'danger',
    explicacao:
      'O acesso do Bokka foi removido na conta Google. Reconecte para retomar a sincronização. Como o Bokka perdeu o acesso, os eventos que ele já criou continuam no Google; apague-os por lá se não quiser mantê-los.',
  },
  ERRO_AUTENTICACAO: {
    rotulo: 'Conexão recusada pelo Google',
    curto: 'Erro de acesso',
    tom: 'danger',
    explicacao:
      'O Google recusou esta conexão. Reconecte; se repetir, avise o suporte.',
  },
};

/**
 * Explicação do status. No ATIVO depende da atualização automática (`webhookAtivo`). `paraOutraPessoa` tira a
 * menção ao botão "Sincronizar agora", que só existe para a própria conexão.
 */
export const explicacaoSync = (conexao: ConexaoGoogleCalendar, paraOutraPessoa = false): string => {
  const st = SYNC_STATUS[conexao.syncStatus] ?? SYNC_STATUS.ERRO_AUTENTICACAO;
  if (conexao.syncStatus !== 'ATIVO' || conexao.webhookAtivo) return st.explicacao;
  return paraOutraPessoa
    ? 'As consultas do Bokka estão sendo enviadas ao Google. A atualização automática está desligada, então mudanças de horário feitas no Google ainda não chegam ao Bokka.'
    : 'As consultas do Bokka estão sendo enviadas ao Google. A atualização automática está desligada, então mudanças de horário feitas no Google ainda não chegam ao Bokka. Use "Sincronizar agora" para buscar as mudanças ou desconecte e reconecte.';
};

export const ATUALIZACAO_AUTOMATICA = {
  ativa: 'Ativa. Mudanças de horário feitas no Google chegam sozinhas ao Bokka.',
  desligada: 'Desligada. O que você mudar no Google não chega ao Bokka.',
} as const;

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/**
 * Valor da linha "Última sincronização". O backend manda um LocalDateTime sem fuso, lido aqui como horário local
 * (24 h, sem segundos): hoje/ontem às HH:mm, senão DD/MM (com o ano se for de outro ano). `completo` vai no title.
 */
export const formatarUltimaSincronizacao = (
  iso: string | null | undefined,
  agora: Date = new Date(),
): { texto: string; completo?: string } => {
  if (!iso) return { texto: 'Ainda não sincronizou' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { texto: 'Ainda não sincronizou' };
  const hora = `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
  const dia = `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}`;
  const completo = `${dia}/${d.getFullYear()} às ${hora}`;
  const inicioDoDia = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dias = Math.round((inicioDoDia(agora) - inicioDoDia(d)) / 86_400_000);
  if (dias === 0) return { texto: `hoje às ${hora}`, completo };
  if (dias === 1) return { texto: `ontem às ${hora}`, completo };
  return { texto: d.getFullYear() === agora.getFullYear() ? `${dia} às ${hora}` : completo, completo };
};

export interface MensagemRetornoGoogle {
  tom: 'warning' | 'error';
  texto: string;
}

/** Códigos que o backend devolve em `?googleCalendar=erro&motivo=...`, agrupados em mensagens amigáveis. */
export const mensagemRetornoGoogle = (motivo: string | null, t: FrasesTermo = FRASES_CLINICA): MensagemRetornoGoogle => {
  switch (motivo) {
    case 'acesso_negado':
      return {
        tom: 'warning',
        texto: 'Você não autorizou o acesso ao Google Agenda. Para conectar, aceite as permissões pedidas pelo Google.',
      };
    case 'estado_invalido':
    case 'codigo_ausente':
      return {
        tom: 'warning',
        texto: 'A autorização expirou ou não pôde ser confirmada. Clique em Conectar e tente novamente.',
      };
    case 'usuario_invalido':
    case 'sem_permissao':
      return {
        tom: 'error',
        texto: `Seu usuário não tem permissão para esta conexão. Fale com o proprietário ${t.doTermo}.`,
      };
    case 'ja_conectado':
      return {
        tom: 'warning',
        texto: `Já existe uma conexão ativa para este usuário ou para a agenda geral ${t.doTermo}.`,
      };
    case 'sem_refresh_token':
    case 'escopo_insuficiente':
      return {
        tom: 'error',
        texto:
          'O Google não liberou todas as permissões necessárias. Marque todas as opções na tela do Google; se não aparecer, remova o acesso do Bokka em myaccount.google.com/permissions e tente novamente.',
      };
    case 'falha_google':
      return { tom: 'error', texto: 'O Google não respondeu como esperado. Tente novamente em alguns minutos.' };
    case 'muitas_tentativas':
      return { tom: 'warning', texto: 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.' };
    case 'dados_invalidos':
    case 'erro_interno':
      return { tom: 'error', texto: 'Não foi possível concluir a conexão. Tente novamente; se repetir, avise o suporte.' };
    default:
      return { tom: 'error', texto: 'Não foi possível conectar ao Google Agenda. Tente novamente.' };
  }
};

/** Só segue para o Google por https: a URL vem do nosso backend, mas o redirect é de navegador inteiro. */
export const urlDeAutorizacaoSegura = (url: string): boolean => {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
};

/** Status em que o Bokka não alcança a agenda: ao desconectar, os eventos ficam no Google. */
export const semAcessoAoGoogle = (status: SyncStatusGoogle): boolean =>
  status === 'REVOGADO_PELO_GOOGLE' || status === 'ERRO_AUTENTICACAO';

// Aviso de troca de conta (retorno com `contaTrocada=true`): fica neste navegador até a pessoa fechar
const EVENTO_CONTA_TROCADA = 'bokka:gc-conta-trocada';
export const chaveContaTrocada = (email?: string, clinicaId?: string) =>
  `${EVENTO_CONTA_TROCADA}:${clinicaId ?? ''}:${email ?? ''}`;

export const lerContaTrocada = (chave: string): boolean => {
  try {
    return localStorage.getItem(chave) === '1';
  } catch {
    return false;
  }
};

export const gravarContaTrocada = (chave: string, mostrar: boolean) => {
  try {
    if (mostrar) localStorage.setItem(chave, '1');
    else localStorage.removeItem(chave);
  } catch {
    // Sem armazenamento (janela privada): o aviso não sobrevive à recarga.
  }
  window.dispatchEvent(new Event(EVENTO_CONTA_TROCADA));
};

export const assinarContaTrocada = (avisar: () => void) => {
  window.addEventListener(EVENTO_CONTA_TROCADA, avisar);
  return () => window.removeEventListener(EVENTO_CONTA_TROCADA, avisar);
};

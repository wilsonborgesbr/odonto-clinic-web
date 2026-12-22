import { useAuth } from '../context/AuthContext';
import { bokkaToast } from '../components/ui/Toast';
import { ApiError } from '../lib/api';
import { linkWhatsapp, mensagemConfirmacao } from '../lib/whatsapp';
import { useMarcarConfirmacaoEnviada } from '../services/agendamentoService';
import type { Agendamento } from '../types';
import { useTermoClinica } from './useTermoClinica';

export interface MarcaConfirmacao {
  em: string | null;
  por: string | null;
}

interface EnvioConfirmacao {
  agendamento: Agendamento & { id: string };
  pacienteNome: string;
  /** Já no formato do wa.me (numeroWhatsapp). */
  numero: string;
  profissional?: string | null;
  /** Marca devolvida pelo servidor depois de registrar o envio. */
  onMarca?: (marca: MarcaConfirmacao) => void;
  /** Avisa por toast que o envio foi registrado (quando não há cartão aberto para mostrar a marca). */
  avisar?: boolean;
}

/**
 * Confirmação pelo WhatsApp, fase 1: abre o wa.me com a mensagem pronta e registra que foi enviada.
 * Usado pelo cartão rápido e pelo ícone da linha da agenda (mesmo fluxo e mesma marca).
 */
export const useEnviarConfirmacao = () => {
  const { user } = useAuth();
  const { doTermo } = useTermoClinica();
  const marcarM = useMarcarConfirmacaoEnviada();

  const enviar = ({ agendamento, pacienteNome, numero, profissional, onMarca, avisar }: EnvioConfirmacao) => {
    const mensagem = mensagemConfirmacao({
      paciente: pacienteNome,
      origem: user?.clinicaNome ? `de ${user.clinicaNome}` : doTermo,
      profissional,
      dataHoraInicio: agendamento.dataHoraInicio,
    });
    // Abre já no clique (sem bloqueio de pop-up); a marca é gravada em seguida e uma falha não impede o envio
    window.open(linkWhatsapp(numero, mensagem), '_blank', 'noopener,noreferrer');
    marcarM.mutate(agendamento.id, {
      onSuccess: (a) => {
        onMarca?.({ em: a.confirmacaoEnviadaEm ?? null, por: a.confirmacaoEnviadaPor ?? null });
        if (avisar) bokkaToast.success(`Envio da confirmação a ${pacienteNome} registrado.`);
      },
      onError: (err) =>
        bokkaToast.error(
          err instanceof ApiError && err.status === 409
            ? err.friendlyMessage()
            : 'O WhatsApp foi aberto, mas não foi possível registrar o envio da confirmação.',
        ),
    });
  };

  return { enviar, enviandoId: marcarM.isPending ? marcarM.variables : null };
};

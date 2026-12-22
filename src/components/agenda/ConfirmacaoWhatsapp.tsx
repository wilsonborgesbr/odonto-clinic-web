import { MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { useEnviarConfirmacao, type MarcaConfirmacao } from '../../hooks/useEnviarConfirmacao';
import { diaMesHora, numeroWhatsapp } from '../../lib/whatsapp';
import type { Agendamento, PacienteResumo } from '../../types';
import { Button } from '../ui/Button';

interface ConfirmacaoWhatsappProps {
  /** Agendamento gravado (a mensagem usa os dados salvos). */
  agendamento: Agendamento & { id: string };
  /** Resumo do paciente da agenda (nome e celular). */
  paciente?: PacienteResumo;
  /** Nome do dentista para a mensagem ("Dr(a). Nome"), se conhecido. */
  profissional?: string | null;
}

/**
 * Bloco de confirmação pelo WhatsApp do cartão rápido do agendamento.
 * Só para status Agendado e paciente com celular. Não muda o status: a recepção marca Confirmado quando o paciente responder.
 */
export const ConfirmacaoWhatsapp = ({ agendamento, paciente, profissional }: ConfirmacaoWhatsappProps) => {
  const { enviar, enviandoId } = useEnviarConfirmacao();
  // Marca devolvida pelo servidor depois do clique, até a lista ser relida
  const [marcaLocal, setMarcaLocal] = useState<MarcaConfirmacao | null>(null);
  const marca = marcaLocal ?? {
    em: agendamento.confirmacaoEnviadaEm ?? null,
    por: agendamento.confirmacaoEnviadaPor ?? null,
  };

  const numero = numeroWhatsapp(paciente?.pacienteCelular);
  if (agendamento.status !== 'AGENDADO' || !paciente || !numero) return null;

  const enviada = marca.em ? diaMesHora(marca.em) : null;

  return (
    <div className="flex flex-col gap-2.5 rounded-[10px] border border-bokka-border bg-bokka-surface-2 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <p className="min-w-0 text-[12.5px] leading-snug text-bokka-ink-3 sm:flex-1">
        {enviada ? (
          <>
            Confirmação enviada em{' '}
            <strong className="font-semibold text-bokka-ink-2">
              {enviada.dia} às {enviada.hora}
            </strong>
            {marca.por && (
              <>
                {' '}por <strong className="font-semibold text-bokka-ink-2">{marca.por}</strong>
              </>
            )}
            .
          </>
        ) : (
          'Confirmação ainda não enviada ao paciente.'
        )}
      </p>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        icon={<MessageCircle className="h-4 w-4 text-bokka-success-ink" />}
        title="Enviar confirmação pelo WhatsApp"
        className="w-full sm:w-auto"
        loading={enviandoId === agendamento.id}
        onClick={() =>
          enviar({
            agendamento,
            pacienteNome: paciente.nomeCompleto,
            numero,
            profissional,
            onMarca: setMarcaLocal,
          })
        }
      >
        {/* Tamanho e peso no span: o reset global de button (font: inherit) vence as classes no próprio botão */}
        <span className="text-[13px] font-semibold">{enviada ? 'Reenviar confirmação' : 'Enviar confirmação'}</span>
      </Button>
    </div>
  );
};

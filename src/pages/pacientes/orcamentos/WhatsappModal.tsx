import { CheckCheck, FileDown, Info, MessageCircle } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Skeleton } from '../../../components/ui/Skeleton';
import { bokkaToast } from '../../../components/ui/Toast';
import { nomeArquivoOrcamento } from '../../../lib/orcamentoPdf';
import { formatDate, formatPhone } from '../../../lib/utils';
import { linkWhatsapp, mensagemOrcamento, numeroWhatsapp } from '../../../lib/whatsapp';
import { useOrcamento, useRegistrarWhatsappOrcamento } from '../../../services/orcamentoService';
import { usePaciente } from '../../../services/pacienteService';
import { mensagemDeErro, numeroOrcamento } from './comum';
import { LinhaDocumento } from './LinhaDocumento';
import { useBaixarPdf } from './useBaixarPdf';

interface Props {
  /** null: fechado. */
  orcamentoId: string | null;
  onClose: () => void;
}

/** Baixar o PDF e abrir a conversa. O WhatsApp não recebe o arquivo pelo link: quem envia anexa. */
export const WhatsappModal = ({ orcamentoId, onClose }: Props) =>
  orcamentoId ? <Conteudo key={orcamentoId} orcamentoId={orcamentoId} onClose={onClose} /> : null;

const Conteudo = ({ orcamentoId, onClose }: { orcamentoId: string; onClose: () => void }) => {
  // Leitura nova: a validade e a situação decidem se a conversa pode ser aberta
  const q = useOrcamento(orcamentoId, true);
  const o = q.data;
  const pacienteQ = usePaciente(o?.pacienteId);
  const registrarM = useRegistrarWhatsappOrcamento();
  const { gerando, baixar } = useBaixarPdf();

  const carregando = !q.isFetchedAfterMount || pacienteQ.isLoading;
  const falhou = q.isError || pacienteQ.isError;
  const permitido = !!o?.retrato && o.acoes.includes('ENVIAR_WHATSAPP');
  const telefone = pacienteQ.data?.telefoneCelular;
  const numero = numeroWhatsapp(telefone);
  const mensagem = o?.retrato
    ? mensagemOrcamento({
        paciente: o.retrato.pacienteNome,
        clinica: o.retrato.clinicaNome,
        validade: formatDate(o.validade),
      })
    : '';
  const link = !carregando && !falhou && permitido && numero ? linkWhatsapp(numero, mensagem) : null;

  const registrar = async () => {
    try {
      await registrarM.mutateAsync(orcamentoId);
    } catch (err) {
      bokkaToast.error(
        `A conversa foi aberta, mas o envio não foi registrado. ${mensagemDeErro(err, 'Tente novamente.')}`,
      );
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Enviar pelo WhatsApp"
      subtitle={!carregando && numero ? `Para ${formatPhone(telefone)} · ${pacienteQ.data?.nomeCompleto}` : undefined}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Fechar
          </Button>
          {link ? (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void registrar()}
              className="alvo-toque inline-flex h-10 items-center justify-center gap-2 rounded-md bg-bokka-primary px-4 text-sm font-semibold text-white hover:bg-bokka-primary-hover"
            >
              <MessageCircle className="h-4 w-4" /> Abrir WhatsApp
            </a>
          ) : (
            <Button type="button" icon={<MessageCircle />} disabled>
              Abrir WhatsApp
            </Button>
          )}
        </>
      }
    >
      {carregando ? (
        <div role="status" aria-label="Carregando os dados do envio">
          <Skeleton className="h-40 w-full" rounded="lg" />
        </div>
      ) : falhou || !o ? (
        <div className="space-y-3">
          <p className="text-sm text-bokka-danger-ink">Não foi possível carregar os dados do envio.</p>
          <Button type="button" variant="secondary" onClick={() => void Promise.all([q.refetch(), pacienteQ.refetch()])}>
            Tentar novamente
          </Button>
        </div>
      ) : !permitido ? (
        <p className="text-sm text-bokka-ink">
          Este orçamento não pode ser enviado: somente o que foi enviado, está na validade e não tem substituto.
        </p>
      ) : (
        <div className="space-y-3">
          <p className="flex gap-2 rounded-lg bg-bokka-success-soft p-3 text-sm text-bokka-success-ink">
            <CheckCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Orçamento nº {numeroOrcamento(o.numero)} enviado em {formatDate(o.enviadoEm)}. Os itens e valores não mudam
              mais. Uma alteração cria uma nova versão.
            </span>
          </p>
          {!numero && (
            <p role="alert" className="rounded-lg bg-bokka-warning-soft p-3 text-sm text-bokka-warning-ink">
              O paciente não tem um celular válido no cadastro. Informe o número no cadastro do paciente para abrir a
              conversa.
            </p>
          )}
          <ol className="space-y-3">
            <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-bokka-border p-3">
              <span className="min-w-0 text-sm text-bokka-ink">
                <span className="block font-semibold">1. Baixe o PDF</span>
                <span className="break-all text-xs text-bokka-ink-3">
                  {nomeArquivoOrcamento(numeroOrcamento(o.numero), o.versao)}
                </span>
                <LinhaDocumento orcamento={o} className="text-xs text-bokka-ink-3" />
              </span>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                icon={<FileDown />}
                loading={gerando !== null}
                onClick={() => void baixar(o.id)}
              >
                Baixar PDF
              </Button>
            </li>
            <li className="space-y-2 rounded-lg border border-bokka-border p-3">
              <p className="text-sm font-semibold text-bokka-ink">2. Confira a mensagem e abra a conversa</p>
              <p className="rounded-lg bg-bokka-success-soft p-3 text-sm text-bokka-ink">{mensagem}</p>
              <p className="text-xs text-bokka-ink-3">A mensagem não contém procedimentos, dentes nem valores.</p>
            </li>
          </ol>
          <p className="flex gap-2 rounded-lg bg-bokka-primary-soft p-3 text-sm text-bokka-ink">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>O WhatsApp não anexa o arquivo automaticamente. Anexe o PDF baixado à conversa antes de enviar.</span>
          </p>
        </div>
      )}
    </Modal>
  );
};

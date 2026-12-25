import { useRef, useState } from 'react';
import { Undo2 } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { bokkaToast } from '../../../components/ui/Toast';
import { ApiError } from '../../../lib/api';
import { formatDate } from '../../../lib/utils';
import { useDesfazerAprovacao } from '../../../services/orcamentoService';
import type { Orcamento } from '../../../types';
import { Aviso } from './Aviso';
import { dinheiro, mensagemDeErro, numeroOrcamento } from './comum';
import { ContasDoOrcamento } from './ContasDoOrcamento';

/** Confirmação de desfazer a aprovação. O bloqueio e o motivo vêm do servidor, na resposta. */
export const DesfazerModal = ({ orcamento: o, open, onClose }: { orcamento: Orcamento; open: boolean; onClose: () => void }) => {
  const desfazerM = useDesfazerAprovacao();
  const [recusa, setRecusa] = useState<string | null>(null);
  /** Falha que não é bloqueio (conexão, servidor): dá para tentar de novo. */
  const [falha, setFalha] = useState<string | null>(null);
  const emCurso = useRef(false);
  const vencimentos = o.vencimentos ?? [];
  const procedimentos = o.itens.filter((i) => i.aprovado).length;

  const fechar = () => {
    if (desfazerM.isPending) return;
    setRecusa(null);
    setFalha(null);
    onClose();
  };

  const desfazer = async () => {
    if (emCurso.current) return;
    emCurso.current = true;
    setFalha(null);
    try {
      await desfazerM.mutateAsync(o.id);
      bokkaToast.success('Aprovação desfeita. O orçamento voltou a ficar enviado.');
      onClose();
    } catch (err) {
      const texto = mensagemDeErro(err, 'Não foi possível desfazer a aprovação. Tente novamente.');
      if (err instanceof ApiError && err.status === 409) setRecusa(texto);
      else setFalha(texto);
    } finally {
      emCurso.current = false;
    }
  };

  return (
    <Modal
      open={open}
      onClose={fechar}
      size="lg"
      title="Desfazer aprovação"
      subtitle={`Orçamento nº ${numeroOrcamento(o.numero)}${o.resposta ? ` · Aprovado em ${formatDate(o.resposta.data)}` : ''} · ${dinheiro(vencimentos.length ? vencimentos.reduce((s, v) => s + v.valorCentavos, 0) : o.totalCentavos)}`}
      footer={
        recusa ? (
          <Button type="button" variant="secondary" onClick={fechar}>
            Fechar
          </Button>
        ) : (
          <>
            <Button type="button" variant="secondary" onClick={fechar} disabled={desfazerM.isPending}>
              Voltar
            </Button>
            <Button type="button" variant="danger" icon={<Undo2 />} loading={desfazerM.isPending} onClick={() => void desfazer()}>
              Desfazer aprovação
            </Button>
          </>
        )
      }
    >
      {recusa ? (
        <Aviso tom="perigo" alerta>
          <p className="font-semibold">Não é possível desfazer esta aprovação.</p>
          <p className="mt-1">Ela só pode ser desfeita enquanto nada tiver sido pago, cobrado, faturado, agendado ou iniciado.</p>
          <p className="mt-2">{recusa}</p>
        </Aviso>
      ) : (
        <div className="space-y-4">
          <Aviso tom="alerta">
            Use somente quando a aprovação foi registrada por engano. Só é possível enquanto nada tiver sido pago, cobrado,
            faturado, agendado ou iniciado.
          </Aviso>
          {vencimentos.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-bokka-ink">Contas a receber que serão removidas</h3>
              <ContasDoOrcamento vencimentos={vencimentos} itens={o.itens} />
            </div>
          )}
          <ul className="list-disc space-y-1 pl-5 text-sm text-bokka-ink-2">
            <li>
              {procedimentos === 1
                ? 'O procedimento criado pela aprovação será removido.'
                : `Os ${procedimentos} procedimentos criados pela aprovação serão removidos.`}
            </li>
            <li>O orçamento volta para a situação Enviado, válido até {formatDate(o.validade)}.</li>
            <li>O histórico guarda quem aprovou, quem desfez, a data e o total.</li>
          </ul>
          {falha && (
            <Aviso tom="perigo" alerta>
              {falha}
            </Aviso>
          )}
        </div>
      )}
    </Modal>
  );
};

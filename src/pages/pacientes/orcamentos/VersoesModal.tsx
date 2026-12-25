import { Link } from 'react-router-dom';
import { FileDown } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Skeleton } from '../../../components/ui/Skeleton';
import { nomeProcLabel } from '../../../lib/procedimentoLabels';
import { formatDate } from '../../../lib/utils';
import { useOrcamento, useOrcamentos } from '../../../services/orcamentoService';
import type { OrcamentoResumo } from '../../../types';
import { dinheiro, numeroOrcamento, rotaOrcamento, SITUACAO } from './comum';
import { useBaixarPdf } from './useBaixarPdf';

interface Props {
  open: boolean;
  onClose: () => void;
  pacienteId: string;
  numero: number | null;
}

export const VersoesModal = ({ open, onClose, pacienteId, numero }: Props) => (
  <Modal
    open={open}
    onClose={onClose}
    title={numero === null ? 'Versões do orçamento' : `Versões do orçamento nº ${numeroOrcamento(numero)}`}
    subtitle="Somente consulta."
    footer={
      <Button type="button" variant="secondary" onClick={onClose}>
        Fechar
      </Button>
    }
  >
    {numero !== null && <Lista pacienteId={pacienteId} numero={numero} onClose={onClose} />}
  </Modal>
);

const Lista = ({ pacienteId, numero, onClose }: { pacienteId: string; numero: number; onClose: () => void }) => {
  const q = useOrcamentos(pacienteId);
  if (q.isLoading) return <Skeleton className="h-24 w-full" rounded="lg" />;
  if (q.isError) return <p className="text-sm text-bokka-danger-ink">Não foi possível carregar as versões. Tente novamente.</p>;
  const versoes = (q.data ?? []).filter((o) => o.numero === numero).sort((a, b) => b.versao - a.versao);
  return (
    <ul className="divide-y divide-bokka-border rounded-lg border border-bokka-border">
      {versoes.map((v) => (
        <Versao key={v.id} versao={v} pacienteId={pacienteId} onClose={onClose} />
      ))}
    </ul>
  );
};

const Versao = ({ versao: v, pacienteId, onClose }: { versao: OrcamentoResumo; pacienteId: string; onClose: () => void }) => {
  const q = useOrcamento(v.id);
  const pdf = useBaixarPdf();
  return (
    <li className="space-y-2 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-bokka-ink">Versão {v.versao}</span>
        <Badge tone={SITUACAO[v.situacao].tom} dot>
          {SITUACAO[v.situacao].rotulo}
        </Badge>
        <span className="ml-auto text-sm font-semibold tabular-nums text-bokka-ink">{dinheiro(v.totalCentavos)}</span>
      </div>
      <p className="text-xs text-bokka-ink-3">
        {v.enviadoEm ? `Enviada em ${formatDate(v.enviadoEm)}` : 'Ainda não enviada'} · Válida até {formatDate(v.validade)}
      </p>
      {q.data && (
        <ul className="space-y-0.5 rounded-md bg-bokka-surface-3 px-3 py-2 text-xs text-bokka-ink">
          {q.data.itens.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span>{nomeProcLabel[i.nomeProcedimento]}</span>
              <span className="shrink-0 tabular-nums">{dinheiro(i.valorCentavos)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" size="sm" variant="secondary" icon={<FileDown />} loading={pdf.gerando !== null} onClick={() => void pdf.baixar(v.id)}>
          Baixar PDF
        </Button>
        <Link
          to={rotaOrcamento(pacienteId, v.id)}
          onClick={onClose}
          className="text-sm font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover"
        >
          Abrir
        </Link>
      </div>
    </li>
  );
};

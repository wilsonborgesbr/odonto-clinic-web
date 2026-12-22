import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ApiError } from '../../lib/api';
import { nomeProcLabel } from '../../lib/procedimentoLabels';
import { GRUPOS_TABELA, centavosEmReais } from '../../lib/tabelaConvenio';
import { formatDate, formatDateTime } from '../../lib/utils';
import { useHistoricoTabela, useVersaoTabela, type AlvoTabela } from '../../services/tabelaValoresService';
import type { ItemTabelaConvenio } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Skeleton } from '../ui/Skeleton';

const periodo = (desde: string | null, ate: string | null) =>
  desde && ate
    ? `De ${formatDate(desde)} a ${formatDate(ate)}`
    : ate
      ? `Até ${formatDate(ate)}`
      : desde
        ? `A partir de ${formatDate(desde)}`
        : 'Sem data de vigência';

const autoria = (por?: string | null, em?: string | null) =>
  por ? `Alterada por ${por}${em ? ` em ${formatDateTime(em)}` : ''}` : 'Autor não registrado';

/** Versão atual, versões anteriores e os valores de cada uma (só leitura). */
export const ModalHistoricoTabela = ({
  open,
  onClose,
  alvo,
  vigenciaAtual,
  quantidadeAtual,
  alteradaPor,
  alteradaEm,
}: {
  open: boolean;
  onClose: () => void;
  alvo: AlvoTabela;
  vigenciaAtual: string | null;
  quantidadeAtual: number;
  alteradaPor?: string | null;
  alteradaEm?: string | null;
}) => {
  const historicoQ = useHistoricoTabela(alvo, open);
  const [versaoId, setVersaoId] = useState<string | null>(null);
  const versaoQ = useVersaoTabela(alvo, versaoId);
  const fechar = () => {
    setVersaoId(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={fechar}
      title="Histórico de vigências"
      subtitle="Versões anteriores da tabela, guardadas quando ela é gravada com uma nova data de vigência."
      size="lg"
    >
      {versaoId ? (
        <div className="space-y-4">
          <Button size="sm" variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => setVersaoId(null)}>
            Voltar ao histórico
          </Button>
          {versaoQ.isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : versaoQ.isError || !versaoQ.data ? (
            <p className="text-sm text-bokka-danger-ink">
              {versaoQ.error instanceof ApiError ? versaoQ.error.friendlyMessage() : 'Não foi possível carregar a versão.'}
            </p>
          ) : (
            <VersaoSomenteLeitura itens={versaoQ.data.itens} titulo={periodo(versaoQ.data.vigenteDesde, versaoQ.data.vigenteAte)} autor={autoria(versaoQ.data.alteradaPor, versaoQ.data.alteradaEm)} />
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-lg border border-bokka-primary/30 bg-bokka-primary-soft p-3">
            <p className="text-sm font-semibold text-bokka-ink">
              Versão atual · {vigenciaAtual ? `A partir de ${formatDate(vigenciaAtual)}` : 'Sem data de vigência'}
            </p>
            <p className="mt-0.5 text-xs text-bokka-ink-2">
              {quantidadeAtual === 1 ? '1 procedimento' : `${quantidadeAtual} procedimentos`} · {autoria(alteradaPor, alteradaEm)}
            </p>
          </div>
          {historicoQ.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : historicoQ.isError ? (
            <div className="flex items-center justify-between gap-3 text-sm text-bokka-ink-2">
              Não foi possível carregar o histórico.
              <Button size="sm" variant="secondary" onClick={() => void historicoQ.refetch()}>
                Tentar novamente
              </Button>
            </div>
          ) : !historicoQ.data?.length ? (
            <p className="text-sm text-bokka-ink-3">
              Nenhuma versão anterior guardada. O histórico começa quando a tabela é gravada com uma data de vigência
              posterior à atual.
            </p>
          ) : (
            <ul className="divide-y divide-bokka-border rounded-lg border border-bokka-border">
              {historicoQ.data.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-bokka-ink">{periodo(v.vigenteDesde, v.vigenteAte)}</p>
                    <p className="text-xs text-bokka-ink-3">
                      {v.quantidadeItens === 1 ? '1 procedimento' : `${v.quantidadeItens} procedimentos`} ·{' '}
                      {autoria(v.alteradaPor, v.alteradaEm)}
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => setVersaoId(v.id)}>
                    Ver valores
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-bokka-ink-3">Ficam guardadas as últimas 24 versões de cada tabela.</p>
        </div>
      )}
    </Modal>
  );
};

/** Valores de uma versão guardada, por especialidade, só leitura. */
const VersaoSomenteLeitura = ({ itens, titulo, autor }: { itens: ItemTabelaConvenio[]; titulo: string; autor: string }) => {
  const porNome = new Map(itens.map((i) => [i.nomeProcedimento, i]));
  const grupos = GRUPOS_TABELA.map((g) => ({ ...g, itens: g.procedimentos.flatMap((n) => porNome.get(n) ?? []) })).filter(
    (g) => g.itens.length > 0,
  );
  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-bokka-ink">{titulo}</p>
        <p className="text-xs text-bokka-ink-3">{autor}</p>
      </div>
      {grupos.map((g) => (
        <table key={g.especialidade} className="w-full text-sm">
          <caption className="mb-1 text-left text-sm font-bold uppercase tracking-wide text-bokka-ink">{g.rotulo}</caption>
          <thead>
            <tr className="text-xs font-semibold uppercase tracking-wide text-bokka-ink-3">
              <th scope="col" className="py-1 text-left font-semibold">Procedimento</th>
              <th scope="col" className="w-32 py-1 text-right font-semibold">Valor</th>
              <th scope="col" className="w-32 py-1 pl-4 text-left font-semibold">Código TUSS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bokka-border">
            {g.itens.map((i) => (
              <tr key={i.nomeProcedimento}>
                <td className="py-1.5 text-bokka-ink">{nomeProcLabel[i.nomeProcedimento]}</td>
                <td className="py-1.5 text-right tabular-nums text-bokka-ink">{centavosEmReais(i.valorCentavos)}</td>
                <td className="py-1.5 pl-4 text-bokka-ink-2">{i.codigoTuss || 'Não informado'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
};

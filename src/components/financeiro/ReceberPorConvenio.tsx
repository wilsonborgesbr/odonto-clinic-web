import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { formatCurrency, hojeIso, MASKED_CURRENCY } from '../../lib/utils';
import { useResumoReceberConvenios } from '../../services/financeiroService';
import type { ReceberPorConvenio } from '../../types';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { SkeletonTableRows } from '../ui/Skeleton';
import { BaixaLoteConvenio } from './BaixaLoteConvenio';

const inicioDoMes = () => `${hojeIso().slice(0, 8)}01`;

const COLUNAS = ['Em aberto', 'Vencido', 'Contas em aberto', 'Recebido no período', 'Glosado no período'] as const;

// Valores em reais seguem o olho de privacidade do Financeiro; a quantidade de contas fica sempre visível
const Valores = ({ v }: { v: Omit<ReceberPorConvenio, 'convenioId' | 'convenioNome' | 'ativo'> }) => {
  const { visible } = useFinancialVisibility();
  const reais = (n: number) => (visible ? formatCurrency(n) : MASKED_CURRENCY);
  return (
    <>
      <td className="px-4 py-3 text-right tabular-nums">{reais(v.emAberto)}</td>
      <td className={`px-4 py-3 text-right tabular-nums ${visible && v.vencido > 0 ? 'text-bokka-danger-ink' : ''}`}>{reais(v.vencido)}</td>
      <td className="px-4 py-3 text-right tabular-nums">{v.contasEmAberto}</td>
      <td className="px-4 py-3 text-right tabular-nums">{reais(v.recebidoNoPeriodo)}</td>
      <td className="px-4 py-3 text-right tabular-nums">{reais(v.glosadoNoPeriodo)}</td>
    </>
  );
};

/**
 * Resumo do que os convênios devem à clínica (contrato-tabela-convenio, 7.4), com a lista de contas de cada convênio e
 * a baixa em lote do pagamento da operadora. Some quando não há convênio com valores.
 */
export const ReceberPorConvenioCard = ({ habilitado }: { habilitado: boolean }) => {
  const [de, setDe] = useState(inicioDoMes);
  const [ate, setAte] = useState(hojeIso);
  const periodoValido = !!de && !!ate && de <= ate;
  const resumoQ = useResumoReceberConvenios(de, ate, { enabled: habilitado && periodoValido, auxiliar: true });
  const [aberto, setAberto] = useState<ReceberPorConvenio | null>(null);
  const convenios = resumoQ.data?.convenios ?? [];

  if (!habilitado || (resumoQ.isSuccess && convenios.length === 0 && de === inicioDoMes() && ate === hojeIso())) return null;

  return (
    <Card padded={false}>
      <div className="flex flex-wrap items-end justify-between gap-3 px-5 pb-3 pt-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-bokka-primary-soft text-bokka-primary-text">
              <Building2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <h2 className="text-base font-semibold text-bokka-ink">A receber por convênio</h2>
          </div>
          <p className="mt-1 text-xs text-bokka-ink-3">Recebido e glosado no período; em aberto e vencido até a data atual.</p>
        </div>
        <div className="flex gap-2">
          <Input label="De" type="date" value={de} max={ate || undefined} onChange={(e) => setDe(e.target.value)} />
          <Input
            label="Até"
            type="date"
            value={ate}
            min={de || undefined}
            onChange={(e) => setAte(e.target.value)}
            error={periodoValido ? undefined : 'A data final não pode ser anterior à inicial.'}
          />
        </div>
      </div>

      {resumoQ.isLoading ? (
        <SkeletonTableRows rows={3} />
      ) : resumoQ.isError ? (
        <div className="flex items-center justify-between gap-3 px-5 pb-5 text-sm text-bokka-ink-2">
          Não foi possível carregar o resumo dos convênios.
          <Button size="sm" variant="secondary" onClick={() => void resumoQ.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : convenios.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-bokka-ink-3">Nenhum valor de convênio neste período.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="bg-bokka-surface-3 text-left text-[11px] uppercase tracking-wider text-bokka-ink-3">
                <th className="px-4 py-3 font-semibold">Convênio</th>
                {COLUNAS.map((c) => (
                  <th key={c} className="px-4 py-3 text-right font-semibold">{c}</th>
                ))}
                <th className="px-4 py-3" aria-label="Ações" />
              </tr>
            </thead>
            <tbody className="divide-y divide-bokka-border">
              {convenios.map((c) => (
                <tr key={c.convenioId} className="hover:bg-bokka-surface-3/60">
                  <td className="px-4 py-3 font-semibold text-bokka-ink">
                    {c.convenioNome}
                    {!c.ativo && <span className="ml-1.5 text-xs font-normal text-bokka-ink-3">(inativo)</span>}
                  </td>
                  <Valores v={c} />
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="secondary" onClick={() => setAberto(c)}>
                      Ver contas
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
            {resumoQ.data && convenios.length > 1 && (
              <tfoot>
                <tr className="border-t border-bokka-border font-semibold text-bokka-ink">
                  <td className="px-4 py-3">Total</td>
                  <Valores v={resumoQ.data.totais} />
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}

      <Modal
        open={!!aberto}
        onClose={() => setAberto(null)}
        title={aberto ? `Contas do convênio ${aberto.convenioNome}` : ''}
        subtitle="Selecione as contas pagas pela operadora para registrar a baixa em lote."
        size="xl"
      >
        {aberto && <BaixaLoteConvenio convenio={aberto} onConcluir={() => setAberto(null)} />}
      </Modal>
    </Card>
  );
};

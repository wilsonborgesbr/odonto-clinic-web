import { useState } from 'react';
import { ExternalLink, Receipt } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { Skeleton } from '../../components/ui/Skeleton';
import { CICLO_ROTULO, NOME_PLANO, faturaEmAberto, formaPagamento, linkDeFaturaSeguro, statusFatura } from '../../lib/assinatura';
import { formatCurrency, formatDate } from '../../lib/utils';
import { useFaturasAssinatura } from '../../services/assinaturaService';
import type { FaturaAssinaturaDTO } from '../../types';

const descricao = (f: FaturaAssinaturaDTO) =>
  f.plano ? `Plano ${NOME_PLANO[f.plano]}${f.ciclo ? ` · ${CICLO_ROTULO[f.ciclo]}` : ''}` : 'Assinatura Bokka';

const LinkFatura = ({ fatura }: { fatura: FaturaAssinaturaDTO }) => {
  if (!linkDeFaturaSeguro(fatura.invoiceUrl)) return null;
  const pagar = faturaEmAberto(fatura.status);
  return (
    <a
      href={fatura.invoiceUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-sm font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover whitespace-nowrap"
    >
      {pagar ? 'Pagar' : 'Ver fatura'}
      <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
      <span className="sr-only">
        {' '}
        de {formatDate(fatura.dueDate)} (abre em nova aba)
      </span>
    </a>
  );
};

/** Histórico de cobranças da assinatura (só proprietário/sócio), do vencimento mais recente para o mais antigo. */
export const FaturasAssinatura = () => {
  const [pagina, setPagina] = useState(0);
  const faturasQ = useFaturasAssinatura(pagina, true);
  const dados = faturasQ.data;

  return (
    <section aria-labelledby="faturas-titulo" className="bg-bokka-surface border border-bokka-border rounded-2xl overflow-hidden">
      <div className="px-5 pt-5 pb-3">
        <h2 id="faturas-titulo" className="text-lg font-semibold text-bokka-ink">
          Faturas
        </h2>
        <p className="text-sm text-bokka-ink-3 mt-0.5">Cobranças da assinatura do Bokka.</p>
      </div>

      {faturasQ.isLoading ? (
        <div className="px-5 pb-5 space-y-3">
          <Skeleton className="h-12 w-full" rounded="xl" />
          <Skeleton className="h-12 w-full" rounded="xl" />
        </div>
      ) : faturasQ.isError || !dados ? (
        <div
          role="alert"
          className="mx-5 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-bokka-danger/20 bg-bokka-danger-soft px-4 py-3 text-sm text-bokka-danger-ink"
        >
          Não foi possível carregar as faturas.
          <Button size="sm" variant="secondary" loading={faturasQ.isFetching} onClick={() => void faturasQ.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : dados.content.length === 0 ? (
        <EmptyState
          compact
          icon={<Receipt className="w-6 h-6" strokeWidth={1.75} />}
          title="Nenhuma fatura registrada"
          description="As faturas serão listadas após a contratação de um plano."
        />
      ) : (
        <>
          {/* Abaixo de md: cartões empilhados */}
          <ul className="md:hidden divide-y divide-bokka-border border-t border-bokka-border">
            {dados.content.map((f) => {
              const st = statusFatura(f.status);
              return (
                <li key={f.id} className="px-5 py-3 space-y-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-bokka-ink tabular-nums">{formatCurrency(f.valor)}</span>
                    <Badge tone={st.tom}>{st.rotulo}</Badge>
                  </div>
                  <p className="text-sm text-bokka-ink-2">{descricao(f)}</p>
                  <div className="flex items-center justify-between gap-3 text-xs text-bokka-ink-3">
                    <span>
                      Vencimento {formatDate(f.dueDate)} · {formaPagamento(f.billingType)}
                    </span>
                    <LinkFatura fatura={f} />
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="hidden md:block overflow-x-auto border-t border-bokka-border">
            <table className="w-full text-sm">
              <thead className="bg-bokka-surface-2 text-left text-xs font-semibold text-bokka-ink-3">
                <tr>
                  <th scope="col" className="px-5 py-2.5">Vencimento</th>
                  <th scope="col" className="px-5 py-2.5">Descrição</th>
                  <th scope="col" className="px-5 py-2.5 text-right">Valor</th>
                  <th scope="col" className="px-5 py-2.5">Forma de pagamento</th>
                  <th scope="col" className="px-5 py-2.5">Situação</th>
                  <th scope="col" className="px-5 py-2.5">
                    <span className="sr-only">Link</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bokka-border">
                {dados.content.map((f) => {
                  const st = statusFatura(f.status);
                  return (
                    <tr key={f.id}>
                      <td className="px-5 py-3 tabular-nums text-bokka-ink-2">{formatDate(f.dueDate)}</td>
                      <td className="px-5 py-3 text-bokka-ink">{descricao(f)}</td>
                      <td className="px-5 py-3 text-right tabular-nums font-semibold text-bokka-ink">
                        {formatCurrency(f.valor)}
                      </td>
                      <td className="px-5 py-3 text-bokka-ink-2">{formaPagamento(f.billingType)}</td>
                      <td className="px-5 py-3">
                        <Badge tone={st.tom}>{st.rotulo}</Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <LinkFatura fatura={f} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={pagina}
            totalPages={dados.totalPages}
            totalItems={dados.totalElements}
            onPageChange={setPagina}
            loading={faturasQ.isFetching}
            itemName={dados.totalElements === 1 ? 'fatura' : 'faturas'}
          />
        </>
      )}
    </section>
  );
};

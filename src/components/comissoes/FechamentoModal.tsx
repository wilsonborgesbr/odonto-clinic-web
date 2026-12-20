import { useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { NOMES_FORMATO } from '../../lib/exportacao';
import { hojeBrasilIso } from '../../lib/fusoBrasil';
import { dataBr } from '../../lib/produtividade';
import {
  NOME_BASE,
  NOME_STATUS_FECHAMENTO,
  ehConflito,
  montarRelatorioFechamento,
  textoDoErro,
} from '../../lib/relatorioComissoes';
import { inteiro, moeda, rotuloPeriodo } from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { useCancelarFechamento, useFechamentoComissao, usePagarFechamento } from '../../services/comissaoService';
import type { FechamentoComissaoDTO, StatusFechamentoComissao } from '../../types';
import { MenuExportar } from '../produtividade/MenuExportar';
import { nomeDaClinica, useExportacao } from '../produtividade/useExportacao';
import { NotaRelatorio } from '../relatorios/NotaRelatorio';
import { Badge, type BadgeTone } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { Skeleton } from '../ui/Skeleton';
import { bokkaToast } from '../ui/Toast';
import { AlertaAcao, ListaAjustes, TabelaItensComissao } from './PartesComissao';

const TOM_STATUS: Record<StatusFechamentoComissao, BadgeTone> = {
  FECHADO: 'warning',
  PAGO: 'success',
  CANCELADO: 'neutral',
};

export const SeloStatusFechamento = ({ status }: { status: StatusFechamentoComissao }) => (
  <Badge tone={TOM_STATUS[status]}>{NOME_STATUS_FECHAMENTO[status]}</Badge>
);

/** Data e hora de Brasília vindas do backend ("2026-12-31T18:00:00") como "31/12/2026 às 18:00". */
const quando = (dataHora: string): string => `${dataBr(dataHora.slice(0, 10))} às ${dataHora.slice(11, 16)}`;

const Historico = ({ f }: { f: FechamentoComissaoDTO }) => {
  const linhas = [
    `Fechado em ${quando(f.fechadoEm)}${f.fechadoPorNome ? ` por ${f.fechadoPorNome}` : ''}.`,
    ...(f.pagoEm
      ? [
          `Pago em ${f.dataPagamento ? dataBr(f.dataPagamento) : quando(f.pagoEm)}${f.pagoPorNome ? `, registrado por ${f.pagoPorNome}` : ''}.${
            f.contaPagarId ? ' A conta a pagar das comissões foi lançada no Financeiro.' : ' Nenhuma conta a pagar foi lançada.'
          }`,
        ]
      : []),
    ...(f.canceladoEm
      ? [`Cancelado em ${quando(f.canceladoEm)}${f.canceladoPorNome ? ` por ${f.canceladoPorNome}` : ''}.`]
      : []),
  ];
  return (
    <ul className="space-y-1 text-sm text-bokka-ink-2">
      {linhas.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
  );
};

type Etapa = 'ver' | 'pagar' | 'cancelar';

interface FechamentoModalProps {
  id: string | null;
  onClose: () => void;
}

/** Um fechamento: resumo, histórico, ajustes em destaque, itens congelados e as ações de pagar e cancelar. */
export const FechamentoModal = ({ id, onClose }: FechamentoModalProps) => {
  const { user } = useAuth();
  const { visible, toggleVisible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const hoje = useMemo(() => hojeBrasilIso(), []);
  const consulta = useFechamentoComissao(id);
  const pagar = usePagarFechamento();
  const cancelar = useCancelarFechamento();
  const { gerando, exportar } = useExportacao();
  const f = consulta.data;
  // Itens do percentual (quantidadeItens conta também as diárias) e fechamento só de diárias, sem caixas zeradas
  const itensPercentual = f ? f.quantidadeItens - (f.quantidadeDiarias ?? 0) : 0;
  const soDiarias = !!f && itensPercentual === 0 && f.valorComissaoBruta === 0 && (f.quantidadeDiarias ?? 0) > 0;

  const [etapa, setEtapa] = useState<Etapa>('ver');
  const [erro, setErro] = useState<string | null>(null);
  const [dataPagamento, setDataPagamento] = useState(hoje);
  const [gerarConta, setGerarConta] = useState(true);
  const ocupado = pagar.isPending || cancelar.isPending;
  const erroData =
    !dataPagamento ? 'Informe a data do pagamento.' : dataPagamento > hoje ? 'A data do pagamento não pode ser depois de hoje.' : null;

  const voltar = () => {
    setEtapa('ver');
    setErro(null);
  };

  const sair = () => {
    if (ocupado) return;
    voltar();
    setDataPagamento(hoje);
    setGerarConta(true);
    onClose();
  };

  const tratarErro = (e: unknown, padrao: string) => {
    setErro(textoDoErro(e, padrao));
    // Outro pedido mexeu no fechamento ao mesmo tempo: mostra o estado atual
    if (ehConflito(e)) {
      setEtapa('ver');
      void consulta.refetch();
    }
  };

  // Duplo clique: o segundo pedido sairia antes de o botão entrar em carregamento
  const enviando = useRef(false);

  const confirmarPagamento = async () => {
    if (!f || erroData || enviando.current) return;
    enviando.current = true;
    setErro(null);
    try {
      const pago = await pagar.mutateAsync({ id: f.id, corpo: { dataPagamento, gerarContaPagar: gerarConta } });
      bokkaToast.success(
        pago.contaPagarId ? 'Pagamento registrado e conta a pagar lançada no Financeiro.' : 'Pagamento registrado.',
      );
      voltar();
    } catch (e) {
      tratarErro(e, 'Não foi possível registrar o pagamento. Tente novamente.');
    } finally {
      enviando.current = false;
    }
  };

  const confirmarCancelamento = async () => {
    if (!f || enviando.current) return;
    enviando.current = true;
    setErro(null);
    try {
      await cancelar.mutateAsync(f.id);
      bokkaToast.success('Fechamento cancelado. Os itens voltaram a ficar a fechar.');
      voltar();
    } catch (e) {
      tratarErro(e, 'Não foi possível cancelar o fechamento. Tente novamente.');
    } finally {
      enviando.current = false;
    }
  };

  const titulo =
    etapa === 'pagar' ? 'Registrar pagamento' : etapa === 'cancelar' ? 'Cancelar fechamento' : 'Fechamento de comissões';

  const rodape = !f ? undefined : etapa === 'pagar' ? (
    <>
      <Button type="button" variant="secondary" onClick={voltar} disabled={ocupado}>
        Voltar
      </Button>
      <Button type="button" onClick={() => void confirmarPagamento()} loading={pagar.isPending} disabled={!!erroData}>
        Confirmar pagamento
      </Button>
    </>
  ) : etapa === 'cancelar' ? (
    <>
      <Button type="button" variant="secondary" onClick={voltar} disabled={ocupado}>
        Voltar
      </Button>
      <Button type="button" variant="danger" onClick={() => void confirmarCancelamento()} loading={cancelar.isPending}>
        Cancelar fechamento
      </Button>
    </>
  ) : (
    <>
      {f.status === 'FECHADO' && (
        <Button type="button" variant="ghost" onClick={() => setEtapa('cancelar')} className="mr-auto">
          Cancelar fechamento
        </Button>
      )}
      <Button type="button" variant="secondary" onClick={sair}>
        Voltar à lista
      </Button>
      {f.status === 'FECHADO' && (
        <Button type="button" onClick={() => setEtapa('pagar')}>
          Registrar pagamento
        </Button>
      )}
    </>
  );

  return (
    <Modal
      open={!!id}
      onClose={sair}
      size="xl"
      title={titulo}
      subtitle={f ? `${f.dentistaNome} · ${rotuloPeriodo({ de: f.periodoInicio, ate: f.periodoFim })}` : undefined}
      footer={rodape}
    >
      {consulta.isError ? (
        <div className="space-y-3">
          <AlertaAcao>{textoDoErro(consulta.error, 'Não foi possível carregar o fechamento.')}</AlertaAcao>
          <Button type="button" variant="secondary" size="sm" onClick={() => void consulta.refetch()} loading={consulta.isFetching}>
            Tentar novamente
          </Button>
        </div>
      ) : !f ? (
        <div className="space-y-3" aria-hidden="true">
          <Skeleton className="h-24 w-full" rounded="xl" />
          <Skeleton className="h-48 w-full" rounded="xl" />
        </div>
      ) : etapa === 'pagar' ? (
        <div className="space-y-4">
          {erro && <AlertaAcao>{erro}</AlertaAcao>}
          <p className="text-sm text-bokka-ink-2">
            Registre o pagamento das comissões de <strong className="font-semibold text-bokka-ink">{f.dentistaNome}</strong>{' '}
            no valor de <strong className="font-semibold text-bokka-ink">{moeda(f.valorFinal, mascarado)}</strong>.
          </p>
          <Input
            label="Data do pagamento"
            type="date"
            required
            max={hoje}
            value={dataPagamento}
            onChange={(e) => setDataPagamento(e.target.value)}
            error={erroData ?? undefined}
            containerClassName="sm:max-w-xs"
          />
          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-bokka-ink-2">
            <input
              type="checkbox"
              checked={gerarConta}
              onChange={(e) => setGerarConta(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-bokka-primary"
            />
            <span>
              <span className="font-medium text-bokka-ink">Lançar a conta a pagar das comissões</span>
              <span className="mt-0.5 block text-bokka-ink-3">
                {f.valorFinal > 0
                  ? `Entra no Contas a Pagar já paga, na categoria Comissões e diárias de dentistas, com fornecedor ${f.dentistaNome} e a data acima. Assim as comissões aparecem no caixa e no DRE.`
                  : 'Com o valor final zero, nenhuma conta a pagar é lançada.'}
              </span>
            </span>
          </label>
          {!gerarConta && f.valorFinal > 0 && (
            <NotaRelatorio>
              Sem a conta a pagar, as comissões não aparecem no Financeiro nem no DRE. Use esta opção só se o pagamento já foi
              lançado por outro caminho.
            </NotaRelatorio>
          )}
        </div>
      ) : etapa === 'cancelar' ? (
        <div className="space-y-4">
          {erro && <AlertaAcao>{erro}</AlertaAcao>}
          <p className="text-sm text-bokka-ink-2">
            Tem certeza que deseja cancelar o fechamento de{' '}
            <strong className="font-semibold text-bokka-ink">{f.dentistaNome}</strong> de{' '}
            {rotuloPeriodo({ de: f.periodoInicio, ate: f.periodoFim }).toLowerCase()}?
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-bokka-ink-2">
            <li>Os itens voltam a ficar a fechar e os ajustes que ele incluía voltam a ficar pendentes.</li>
            <li>O registro continua na lista, como cancelado.</li>
            <li>Só o fechamento mais recente do dentista pode ser cancelado. Fechamento pago não se cancela.</li>
          </ul>
        </div>
      ) : (
        <div className="space-y-5">
          {erro && <AlertaAcao>{erro}</AlertaAcao>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <SeloStatusFechamento status={f.status} />
              <span className="text-sm text-bokka-ink-3">Base de cálculo: {NOME_BASE[f.base].toLowerCase()}</span>
            </div>
            <MenuExportar
              contexto={`Fechamento · ${f.dentistaNome}`}
              bloqueado={mascarado}
              gerando={gerando}
              onExportar={(formato) =>
                void exportar({
                  formato,
                  financeiro: true,
                  descricao: 'do fechamento',
                  montarRelatorio: () => montarRelatorioFechamento(f, nomeDaClinica(user)),
                  nomeArquivo: (ext) =>
                    `bokka-fechamento-comissoes-${f.periodoInicio}-a-${f.periodoFim}-${f.id.slice(-6)}.${ext}`,
                })
              }
              onMostrarValores={() => {
                if (!visible) toggleVisible();
              }}
            />
          </div>

          <dl className={cn('grid grid-cols-2 gap-3', soDiarias ? 'lg:grid-cols-3' : (f.quantidadeDiarias ?? 0) > 0 ? 'lg:grid-cols-5' : 'lg:grid-cols-4')}>
            {[
              ...(soDiarias
                ? []
                : [
                    ['Valor base', moeda(f.valorBase, mascarado), false] as const,
                    [
                      `Comissão de ${inteiro(itensPercentual)} ${itensPercentual === 1 ? 'item' : 'itens'}`,
                      moeda(f.valorComissaoBruta, mascarado),
                      false,
                    ] as const,
                  ]),
              ...((f.quantidadeDiarias ?? 0) > 0
                ? [
                    [
                      `${inteiro(f.quantidadeDiarias)} ${f.quantidadeDiarias === 1 ? 'diária' : 'diárias'}`,
                      moeda(f.valorDiarias, mascarado),
                      false,
                    ] as const,
                  ]
                : []),
              [`${inteiro(f.quantidadeAjustes)} ${f.quantidadeAjustes === 1 ? 'ajuste' : 'ajustes'}`, moeda(f.valorAjustes, mascarado), f.valorAjustes < 0],
              ['Valor final', moeda(f.valorFinal, mascarado), false],
            ].map(([r, v, neg]) => (
              <div key={String(r)} className="min-w-0 rounded-xl border border-bokka-border bg-bokka-surface-2 p-3">
                <dt className="text-xs font-semibold text-bokka-ink-3">{r}</dt>
                <dd className={cn('mt-1 text-lg font-bold tabular-nums', neg ? 'text-bokka-danger-ink' : 'text-bokka-ink')}>{v}</dd>
              </div>
            ))}
          </dl>

          <Historico f={f} />

          {(f.ajustes?.length ?? 0) > 0 && (
            <ListaAjustes ajustes={f.ajustes ?? []} mascarado={mascarado} titulo="Ajustes incluídos neste fechamento" />
          )}

          <section aria-label="Itens do fechamento">
            <h3 className="mb-2 text-sm font-semibold text-bokka-ink">Itens do fechamento</h3>
            {(f.itens?.length ?? 0) === 0 ? (
              <p className="py-4 text-sm text-bokka-ink-3">Este fechamento só tem ajustes.</p>
            ) : (
              <TabelaItensComissao itens={f.itens ?? []} mascarado={mascarado} legenda="Itens do fechamento" />
            )}
          </section>
        </div>
      )}
      <div className="sr-only" role="status" aria-live="polite">
        {gerando ? `Gerando arquivo ${NOMES_FORMATO[gerando]}.` : ''}
      </div>
    </Modal>
  );
};

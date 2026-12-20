import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { hojeBrasilIso } from '../../lib/fusoBrasil';
import {
  NOME_BASE,
  apuracaoMudou,
  motivoSemFechamento,
  periodoDoFechamento,
  recebeDiaria,
  textoDoErro,
} from '../../lib/relatorioComissoes';
import { inteiro, moeda, rotuloPeriodo } from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { useApuracaoComissoes, useFecharComissao } from '../../services/comissaoService';
import type { ApuracaoDentistaComissao, FechamentoComissaoDTO, PeriodoRelatorio } from '../../types';
import { NotaRelatorio } from '../relatorios/NotaRelatorio';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Skeleton } from '../ui/Skeleton';
import { bokkaToast } from '../ui/Toast';
import { AlertaAcao, ListaAjustes, TabelaItensComissao } from './PartesComissao';

interface DetalheDentistaModalProps {
  /** Linha do dentista na apuração da tela (para o nome enquanto o detalhe carrega). */
  dentista: ApuracaoDentistaComissao | null;
  /** Período escolhido na tela; o fechamento corta em hoje. */
  periodo: PeriodoRelatorio;
  mascarado: boolean;
  onClose: () => void;
  onFechado: (f: FechamentoComissaoDTO) => void;
}

const Numero = ({ rotulo, valor, apoio, negativo }: { rotulo: string; valor: string; apoio?: string; negativo?: boolean }) => (
  <div className="min-w-0 rounded-xl border border-bokka-border bg-bokka-surface-2 p-3">
    <p className="text-xs font-semibold text-bokka-ink-3">{rotulo}</p>
    <p className={cn('mt-1 text-lg font-bold tabular-nums', negativo ? 'text-bokka-danger-ink' : 'text-bokka-ink')}>{valor}</p>
    {apoio && <p className="mt-0.5 text-xs text-bokka-ink-3">{apoio}</p>}
  </div>
);

/**
 * O que falta fechar de um dentista: itens do período, ajustes pendentes (de qualquer período) em destaque e o botão de
 * fechar, com confirmação na mesma janela.
 */
export const DetalheDentistaModal = ({ dentista, periodo, mascarado, onClose, onFechado }: DetalheDentistaModalProps) => {
  const hoje = useMemo(() => hojeBrasilIso(), []);
  const pf = periodoDoFechamento(periodo, hoje);
  const cortado = !!pf && pf.ate !== periodo.ate;
  const [etapa, setEtapa] = useState<'ver' | 'confirmar'>('ver');
  const [erro, setErro] = useState<string | null>(null);

  const consulta = useApuracaoComissoes(
    { de: pf?.de ?? '', ate: pf?.ate ?? '', dentistaId: dentista?.dentistaId },
    !!dentista && !!pf,
  );
  const fechar = useFecharComissao();
  const dados = consulta.data;
  const linha = dados?.dentistas.find((d) => d.dentistaId === dentista?.dentistaId);
  const itens = dados?.itens ?? [];
  const ajustes = dados?.ajustes ?? [];
  const aFechar = linha?.aFechar ?? 0;
  const itensPercentual = linha?.itensAFechar ?? 0;
  const diariasAFechar = linha?.diariasAFechar ?? 0;
  const quantidadeDiarias = linha?.quantidadeDiariasAFechar ?? 0;
  const comDiarias = quantidadeDiarias > 0 || (!!linha && recebeDiaria(linha.modeloRemuneracao));
  // Só diária (modelo DIARIA, sem item de percentual): a caixa de comissão zerada não ajuda
  const soDiarias = linha?.modeloRemuneracao === 'DIARIA' && itensPercentual === 0 && aFechar === 0;
  const ajustesPendentes = linha?.ajustesPendentes ?? 0;
  const total = linha?.totalAFechar ?? 0;
  const motivo = dados ? motivoSemFechamento(itensPercentual + quantidadeDiarias, ajustes.length, total) : null;
  const nome = dentista?.nome ?? '';

  const sair = () => {
    if (fechar.isPending) return;
    setEtapa('ver');
    setErro(null);
    onClose();
  };

  // Duplo clique: o segundo pedido sairia antes de o botão entrar em carregamento
  const enviando = useRef(false);
  const confirmar = async () => {
    if (!dentista || !pf || enviando.current) return;
    enviando.current = true;
    setErro(null);
    try {
      const f = await fechar.mutateAsync({ dentistaId: dentista.dentistaId, de: pf.de, ate: pf.ate });
      bokkaToast.success(`Comissões de ${f.dentistaNome} fechadas.`);
      setEtapa('ver');
      onFechado(f);
    } catch (e) {
      setErro(textoDoErro(e, 'Não foi possível fechar as comissões. Tente novamente.'));
      // Outro fechamento entrou antes (409, ou 400 de nada a fechar vindo de outra aba): o que falta fechar mudou
      if (apuracaoMudou(e)) {
        setEtapa('ver');
        void consulta.refetch();
      }
    } finally {
      enviando.current = false;
    }
  };

  const rodape =
    etapa === 'ver' ? (
      <>
        <Button type="button" variant="secondary" onClick={sair}>
          Voltar ao relatório
        </Button>
        <Button
          type="button"
          onClick={() => {
            setErro(null);
            setEtapa('confirmar');
          }}
          disabled={!dados || !!motivo || consulta.isFetching}
          title={motivo ?? undefined}
        >
          Fechar comissões
        </Button>
      </>
    ) : (
      <>
        <Button type="button" variant="secondary" onClick={() => setEtapa('ver')} disabled={fechar.isPending}>
          Voltar
        </Button>
        <Button type="button" onClick={() => void confirmar()} loading={fechar.isPending}>
          Confirmar fechamento
        </Button>
      </>
    );

  return (
    <Modal
      open={!!dentista}
      onClose={sair}
      size="xl"
      title={etapa === 'ver' ? `Comissões de ${nome}` : 'Confirmar fechamento'}
      subtitle={pf ? `Período do fechamento: ${rotuloPeriodo(pf)}` : undefined}
      footer={pf ? rodape : undefined}
    >
      {!pf ? (
        <NotaRelatorio>
          O período escolhido começa depois de hoje. Escolha um período que já tenha começado para fechar as comissões.
        </NotaRelatorio>
      ) : consulta.isError ? (
        <div className="space-y-3">
          <AlertaAcao>{textoDoErro(consulta.error, 'Não foi possível carregar as comissões do dentista.')}</AlertaAcao>
          <Button type="button" variant="secondary" size="sm" onClick={() => void consulta.refetch()} loading={consulta.isFetching}>
            Tentar novamente
          </Button>
        </div>
      ) : !dados ? (
        <div className="space-y-3" aria-hidden="true">
          <div className="grid gap-3 sm:grid-cols-3">
            <Skeleton className="h-20 w-full" rounded="xl" />
            <Skeleton className="h-20 w-full" rounded="xl" />
            <Skeleton className="h-20 w-full" rounded="xl" />
          </div>
          <Skeleton className="h-48 w-full" rounded="xl" />
        </div>
      ) : etapa === 'confirmar' ? (
        <div className="space-y-4">
          {erro && <AlertaAcao>{erro}</AlertaAcao>}
          <p className="text-sm text-bokka-ink-2">
            Confirme o fechamento das comissões de <strong className="font-semibold text-bokka-ink">{nome}</strong>.
          </p>
          <dl className="divide-y divide-bokka-border rounded-xl border border-bokka-border text-sm">
            {[
              ['Período', rotuloPeriodo(pf)],
              ['Base de cálculo', NOME_BASE[dados.base]],
              ...(soDiarias
                ? []
                : [[`Comissão de ${inteiro(itensPercentual)} ${itensPercentual === 1 ? 'item' : 'itens'}`, moeda(aFechar, mascarado)]]),
              ...(comDiarias
                ? [
                    [
                      `${inteiro(quantidadeDiarias)} ${quantidadeDiarias === 1 ? 'diária de atendimento' : 'diárias de atendimento'}`,
                      moeda(diariasAFechar, mascarado),
                    ],
                  ]
                : []),
              [
                `${inteiro(ajustes.length)} ${ajustes.length === 1 ? 'ajuste pendente' : 'ajustes pendentes'}`,
                moeda(ajustesPendentes, mascarado),
              ],
              ['Total do fechamento', moeda(total, mascarado)],
            ].map(([r, v], i, todos) => (
              <div key={r} className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                <dt className={cn('text-bokka-ink-2', i === todos.length - 1 && 'font-semibold text-bokka-ink')}>{r}</dt>
                <dd className={cn('tabular-nums text-bokka-ink', i === todos.length - 1 && 'font-bold')}>{v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-bokka-ink-3">
            {soDiarias
              ? 'O fechamento congela estas diárias e ajustes pelo valor lançado, e as comissões passam a valer como fechadas. O pagamento é registrado depois, na aba Fechamentos.'
              : 'O fechamento congela estes itens, diárias e ajustes com o percentual de hoje. Se um recebimento for estornado ou contestado depois, a diferença entra como ajuste no próximo fechamento do dentista. O pagamento é registrado depois, na aba Fechamentos.'}
          </p>
        </div>
      ) : (
        <div className={cn('space-y-4', consulta.isFetching && 'opacity-60')} aria-busy={consulta.isFetching}>
          {/* Recusa que a apuração recarregada já explica (ex.: outra aba fechou antes): fica só a nota do motivo */}
          {erro && erro !== motivo && <AlertaAcao>{erro}</AlertaAcao>}
          {cortado && (
            <NotaRelatorio>
              O fechamento vai até hoje: a data final não pode ser depois de hoje. O que tiver data depois disso fica
              para o próximo fechamento.
            </NotaRelatorio>
          )}
          <div className={cn('grid gap-3 sm:grid-cols-3', comDiarias && !soDiarias && 'sm:grid-cols-2 lg:grid-cols-4')}>
            {!soDiarias && (
              <Numero
                rotulo="Comissão a fechar"
                valor={moeda(aFechar, mascarado)}
                apoio={`${inteiro(itensPercentual)} ${itensPercentual === 1 ? 'item' : 'itens'} no período`}
              />
            )}
            {comDiarias && (
              <Numero
                rotulo="Diárias a fechar"
                valor={moeda(diariasAFechar, mascarado)}
                apoio={`${inteiro(quantidadeDiarias)} ${quantidadeDiarias === 1 ? 'diária' : 'diárias'} no período`}
              />
            )}
            <Numero
              rotulo="Ajustes pendentes"
              valor={moeda(ajustesPendentes, mascarado)}
              apoio={ajustes.length ? 'De fechamentos anteriores' : 'Nenhum ajuste'}
              negativo={ajustesPendentes < 0}
            />
            <Numero rotulo="Total do fechamento" valor={moeda(total, mascarado)} negativo={total < 0} />
          </div>

          {motivo && <NotaRelatorio>{motivo}</NotaRelatorio>}

          {comDiarias && (
            <NotaRelatorio>
              As diárias de atendimento entram pelo valor lançado. Para confirmar as sugestões da agenda ou lançar uma
              diária, use a aba{' '}
              <Link to="/relatorios/comissoes/diarias" className="font-medium text-bokka-link underline-offset-2 hover:underline">
                Diárias
              </Link>
              .
            </NotaRelatorio>
          )}

          {(linha?.semPercentual ?? 0) > 0 && (
            <NotaRelatorio>
              {linha?.semPercentual === 1
                ? '1 item do período está sem percentual de comissão e não entra no fechamento.'
                : `${inteiro(linha?.semPercentual ?? 0)} itens do período estão sem percentual de comissão e não entram no fechamento.`}{' '}
              Defina o percentual padrão do dentista em{' '}
              <Link
                to="/relatorios/comissoes/configuracao"
                className="font-medium text-bokka-link underline-offset-2 hover:underline"
              >
                Configuração
              </Link>
              .
            </NotaRelatorio>
          )}

          {ajustes.length > 0 && (
            <ListaAjustes ajustes={ajustes} mascarado={mascarado} titulo="Ajustes pendentes para revisar" />
          )}

          <section aria-label="Itens a fechar">
            <h3 className="mb-2 text-sm font-semibold text-bokka-ink">
              {comDiarias ? 'Itens e diárias a fechar' : 'Itens a fechar'}
            </h3>
            {itens.length === 0 ? (
              <p className="py-4 text-sm text-bokka-ink-3">Nenhum item a fechar neste período.</p>
            ) : (
              <TabelaItensComissao itens={itens} mascarado={mascarado} legenda={`Itens a fechar de ${nome}`} />
            )}
          </section>
        </div>
      )}
    </Modal>
  );
};

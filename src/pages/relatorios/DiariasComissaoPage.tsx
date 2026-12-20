import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { CardSugestoesDiaria } from '../../components/comissoes/CardSugestoesDiaria';
import { DiariaModal, type AlvoDiaria } from '../../components/comissoes/DiariaModal';
import { ModalExcluirDiaria } from '../../components/comissoes/ModalExcluirDiaria';
import { AbasComissoes, AlertaAcao } from '../../components/comissoes/PartesComissao';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { EsqueletoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { FiltrosRelatorio } from '../../components/relatorios/FiltrosRelatorio';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Badge, type BadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { Select } from '../../components/ui/Field';
import { Skeleton } from '../../components/ui/Skeleton';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { useFiltrosRelatorio } from '../../hooks/useFiltrosRelatorio';
import { dataBr } from '../../lib/produtividade';
import {
  DESCRICAO_COMISSOES,
  NOME_SITUACAO_DIARIA,
  NOME_TIPO_DIARIA,
  TITULO_COMISSOES,
  recebeDiaria,
  textoDoErro,
} from '../../lib/relatorioComissoes';
import { inteiro, lerErroRelatorio, moeda, rotuloPeriodo, type AtalhoPeriodo } from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import {
  useConfiguracaoComissao,
  useDiarias,
  useSugestoesDiarias,
} from '../../services/comissaoService';
import type { DiariaDentista, SituacaoDiaria } from '../../types';

const ATALHOS: AtalhoPeriodo[] = ['MES_ATUAL', 'MES_PASSADO', 'ULTIMOS_3_MESES', 'ANO_ATUAL', 'PERSONALIZADO'];

const TOM_SITUACAO: Record<SituacaoDiaria, BadgeTone> = { ABERTA: 'info', FECHADA: 'warning', PAGA: 'success' };

const plural = (n: number, um: string, varios: string) => `${inteiro(n)} ${n === 1 ? um : varios}`;

/**
 * Diárias de atendimento dos dentistas parceiros (seção 26): sugestões dos dias com atendimento realizado, confirmadas
 * em um clique, e as diárias lançadas, com lançamento manual, edição e exclusão enquanto não entram num fechamento.
 */
export const DiariasComissaoPage = () => {
  const { visible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const plano = usePlanoRelatorios();
  const liberado = plano.conhecido && !plano.foraDoPlano;
  const filtros = useFiltrosRelatorio({ atalhos: ATALHOS, comparacoes: [], granularidade: 'DIA' });
  const dentistaFiltro = filtros.ler('dentista') ?? '';
  const configQ = useConfiguracaoComissao(liberado);
  const config = configQ.data;
  const dentistasDiaria = useMemo(
    () => (config?.dentistas ?? []).filter((d) => recebeDiaria(d.modeloRemuneracao)),
    [config],
  );

  const params = useMemo(
    () => ({ de: filtros.periodo?.de ?? '', ate: filtros.periodo?.ate ?? '', dentistaId: dentistaFiltro || undefined }),
    [filtros.periodo?.de, filtros.periodo?.ate, dentistaFiltro],
  );
  const habilitado = liberado && filtros.valido;
  const diariasQ = useDiarias(params, habilitado);
  const sugestoesQ = useSugestoesDiarias(params, habilitado);
  const erroFiltro = diariasQ.isError ? lerErroRelatorio(diariasQ.error) : null;
  const podeMudarValor = !!config?.podeEditar;
  const [alvo, setAlvo] = useState<AlvoDiaria | null>(null);
  const [chaveModal, setChaveModal] = useState(0);
  const [excluindo, setExcluindo] = useState<DiariaDentista | null>(null);

  const abrir = (a: AlvoDiaria) => {
    setChaveModal((c) => c + 1);
    setAlvo(a);
  };

  const colunas: ColunaTabela<DiariaDentista>[] = [
    { id: 'data', titulo: 'Data', render: (d) => dataBr(d.data) },
    { id: 'dentista', titulo: 'Dentista', render: (d) => d.dentistaNome },
    { id: 'tipo', titulo: 'Tipo', render: (d) => NOME_TIPO_DIARIA[d.tipo] },
    {
      id: 'valor',
      titulo: 'Valor',
      numerica: true,
      render: (d) => (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          {moeda(d.valor, mascarado)}
          {!d.valorPadrao && <Badge tone="violet">Fora do padrão</Badge>}
        </span>
      ),
    },
    { id: 'origem', titulo: 'Origem', render: (d) => (d.origem === 'AGENDA' ? 'Sugestão da agenda' : 'Lançada à mão') },
    {
      id: 'situacao',
      titulo: 'Situação',
      render: (d) => <Badge tone={TOM_SITUACAO[d.situacao]}>{NOME_SITUACAO_DIARIA[d.situacao]}</Badge>,
    },
    { id: 'obs', titulo: 'Observação', render: (d) => d.observacao ?? '' },
    {
      id: 'acoes',
      titulo: 'Ações',
      numerica: true,
      render: (d) =>
        d.situacao === 'ABERTA' ? (
          <span className="inline-flex gap-1.5">
            {/* Valor fora do padrão: só o proprietário ou um sócio altera (seção 26) */}
            {(d.valorPadrao || podeMudarValor) && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => abrir({ modo: 'editar', diaria: d })}
                aria-label={`Editar a diária de ${d.dentistaNome} em ${dataBr(d.data)}`}
              >
                Editar
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setExcluindo(d)}
              aria-label={`Excluir a diária de ${d.dentistaNome} em ${dataBr(d.data)}`}
            >
              Excluir
            </Button>
          </span>
        ) : (
          <span className="text-xs text-bokka-ink-3">No fechamento</span>
        ),
    },
  ];

  const opcoesDentista = [
    { value: '', label: 'Todos os dentistas' },
    ...dentistasDiaria.map((d) => ({ value: d.dentistaId, label: d.ativo ? d.nome : `${d.nome} (inativo)` })),
  ];

  const lista = diariasQ.data;

  return (
    <div className="space-y-5">
      <CabecalhoRelatorio
        titulo={TITULO_COMISSOES}
        descricao={DESCRICAO_COMISSOES}
        acoes={
          liberado ? (
            <VisibilityToggle className="m-0 h-9 w-9 rounded-full border border-bokka-border-strong bg-bokka-surface sm:h-8 sm:w-8 sm:rounded-lg" />
          ) : undefined
        }
      />
      <AbasComissoes />

      {!plano.conhecido ? (
        <EsqueletoRelatorio />
      ) : plano.foraDoPlano ? (
        <AvisoForaDoPlano mensagem={plano.foraDoPlano} />
      ) : (
        <>
          <FiltrosRelatorio
            filtros={filtros}
            atalhos={ATALHOS}
            comparacoes={[]}
            errosServidor={erroFiltro?.tipo === 'validacao' ? erroFiltro.campos : undefined}
          />

          <NotaRelatorio>
            <strong className="font-semibold text-bokka-ink">Diária de atendimento</strong> é o valor combinado por dia em
            que o dentista parceiro atendeu na clínica, inteira ou meia. O Bokka sugere os dias com atendimento realizado
            na agenda; confirme as sugestões ou lance à mão. A diária entra no próximo fechamento de comissões e, depois de
            fechada, não muda mais. O modelo e o valor de cada dentista ficam em{' '}
            <Link to="/relatorios/comissoes/configuracao" className="font-medium text-bokka-link underline-offset-2 hover:underline">
              Configuração
            </Link>
            .
          </NotaRelatorio>

          {config && dentistasDiaria.length === 0 ? (
            <NotaRelatorio>
              Nenhum dentista recebe por diária. Escolha o modelo Diária ou Diária mais percentual em Configuração para
              lançar diárias.
            </NotaRelatorio>
          ) : (
            <div className="max-w-xs">
              <Select
                label="Dentista"
                value={dentistaFiltro}
                onChange={(e) => filtros.gravar({ dentista: e.target.value || null })}
                options={opcoesDentista}
              />
            </div>
          )}

          <CardSugestoesDiaria consulta={sugestoesQ} mascarado={mascarado} />

          {/* Diárias lançadas */}
          <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-bokka-ink">Diárias lançadas</h2>
                <p className="mt-0.5 text-xs tabular-nums text-bokka-ink-3">
                  {lista
                    ? `${rotuloPeriodo(lista.periodo)} · ${plural(lista.quantidade, 'diária', 'diárias')} · ${moeda(lista.total, mascarado)}`
                    : 'Carregando'}
                </p>
              </div>
              {dentistasDiaria.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  icon={<Plus className="h-4 w-4" strokeWidth={2} />}
                  onClick={() => abrir({ modo: 'novo', dentistaId: dentistaFiltro || undefined })}
                >
                  Lançar diária
                </Button>
              )}
            </div>
            <div className={cn('mt-4', diariasQ.isFetching && lista && 'opacity-60')}>
              {diariasQ.isError ? (
                <div className="space-y-3">
                  <AlertaAcao>{textoDoErro(diariasQ.error, 'Não foi possível carregar as diárias.')}</AlertaAcao>
                  <Button type="button" size="sm" variant="secondary" onClick={() => void diariasQ.refetch()}>
                    Tentar novamente
                  </Button>
                </div>
              ) : !lista ? (
                <Skeleton className="h-40 w-full" rounded="xl" />
              ) : lista.diarias.length === 0 ? (
                <p className="py-6 text-center text-sm text-bokka-ink-3">Nenhuma diária lançada neste período.</p>
              ) : (
                <TabelaRelatorio<DiariaDentista>
                  legenda="Diárias de atendimento lançadas no período"
                  colunas={colunas}
                  linhas={lista.diarias}
                  chave={(d) => d.id}
                />
              )}
            </div>
          </Card>

          <DiariaModal
            key={chaveModal}
            alvo={alvo}
            dentistas={dentistasDiaria}
            podeMudarValor={podeMudarValor}
            mascarado={mascarado}
            onClose={() => setAlvo(null)}
          />

          <ModalExcluirDiaria diaria={excluindo} mascarado={mascarado} onClose={() => setExcluindo(null)} />
        </>
      )}
    </div>
  );
};

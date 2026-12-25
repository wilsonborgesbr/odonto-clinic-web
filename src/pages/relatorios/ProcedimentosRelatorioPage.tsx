import { useMemo } from 'react';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { MenuExportar } from '../../components/produtividade/MenuExportar';
import { nomeDaClinica, useExportacao } from '../../components/produtividade/useExportacao';
import { BarrasRelatorio, type TomBarra } from '../../components/relatorios/BarrasRelatorio';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { EsqueletoRelatorio, EstadoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { FiltrosRelatorio } from '../../components/relatorios/FiltrosRelatorio';
import { IndicadorRelatorio } from '../../components/relatorios/IndicadorRelatorio';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { Select } from '../../components/ui/Field';
import { useAuth } from '../../context/AuthContext';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { useFiltrosRelatorio } from '../../hooks/useFiltrosRelatorio';
import { NOMES_FORMATO } from '../../lib/exportacao';
import { statusLabel } from '../../lib/procedimentoLabels';
import {
  montarRelatorioProcedimentos,
  nomeProcedimento,
  procedimentosVazio,
  textoSemData,
} from '../../lib/relatorioProcedimentos';
import {
  inteiro,
  lerErroRelatorio,
  moeda,
  nomeArquivoRelatorio,
  percentual,
  rotuloPeriodo,
  type AtalhoPeriodo,
} from '../../lib/relatorios';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import { useRelatorioProcedimentos } from '../../services/relatorioService';
import type { LinhaProcedimentoRelatorio, RelatorioProcedimentosDTO, StatusProcedimentoEnum } from '../../types';

const ATALHOS: AtalhoPeriodo[] = ['MES_ATUAL', 'MES_PASSADO', 'ULTIMOS_3_MESES', 'ANO_ATUAL', 'PERSONALIZADO'];

const TITULO = 'Procedimentos e orçamentos';
const DESCRICAO =
  'Orçamentos do período, quantos viraram tratamento e os procedimentos concluídos, por tipo de procedimento.';

const TOM_STATUS: Record<StatusProcedimentoEnum, TomBarra> = {
  ORCADO: 'neutro',
  AGENDADO: 'primario',
  EM_ANDAMENTO: 'alerta',
  CONCLUIDO: 'sucesso',
  CANCELADO: 'perigo',
};

/** Linha da tabela; a de total leva a marca. */
type LinhaTabela = LinhaProcedimentoRelatorio & { total?: boolean };

type Ordem = 'orcamentos' | 'valorOrcado' | 'taxaConversao' | 'concluidos' | 'valorConcluido';

const ORDENS: { value: Ordem; label: string }[] = [
  { value: 'orcamentos', label: 'Mais orçamentos' },
  { value: 'valorOrcado', label: 'Maior valor orçado' },
  { value: 'taxaConversao', label: 'Maior conversão' },
  { value: 'concluidos', label: 'Mais concluídos' },
  { value: 'valorConcluido', label: 'Maior valor concluído' },
];

const ehOrdem = (v: string | null): v is Ordem => ORDENS.some((o) => o.value === v);

/** Ordena sem mexer na lista original; empate mantém a ordem do backend. */
const ordenar = (linhas: LinhaProcedimentoRelatorio[], ordem: Ordem): LinhaProcedimentoRelatorio[] =>
  ordem === 'orcamentos' ? linhas : [...linhas].sort((a, b) => (b[ordem] ?? -1) - (a[ordem] ?? -1));

const SituacaoOrcamentos = ({ dados }: { dados: RelatorioProcedimentosDTO }) => {
  const total = dados.totais.orcamentos;
  return (
    <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
      <h2 className="text-base font-semibold text-bokka-ink">Situação atual dos orçamentos</h2>
      <p className="mt-0.5 text-xs text-bokka-ink-3">Orçamentos do período, pelo status de hoje</p>
      <div className="mt-4">
        <BarrasRelatorio
          legenda="Orçamentos do período por status"
          itens={dados.totais.porStatus.map((s) => ({
            id: s.status,
            rotulo: statusLabel[s.status],
            valor: inteiro(s.quantidade),
            fracao: total > 0 ? (s.quantidade / total) * 100 : 0,
            apoio: total > 0 ? `${percentual((s.quantidade / total) * 100)} dos orçamentos` : undefined,
            tom: TOM_STATUS[s.status],
          }))}
        />
      </div>
    </Card>
  );
};

export const ProcedimentosRelatorioPage = () => {
  const { user } = useAuth();
  const { visible, toggleVisible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const plano = usePlanoRelatorios();
  const filtros = useFiltrosRelatorio({ atalhos: ATALHOS, comparacoes: [] });
  const liberado = plano.conhecido && !plano.foraDoPlano;
  const brutoOrdem = filtros.ler('ordem');
  const ordem: Ordem = ehOrdem(brutoOrdem) ? brutoOrdem : 'orcamentos';

  const params = useMemo(
    () => ({ de: filtros.periodo?.de ?? '', ate: filtros.periodo?.ate ?? '' }),
    [filtros.periodo?.de, filtros.periodo?.ate],
  );
  const consulta = useRelatorioProcedimentos(params, liberado && filtros.valido);
  const dados = consulta.data;
  const erro = consulta.isError ? lerErroRelatorio(consulta.error) : null;
  const vazio = !!dados && procedimentosVazio(dados);

  const { gerando, exportar } = useExportacao();
  const motivoIndisponivel = !dados
    ? 'Aguarde o carregamento para exportar.'
    : consulta.isError
      ? 'Não foi possível carregar o relatório.'
      : vazio
        ? 'Sem dados neste período para exportar.'
        : undefined;

  const acoes = liberado ? (
    <>
      <VisibilityToggle className="m-0 h-9 w-9 rounded-full border border-bokka-border-strong bg-bokka-surface sm:h-8 sm:w-8 sm:rounded-lg" />
      <MenuExportar
        contexto={dados ? `Procedimentos · ${rotuloPeriodo(dados.periodo)}` : 'Procedimentos'}
        bloqueado={mascarado}
        gerando={gerando}
        indisponivel={motivoIndisponivel}
        onExportar={(formato) => {
          if (!dados) return;
          void exportar({
            formato,
            financeiro: true,
            descricao: 'dos procedimentos',
            // A exportação sai na mesma ordem da tabela (o "Ordenar por" ativo)
            montarRelatorio: () =>
              montarRelatorioProcedimentos({ ...dados, procedimentos: ordenar(dados.procedimentos, ordem) }, nomeDaClinica(user)),
            nomeArquivo: (ext) => nomeArquivoRelatorio('procedimentos', dados.periodo, ext),
          });
        }}
        onMostrarValores={() => {
          if (!visible) toggleVisible();
        }}
      />
    </>
  ) : undefined;

  const colunas: ColunaTabela<LinhaTabela>[] = [
    {
      id: 'procedimento',
      titulo: 'Procedimento',
      render: (l) => (l.total ? 'Total' : nomeProcedimento(l.procedimento)),
    },
    { id: 'orcamentos', titulo: 'Orçamentos', numerica: true, render: (l) => inteiro(l.orcamentos) },
    { id: 'orcado', titulo: 'Valor orçado', numerica: true, render: (l) => moeda(l.valorOrcado, mascarado) },
    { id: 'convertidos', titulo: 'Convertidos', numerica: true, render: (l) => inteiro(l.convertidos) },
    { id: 'conversao', titulo: 'Conversão', numerica: true, render: (l) => percentual(l.taxaConversao) },
    { id: 'concluidos', titulo: 'Concluídos', numerica: true, render: (l) => inteiro(l.concluidos) },
    { id: 'concluido', titulo: 'Valor concluído', numerica: true, render: (l) => moeda(l.valorConcluido, mascarado) },
  ];

  return (
    <div className="space-y-5">
      <CabecalhoRelatorio titulo={TITULO} descricao={DESCRICAO} acoes={acoes} />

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
            errosServidor={erro?.tipo === 'validacao' ? erro.campos : undefined}
          />

          <NotaRelatorio>
            <strong className="font-semibold text-bokka-ink">O relatório usa a situação de hoje.</strong> O sistema não
            guarda o histórico de mudança de status: um orçamento do período que foi concluído depois aparece como
            concluído. Orçamentos são os procedimentos lançados na ficha no período e os itens ainda não aprovados de orçamentos
            enviados. Convertido é o que foi aprovado em orçamento ou está agendado, em andamento ou concluído. Os concluídos contam pela
            data de realização, mesmo que o orçamento seja de outro período.
          </NotaRelatorio>

          <EstadoRelatorio
            consulta={consulta}
            filtrosInvalidos={!filtros.valido}
            vazio={vazio}
            tituloVazio="Nenhum orçamento nem procedimento concluído neste período"
            textoVazio="Os procedimentos lançados na ficha e os itens de orçamentos enviados aparecem aqui. Escolha outro período."
          >
            {dados && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <IndicadorRelatorio
                    rotulo="Orçamentos"
                    valor={inteiro(dados.totais.orcamentos)}
                    apoio={`${moeda(dados.totais.valorOrcado, mascarado)} orçados.`}
                  />
                  <IndicadorRelatorio
                    rotulo="Convertidos"
                    valor={inteiro(dados.totais.convertidos)}
                    apoio={`${moeda(dados.totais.valorConvertido, mascarado)} aprovados ou em tratamento.`}
                  />
                  <IndicadorRelatorio
                    rotulo="Taxa de conversão"
                    valor={percentual(dados.totais.taxaConversao)}
                    apoio={
                      dados.totais.taxaConversao == null
                        ? 'Sem orçamentos no período.'
                        : 'Orçamentos que viraram tratamento.'
                    }
                  />
                  <IndicadorRelatorio
                    rotulo="Concluídos no período"
                    valor={inteiro(dados.totais.concluidos)}
                    apoio={`${moeda(dados.totais.valorConcluido, mascarado)} em procedimentos realizados.`}
                  />
                </div>

                {!!dados.totais.aprovadosSemAgenda && (
                  <NotaRelatorio>
                    {dados.totais.aprovadosSemAgenda === 1
                      ? '1 procedimento aprovado em orçamento ainda não tem consulta marcada.'
                      : `${inteiro(dados.totais.aprovadosSemAgenda)} procedimentos aprovados em orçamento ainda não têm consulta marcada.`}{' '}
                    Eles já contam como convertidos.
                  </NotaRelatorio>
                )}

                {dados.totais.concluidosSemData > 0 && (
                  <NotaRelatorio>
                    {textoSemData(dados.totais.concluidosSemData)} Informe a data de realização na ficha do paciente
                    para que {dados.totais.concluidosSemData === 1 ? 'ele conte' : 'eles contem'} no período certo.
                  </NotaRelatorio>
                )}

                {dados.totais.orcamentos > 0 && <SituacaoOrcamentos dados={dados} />}

                <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-bokka-ink">Por tipo de procedimento</h2>
                      <p className="mt-0.5 text-xs text-bokka-ink-3">{rotuloPeriodo(dados.periodo)}</p>
                    </div>
                    <Select
                      label="Ordenar por"
                      containerClassName="sm:w-56"
                      value={ordem}
                      onChange={(e) => filtros.gravar({ ordem: e.target.value === 'orcamentos' ? null : e.target.value })}
                      options={ORDENS}
                    />
                  </div>
                  <div className="mt-4">
                    {dados.procedimentos.length === 0 ? (
                      <p className="py-6 text-center text-sm text-bokka-ink-3">Nenhum procedimento neste período.</p>
                    ) : (
                      <TabelaRelatorio<LinhaTabela>
                        legenda="Orçamentos e procedimentos concluídos por tipo de procedimento"
                        colunas={colunas}
                        linhas={ordenar(dados.procedimentos, ordem)}
                        chave={(l) => l.procedimento ?? 'nao-informado'}
                        total={{ ...dados.totais, procedimento: null, total: true }}
                      />
                    )}
                  </div>
                </Card>
              </>
            )}
          </EstadoRelatorio>
        </>
      )}

      <div className="sr-only" role="status" aria-live="polite">
        {gerando ? `Gerando arquivo ${NOMES_FORMATO[gerando]}.` : ''}
      </div>
    </div>
  );
};

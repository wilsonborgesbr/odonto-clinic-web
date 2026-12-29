import { useMemo } from 'react';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { GraficoFluxoCaixa } from '../../components/fluxo/GraficoFluxoCaixa';
import { MenuExportar } from '../../components/produtividade/MenuExportar';
import { nomeDaClinica, useExportacao } from '../../components/produtividade/useExportacao';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { EsqueletoRelatorio, EstadoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { FiltrosRelatorio } from '../../components/relatorios/FiltrosRelatorio';
import { IndicadorRelatorio } from '../../components/relatorios/IndicadorRelatorio';
import { NotaPacientesExcluidos } from '../../components/relatorios/NotaPacientesExcluidos';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import { SeloVariacao } from '../../components/relatorios/SeloVariacao';
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { useFiltrosRelatorio } from '../../hooks/useFiltrosRelatorio';
import { useReduzirMovimento } from '../../hooks/useReduzirMovimento';
import { NOMES_FORMATO } from '../../lib/exportacao';
import type { MesFluxo } from '../../lib/fluxoCaixa';
import { dreVazio, linhasDre, montarRelatorioDre, type LinhaDre } from '../../lib/relatorioDre';
import {
  lerErroRelatorio,
  moeda,
  nomeArquivoRelatorio,
  percentual,
  rotuloEixo,
  rotuloPeriodo,
  rotuloPonto,
  serieTemVariosAnos,
  textoComparacao,
  tituloDaChave,
  type AtalhoPeriodo,
} from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import { useRelatorioDre } from '../../services/relatorioService';
import type { ComparacaoRelatorio, MesDre, RelatorioDreDTO } from '../../types';

const ATALHOS: AtalhoPeriodo[] = ['MES_ATUAL', 'MES_PASSADO', 'ULTIMOS_3_MESES', 'ANO_ATUAL', 'PERSONALIZADO'];
const COMPARACOES: ComparacaoRelatorio[] = ['NENHUM', 'ANTERIOR', 'CUSTOM'];

const TITULO = 'DRE gerencial';
const DESCRICAO =
  'Demonstrativo do resultado por regime de caixa: receitas recebidas e despesas pagas no período, por categoria, com o resultado e a margem.';

// ---------------------------------------------------------------- demonstrativo

const Demonstrativo = ({ dados, mascarado }: { dados: RelatorioDreDTO; mascarado: boolean }) => {
  const linhas = linhasDre(dados);
  const comparando = !!dados.anterior;
  const valorDe = (l: LinhaDre, anterior = false): string => {
    if (l.margem) return percentual(anterior ? l.margem.anterior : l.margem.atual);
    const v = anterior ? l.anterior : l.valor;
    return v == null ? '' : moeda(v, mascarado);
  };
  const participacao = (l: LinhaDre) =>
    l.participacao === undefined ? '' : percentual(l.participacao);

  return (
    <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
      <h2 className="text-base font-semibold text-bokka-ink">Demonstrativo do resultado</h2>
      <p className="mt-0.5 text-xs text-bokka-ink-3">
        {rotuloPeriodo(dados.periodo)}
        {comparando && dados.periodoAnterior ? ` · ${textoComparacao(dados.periodoAnterior)}` : ''}
      </p>

      <table className="mt-4 w-full border-collapse text-sm">
        <caption className="sr-only">Demonstrativo do resultado de {rotuloPeriodo(dados.periodo)}</caption>
        <thead>
          <tr className="border-b border-bokka-border text-left text-xs font-semibold text-bokka-ink-3">
            <th scope="col" className="py-2.5 pr-3">Conta</th>
            <th scope="col" className="py-2.5 pl-3 text-right">Valor</th>
            <th scope="col" className="hidden py-2.5 pl-3 text-right sm:table-cell">% da receita líquida</th>
            {comparando && (
              <>
                <th scope="col" className="hidden py-2.5 pl-3 text-right lg:table-cell">Período comparado</th>
                <th scope="col" className="hidden py-2.5 pl-3 text-right md:table-cell">Variação</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => {
            if (l.estilo === 'secao') {
              return (
                <tr key={l.id} className="border-b border-bokka-border bg-bokka-surface-2">
                  <th
                    scope="rowgroup"
                    colSpan={comparando ? 5 : 3}
                    className="py-2 pl-2 text-left text-xs font-semibold uppercase tracking-wide text-bokka-ink-2"
                  >
                    {l.rotulo}
                  </th>
                </tr>
              );
            }
            const categoria = l.id.startsWith('despesa-');
            const zerada = categoria && l.valor === 0;
            const forte = l.estilo === 'subtotal' || l.estilo === 'destaque';
            const negativo = !mascarado && l.valor != null && l.valor < 0;
            return (
              <tr
                key={l.id}
                className={cn(
                  'border-b border-bokka-border last:border-b-0',
                  l.estilo === 'destaque' && 'bg-bokka-primary-soft',
                )}
              >
                <th
                  scope="row"
                  className={cn(
                    'py-2.5 pr-3 text-left align-top',
                    categoria && 'pl-4',
                    l.estilo === 'destaque' && 'pl-2',
                    forte ? 'font-semibold text-bokka-ink' : 'font-normal text-bokka-ink-2',
                    zerada && 'text-bokka-ink-3',
                  )}
                >
                  {l.rotulo}
                  {/* No celular, a participação e a variação ficam sob o nome da conta */}
                  {(participacao(l) || (comparando && l.variacao != null)) && (
                    <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-normal text-bokka-ink-3 md:hidden">
                      {participacao(l) && <span className="sm:hidden">{participacao(l)} da receita</span>}
                      {comparando && !mascarado && <SeloVariacao valor={l.variacao} sentido={l.sentido} pontos={l.pontos} />}
                    </span>
                  )}
                </th>
                <td
                  className={cn(
                    'whitespace-nowrap py-2.5 pl-3 text-right align-top tabular-nums',
                    l.estilo === 'destaque' && 'pr-2',
                    forte ? 'font-semibold text-bokka-ink' : 'text-bokka-ink-2',
                    zerada && 'text-bokka-ink-3',
                    negativo && 'text-bokka-danger-ink',
                  )}
                >
                  {valorDe(l)}
                </td>
                <td className="hidden whitespace-nowrap py-2.5 pl-3 text-right align-top tabular-nums text-bokka-ink-3 sm:table-cell">
                  {participacao(l)}
                </td>
                {comparando && (
                  <>
                    <td className="hidden whitespace-nowrap py-2.5 pl-3 text-right align-top tabular-nums text-bokka-ink-3 lg:table-cell">
                      {valorDe(l, true)}
                    </td>
                    <td className="hidden whitespace-nowrap py-2.5 pl-3 text-right align-top md:table-cell">
                      {!mascarado && <SeloVariacao valor={l.variacao} sentido={l.sentido} pontos={l.pontos} />}
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
};

// ---------------------------------------------------------------- evolução mensal

const EvolucaoMensal = ({ meses, mascarado }: { meses: MesDre[]; mascarado: boolean }) => {
  const reduzirMovimento = useReduzirMovimento();
  const variosAnos = serieTemVariosAnos(meses);
  const pontos: MesFluxo[] = meses.map((m) => ({
    chave: m.chave,
    mes: rotuloEixo(m, 'MES', variosAnos),
    receita: m.receitaLiquida,
    despesa: m.totalDespesas,
    lucro: m.resultado,
  }));
  const colunas: ColunaTabela<MesDre>[] = [
    { id: 'mes', titulo: 'Mês', render: (m) => rotuloPonto(m, 'MES') },
    { id: 'bruta', titulo: 'Receita bruta', numerica: true, render: (m) => moeda(m.receitaBruta, mascarado) },
    { id: 'taxas', titulo: 'Taxas', numerica: true, render: (m) => moeda(m.taxasRecebimento, mascarado) },
    { id: 'liquida', titulo: 'Receita líquida', numerica: true, render: (m) => moeda(m.receitaLiquida, mascarado) },
    { id: 'despesas', titulo: 'Despesas', numerica: true, render: (m) => moeda(m.totalDespesas, mascarado) },
    {
      id: 'resultado',
      titulo: 'Resultado',
      numerica: true,
      render: (m) => (
        <span className={cn(!mascarado && m.resultado < 0 && 'text-bokka-danger-ink')}>
          {moeda(m.resultado, mascarado)}
        </span>
      ),
    },
    { id: 'margem', titulo: 'Margem', numerica: true, render: (m) => percentual(m.margem) },
  ];
  const resumo = mascarado
    ? 'Gráfico da receita líquida, das despesas e do resultado por mês. Valores financeiros ocultos.'
    : `Gráfico da receita líquida, das despesas e do resultado por mês, de ${rotuloPonto(meses[0], 'MES')} a ${rotuloPonto(meses[meses.length - 1], 'MES')}.`;

  return (
    <Card className="@container min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
      <h2 className="text-base font-semibold text-bokka-ink">Evolução mensal</h2>
      <p className="mt-0.5 text-xs text-bokka-ink-3">Receita líquida, despesas e resultado de cada mês do período</p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-bokka-ink-2" aria-hidden="true">
        <li className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-(--positive)" />Receita líquida</li>
        <li className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-(--negative)" />Despesas</li>
        <li className="inline-flex items-center gap-2"><span className="h-0.5 w-4 rounded-full bg-(--profit)" />Resultado</li>
      </ul>
      <div className="relative mt-3 h-56 min-w-0 sm:h-64 lg:h-72">
        <GraficoFluxoCaixa
          curva="linear"
          fluxo={pontos}
          mascarado={mascarado}
          reduzirMovimento={reduzirMovimento}
          resumo={resumo}
          rotulos={{ receita: 'Receita líquida', despesa: 'Despesas', lucro: 'Resultado' }}
          tituloPonto={tituloDaChave}
        />
      </div>
      <div className="mt-5 border-t border-bokka-border pt-4">
        <TabelaRelatorio legenda="Resultado de cada mês" colunas={colunas} linhas={meses} chave={(m) => m.chave} />
      </div>
    </Card>
  );
};

// ---------------------------------------------------------------- página

export const DrePage = () => {
  const { user } = useAuth();
  const { visible, toggleVisible, pronto } = useFinancialVisibility();
  // Financeiro fica oculto até o /me confirmar a preferência do usuário
  const mascarado = !visible || !pronto;
  const plano = usePlanoRelatorios();
  const filtros = useFiltrosRelatorio({ atalhos: ATALHOS, comparacoes: COMPARACOES });
  const liberado = plano.conhecido && !plano.foraDoPlano;

  const params = useMemo(
    () => ({
      de: filtros.periodo?.de ?? '',
      ate: filtros.periodo?.ate ?? '',
      comparar: filtros.comparar,
      compDe: filtros.periodoComparacao?.de,
      compAte: filtros.periodoComparacao?.ate,
    }),
    [filtros.periodo?.de, filtros.periodo?.ate, filtros.comparar, filtros.periodoComparacao?.de, filtros.periodoComparacao?.ate],
  );
  const consulta = useRelatorioDre(params, liberado && filtros.valido);
  const dados = consulta.data;
  const erro = consulta.isError ? lerErroRelatorio(consulta.error) : null;
  const vazio = !!dados && dreVazio(dados);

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
        contexto={dados ? `DRE gerencial · ${rotuloPeriodo(dados.periodo)}` : 'DRE gerencial'}
        bloqueado={mascarado}
        gerando={gerando}
        indisponivel={motivoIndisponivel}
        onExportar={(formato) => {
          if (!dados) return;
          void exportar({
            formato,
            financeiro: true,
            descricao: 'do DRE',
            montarRelatorio: () => montarRelatorioDre(dados, nomeDaClinica(user)),
            nomeArquivo: (ext) => nomeArquivoRelatorio('dre', dados.periodo, ext),
          });
        }}
        onMostrarValores={() => {
          if (!visible) toggleVisible();
        }}
      />
    </>
  ) : undefined;

  const comparando = !!dados?.anterior;
  const anterior = (v: number | null | undefined) =>
    comparando && v != null ? `Período comparado: ${moeda(v, mascarado)}` : undefined;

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
            comparacoes={COMPARACOES}
            errosServidor={erro?.tipo === 'validacao' ? erro.campos : undefined}
          />

          <NotaRelatorio>
            <strong className="font-semibold text-bokka-ink">DRE gerencial por regime de caixa.</strong> Conta o que
            entrou e o que saiu no período, pela data do recebimento e do pagamento, e não pela data de vencimento. As
            taxas são as cobradas pelo Asaas nos recebimentos.
          </NotaRelatorio>
          {dados?.podeIncluirPacientesExcluidos && <NotaPacientesExcluidos />}

          <EstadoRelatorio
            consulta={consulta}
            filtrosInvalidos={!filtros.valido}
            vazio={vazio}
            tituloVazio="Sem receitas nem despesas pagas neste período"
            textoVazio="Recebimentos e contas pagas aparecem aqui. Escolha outro período."
          >
            {dados && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <IndicadorRelatorio
                    rotulo="Receita líquida"
                    valor={moeda(dados.atual.receitaLiquida, mascarado)}
                    variacao={comparando && !mascarado && (
                      <SeloVariacao valor={dados.variacao?.receitaLiquida} sentido="maior" avisarSemBase />
                    )}
                    apoio={anterior(dados.anterior?.receitaLiquida)}
                  />
                  <IndicadorRelatorio
                    rotulo="Despesas"
                    valor={moeda(dados.atual.totalDespesas, mascarado)}
                    variacao={comparando && !mascarado && (
                      <SeloVariacao valor={dados.variacao?.totalDespesas} sentido="menor" avisarSemBase />
                    )}
                    apoio={anterior(dados.anterior?.totalDespesas)}
                  />
                  <IndicadorRelatorio
                    rotulo="Resultado"
                    valor={moeda(dados.atual.resultado, mascarado)}
                    negativo={!mascarado && dados.atual.resultado < 0}
                    variacao={comparando && !mascarado && (
                      <SeloVariacao valor={dados.variacao?.resultado} sentido="maior" avisarSemBase />
                    )}
                    apoio={anterior(dados.anterior?.resultado)}
                  />
                  <IndicadorRelatorio
                    rotulo="Margem"
                    valor={percentual(dados.atual.margem)}
                    variacao={comparando && !mascarado && (
                      <SeloVariacao valor={dados.variacao?.margem} sentido="maior" pontos avisarSemBase />
                    )}
                    apoio={
                      dados.atual.margem == null
                        ? 'Sem receita líquida no período.'
                        : comparando && dados.anterior
                          ? `Período comparado: ${percentual(dados.anterior.margem)}`
                          : 'Resultado sobre a receita líquida.'
                    }
                  />
                </div>

                <Demonstrativo dados={dados} mascarado={mascarado} />
                {dados.meses.length > 1 && <EvolucaoMensal meses={dados.meses} mascarado={mascarado} />}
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

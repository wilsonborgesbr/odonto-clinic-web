import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { GraficoFluxoCaixa } from '../../components/fluxo/GraficoFluxoCaixa';
import { MenuExportar } from '../../components/produtividade/MenuExportar';
import { nomeDaClinica, useExportacao } from '../../components/produtividade/useExportacao';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { EsqueletoRelatorio, EstadoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { FiltrosRelatorio, GrupoOpcoes } from '../../components/relatorios/FiltrosRelatorio';
import { IndicadorRelatorio } from '../../components/relatorios/IndicadorRelatorio';
import { NotaPacientesExcluidos } from '../../components/relatorios/NotaPacientesExcluidos';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import { SeloVariacao } from '../../components/relatorios/SeloVariacao';
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { Select } from '../../components/ui/Field';
import { Pagination } from '../../components/ui/Pagination';
import { useAuth } from '../../context/AuthContext';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { deCentavos, paraCentavos } from '../../lib/dinheiro';
import { useFiltrosRelatorio } from '../../hooks/useFiltrosRelatorio';
import { useReduzirMovimento } from '../../hooks/useReduzirMovimento';
import { NOMES_FORMATO } from '../../lib/exportacao';
import type { MesFluxo } from '../../lib/fluxoCaixa';
import {
  ehForma,
  ehOrigem,
  faturamentoResumido,
  faturamentoVazio,
  FORMAS_PAGAMENTO,
  montarRelatorioFaturamento,
  NOME_FORMA,
  NOME_ORIGEM,
  nomeForma,
} from '../../lib/relatorioFaturamento';
import {
  diasNoPeriodo,
  inteiro,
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
  type SentidoVariacao,
} from '../../lib/relatorios';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import { useRelatorioFaturamento } from '../../services/relatorioService';
import type {
  ComparacaoRelatorio,
  GranularidadeRelatorio,
  PontoFaturamento,
  RelatorioFaturamentoDTO,
} from '../../types';

const ATALHOS: AtalhoPeriodo[] = ['MES_ATUAL', 'MES_PASSADO', 'ULTIMOS_3_MESES', 'ANO_ATUAL', 'PERSONALIZADO'];
const COMPARACOES_COMPLETO: ComparacaoRelatorio[] = ['NENHUM', 'ANTERIOR', 'CUSTOM'];
/** No plano sem relatórios avançados, a comparação com outro período responde 403: só o período anterior. */
const COMPARACOES_RESUMO: ComparacaoRelatorio[] = ['NENHUM', 'ANTERIOR'];

const TITULO = 'Faturamento';
const DESCRICAO =
  'Valor recebido no período, pela data de cada recebimento, com os pacientes que pagaram e o valor médio por paciente.';

const DIAS_PARA_ABRIR_POR_DIA = 62;
const DIAS_POR_PAGINA = 31;
const CHAVE_TOTAL = 'total';
const TODAS = 'TODAS';

const ehGranularidade = (v: string | null): v is GranularidadeRelatorio => v === 'MES' || v === 'DIA';

// ---------------------------------------------------------------- evolução

const Evolucao = ({ dados, mascarado }: { dados: RelatorioFaturamentoDTO; mascarado: boolean }) => {
  const reduzirMovimento = useReduzirMovimento();
  const [pagina, setPagina] = useState(0);
  const resumido = faturamentoResumido(dados);
  const diario = dados.granularidade === 'DIA';
  const variosAnos = serieTemVariosAnos(dados.serie);

  // Completo: bruta (verde), taxas (vermelho) e líquida (linha). Resumido: líquida (verde) e acumulado (linha).
  // Acumulado em centavos inteiros: somar reais em ponto flutuante acumula erro
  let acumuladoCentavos = 0;
  const pontos: MesFluxo[] = dados.serie.map((p) => {
    acumuladoCentavos += paraCentavos(p.receitaLiquida);
    const acumulado = deCentavos(acumuladoCentavos);
    return {
      chave: p.chave,
      mes: rotuloEixo(p, dados.granularidade, variosAnos),
      receita: resumido ? p.receitaLiquida : (p.receitaBruta ?? 0),
      despesa: resumido ? 0 : (p.taxas ?? 0),
      lucro: resumido ? acumulado : p.receitaLiquida,
    };
  });

  const colunas: ColunaTabela<PontoFaturamento>[] = [
    {
      id: 'ponto',
      titulo: diario ? 'Dia' : 'Mês',
      render: (p) => (p.chave === CHAVE_TOTAL ? 'Total' : rotuloPonto(p, dados.granularidade)),
    },
    { id: 'recebimentos', titulo: 'Recebimentos', numerica: true, render: (p) => inteiro(p.recebimentos) },
    ...(resumido
      ? []
      : ([
          { id: 'bruta', titulo: 'Receita bruta', numerica: true, render: (p) => moeda(p.receitaBruta ?? 0, mascarado) },
          { id: 'taxas', titulo: 'Taxas', numerica: true, render: (p) => moeda(p.taxas ?? 0, mascarado) },
        ] as ColunaTabela<PontoFaturamento>[])),
    { id: 'liquida', titulo: 'Receita líquida', numerica: true, render: (p) => moeda(p.receitaLiquida, mascarado) },
  ];

  const totalPaginas = diario ? Math.ceil(dados.serie.length / DIAS_POR_PAGINA) : 1;
  const paginaAtual = Math.min(pagina, Math.max(0, totalPaginas - 1));
  const linhas = diario
    ? dados.serie.slice(paginaAtual * DIAS_POR_PAGINA, (paginaAtual + 1) * DIAS_POR_PAGINA)
    : dados.serie;
  const total: PontoFaturamento = {
    chave: CHAVE_TOTAL,
    inicio: dados.periodo.de,
    fim: dados.periodo.ate,
    receitaBruta: dados.totais.receitaBruta,
    taxas: dados.totais.taxas,
    receitaLiquida: dados.totais.receitaLiquida,
    recebimentos: dados.totais.recebimentos,
  };

  const resumo = mascarado
    ? 'Gráfico do faturamento no período. Valores financeiros ocultos.'
    : `Gráfico do faturamento ${diario ? 'por dia' : 'por mês'} em ${rotuloPeriodo(dados.periodo)}. Receita líquida de ${moeda(dados.totais.receitaLiquida, false)}.`;

  return (
    <Card className="@container min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
      <h2 className="text-base font-semibold text-bokka-ink">Recebido {diario ? 'por dia' : 'por mês'}</h2>
      <p className="mt-0.5 text-xs text-bokka-ink-3">{rotuloPeriodo(dados.periodo)}</p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-bokka-ink-2" aria-hidden="true">
        {resumido ? (
          <>
            <li className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-(--positive)" />Receita líquida</li>
            <li className="inline-flex items-center gap-2"><span className="h-0.5 w-4 rounded-full bg-(--profit)" />Acumulado no período</li>
          </>
        ) : (
          <>
            <li className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-(--positive)" />Receita bruta</li>
            <li className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-(--negative)" />Taxas</li>
            <li className="inline-flex items-center gap-2"><span className="h-0.5 w-4 rounded-full bg-(--profit)" />Receita líquida</li>
          </>
        )}
      </ul>
      <div className="relative mt-3 h-56 min-w-0 sm:h-64 lg:h-72">
        <GraficoFluxoCaixa
          curva="linear"
          fluxo={pontos}
          mascarado={mascarado}
          reduzirMovimento={reduzirMovimento}
          resumo={resumo}
          rotulos={
            resumido
              ? { receita: 'Receita líquida', despesa: 'Taxas', lucro: 'Acumulado no período' }
              : { receita: 'Receita bruta', despesa: 'Taxas', lucro: 'Receita líquida' }
          }
          tituloPonto={tituloDaChave}
          semDespesa={resumido}
        />
      </div>
      <div className="mt-5 border-t border-bokka-border pt-4">
        <TabelaRelatorio
          legenda={`Faturamento ${diario ? 'por dia' : 'por mês'} de ${rotuloPeriodo(dados.periodo)}`}
          colunas={colunas}
          linhas={linhas}
          chave={(p) => p.chave}
          total={paginaAtual === totalPaginas - 1 || !diario ? total : undefined}
        />
        {diario && totalPaginas > 1 && (
          <Pagination
            page={paginaAtual}
            totalPages={totalPaginas}
            totalItems={dados.serie.length}
            onPageChange={setPagina}
            itemName="dias"
            className="mt-3 px-0"
          />
        )}
      </div>
    </Card>
  );
};

// ---------------------------------------------------------------- quebras (forma e origem)

interface ItemQuebra {
  id: string;
  nome: string;
  receitaLiquida: number;
  taxas: number;
  recebimentos: number;
  participacao: number | null;
}

const Quebra = ({ titulo, itens, mascarado }: { titulo: string; itens: ItemQuebra[]; mascarado: boolean }) => (
  <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
    <h2 className="text-base font-semibold text-bokka-ink">{titulo}</h2>
    {itens.length === 0 ? (
      <p className="mt-3 text-sm text-bokka-ink-3">Nenhum recebimento no período.</p>
    ) : (
      <ul className="mt-4 space-y-4">
        {itens.map((i) => (
          <li key={i.id} className="min-w-0">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium text-bokka-ink">{i.nome}</span>
              <span className="shrink-0 font-semibold tabular-nums text-bokka-ink">{moeda(i.receitaLiquida, mascarado)}</span>
            </div>
            <div
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-bokka-surface-2"
              role="img"
              aria-label={`${i.nome}: ${percentual(i.participacao)} da receita líquida`}
            >
              <div className="h-full rounded-full bg-bokka-primary" style={{ width: `${Math.max(0, Math.min(100, i.participacao ?? 0))}%` }} />
            </div>
            <p className="mt-1 text-xs text-bokka-ink-3">
              {percentual(i.participacao)} da receita líquida · {inteiro(i.recebimentos)}{' '}
              {i.recebimentos === 1 ? 'recebimento' : 'recebimentos'} · taxas de {moeda(i.taxas, mascarado)}
            </p>
          </li>
        ))}
      </ul>
    )}
  </Card>
);

// ---------------------------------------------------------------- página

export const FaturamentoPage = () => {
  const { user } = useAuth();
  const { visible, toggleVisible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const plano = usePlanoRelatorios();
  // No plano sem relatórios avançados o faturamento abre resumido: nada de filtro que o backend recusaria
  const resumo = !!plano.foraDoPlano;

  const [busca] = useSearchParams();
  const brutoAgrupar = resumo ? null : busca.get('agrupar');
  const comparacoes = resumo ? COMPARACOES_RESUMO : COMPARACOES_COMPLETO;
  const filtros = useFiltrosRelatorio({
    atalhos: ATALHOS,
    comparacoes,
    // Sem escolha na URL, abre por dia nos períodos curtos; o teto de 731 dias vale também para a comparação
    granularidade: resumo
      ? 'MES'
      : ehGranularidade(brutoAgrupar)
        ? brutoAgrupar
        : (p) => (diasNoPeriodo(p) <= DIAS_PARA_ABRIR_POR_DIA ? 'DIA' : 'MES'),
  });
  const granularidade: GranularidadeRelatorio = filtros.granularidade;
  const brutoForma = resumo ? null : filtros.ler('forma');
  const brutoOrigem = resumo ? null : filtros.ler('origem');
  const formaPagamento = ehForma(brutoForma) ? brutoForma : undefined;
  const origem = ehOrigem(brutoOrigem) ? brutoOrigem : undefined;

  const params = useMemo(
    () => ({
      de: filtros.periodo?.de ?? '',
      ate: filtros.periodo?.ate ?? '',
      comparar: filtros.comparar,
      compDe: filtros.periodoComparacao?.de,
      compAte: filtros.periodoComparacao?.ate,
      ...(resumo ? {} : { granularidade }),
      ...(formaPagamento ? { formaPagamento } : {}),
      ...(origem ? { origem } : {}),
    }),
    [
      filtros.periodo?.de,
      filtros.periodo?.ate,
      filtros.comparar,
      filtros.periodoComparacao?.de,
      filtros.periodoComparacao?.ate,
      resumo,
      granularidade,
      formaPagamento,
      origem,
    ],
  );
  const consulta = useRelatorioFaturamento(params, plano.conhecido && filtros.valido);
  const dados = consulta.data;
  const erro = consulta.isError ? lerErroRelatorio(consulta.error) : null;
  const vazio = !!dados && faturamentoVazio(dados);
  const resumido = dados ? faturamentoResumido(dados) : resumo;

  const { gerando, exportar } = useExportacao();
  const motivoIndisponivel = !dados
    ? 'Aguarde o carregamento para exportar.'
    : consulta.isError
      ? 'Não foi possível carregar o relatório.'
      : vazio
        ? 'Sem dados neste período para exportar.'
        : undefined;

  const acoes = plano.conhecido ? (
    <>
      <VisibilityToggle className="m-0 h-9 w-9 rounded-full border border-bokka-border-strong bg-bokka-surface sm:h-8 sm:w-8 sm:rounded-lg" />
      <MenuExportar
        contexto={dados ? `Faturamento · ${rotuloPeriodo(dados.periodo)}` : 'Faturamento'}
        bloqueado={mascarado}
        gerando={gerando}
        indisponivel={motivoIndisponivel}
        onExportar={(formato) => {
          if (!dados) return;
          void exportar({
            formato,
            financeiro: true,
            descricao: 'do faturamento',
            montarRelatorio: () => montarRelatorioFaturamento(dados, nomeDaClinica(user)),
            nomeArquivo: (ext) => nomeArquivoRelatorio('faturamento', dados.periodo, ext),
          });
        }}
        onMostrarValores={() => {
          if (!visible) toggleVisible();
        }}
      />
    </>
  ) : undefined;

  const comparando = !!dados?.anterior;
  const t = dados?.totais;
  const v = dados?.variacao;
  const selo = (valor: number | null | undefined, sentido: SentidoVariacao) =>
    comparando && !mascarado ? <SeloVariacao valor={valor} sentido={sentido} avisarSemBase /> : undefined;
  const apoioAnterior = (valor: number | null | undefined, dinheiro = true) =>
    comparando && valor != null
      ? `Período comparado: ${dinheiro ? moeda(valor, mascarado) : inteiro(valor)}`
      : undefined;

  const estornos = dados?.estornos;
  const temEstornos = !!estornos && (estornos.totais > 0 || estornos.parciais > 0);

  return (
    <div className="space-y-5">
      <CabecalhoRelatorio titulo={TITULO} descricao={DESCRICAO} acoes={acoes} />

      {!plano.conhecido ? (
        <EsqueletoRelatorio />
      ) : (
        <>
          <FiltrosRelatorio
            filtros={filtros}
            atalhos={ATALHOS}
            comparacoes={comparacoes}
            errosServidor={erro?.tipo === 'validacao' ? erro.campos : undefined}
          >
            {!resumo && (
              <>
                <GrupoOpcoes
                  legenda="Agrupar por"
                  opcoes={[
                    { valor: 'MES', rotulo: 'Mês' },
                    { valor: 'DIA', rotulo: 'Dia' },
                  ]}
                  valor={granularidade}
                  onValor={(g) => filtros.gravar({ agrupar: g })}
                />
                <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
                  <Select
                    label="Forma de pagamento"
                    containerClassName="sm:w-52"
                    value={formaPagamento ?? TODAS}
                    onChange={(e) => filtros.gravar({ forma: e.target.value === TODAS ? null : e.target.value })}
                    options={[
                      { value: TODAS, label: 'Todas' },
                      ...FORMAS_PAGAMENTO.map((f) => ({ value: f, label: NOME_FORMA[f] })),
                    ]}
                    error={erro?.tipo === 'validacao' ? erro.campos.formaPagamento : undefined}
                  />
                  <Select
                    label="Origem"
                    containerClassName="sm:w-52"
                    value={origem ?? TODAS}
                    onChange={(e) => filtros.gravar({ origem: e.target.value === TODAS ? null : e.target.value })}
                    options={[
                      { value: TODAS, label: 'Todas' },
                      { value: 'ASAAS', label: NOME_ORIGEM.ASAAS },
                      { value: 'MANUAL', label: NOME_ORIGEM.MANUAL },
                    ]}
                    error={erro?.tipo === 'validacao' ? erro.campos.origem : undefined}
                  />
                </div>
              </>
            )}
          </FiltrosRelatorio>

          {resumo && (
            <AvisoForaDoPlano
              compacto
              mensagem="No seu plano, o faturamento mostra o resumo do período. A receita bruta, as taxas, a visão por dia, a divisão por forma de pagamento e por origem, os estornos e a comparação com outro período fazem parte do plano Pro."
            />
          )}

          <NotaRelatorio>
            Cada recebimento conta no dia em que foi recebido, mesmo com a conta ainda em aberto, e já sem o que foi
            devolvido em estorno parcial. A <strong className="font-semibold text-bokka-ink">receita líquida</strong> é
            a mesma do Financeiro e do Painel.
          </NotaRelatorio>
          {dados?.podeIncluirPacientesExcluidos && <NotaPacientesExcluidos />}

          <EstadoRelatorio
            consulta={consulta}
            filtrosInvalidos={!filtros.valido}
            vazio={vazio}
            indicadores={resumido ? 4 : 6}
            tituloVazio="Nenhum recebimento neste período"
            textoVazio="Os recebimentos registrados no Financeiro aparecem aqui. Escolha outro período ou outro filtro."
          >
            {dados && t && (
              <>
                {comparando && dados.periodoAnterior && (
                  <p className="text-xs text-bokka-ink-3">
                    {rotuloPeriodo(dados.periodo)} · {textoComparacao(dados.periodoAnterior)}
                  </p>
                )}
                <div className={resumido ? 'grid grid-cols-2 gap-3 lg:grid-cols-4' : 'grid grid-cols-2 gap-3 lg:grid-cols-3'}>
                  <IndicadorRelatorio
                    rotulo="Receita líquida"
                    valor={moeda(t.receitaLiquida, mascarado)}
                    variacao={selo(v?.receitaLiquida, 'maior')}
                    apoio={apoioAnterior(dados.anterior?.receitaLiquida) ?? 'Recebido, já sem as taxas.'}
                  />
                  {!resumido && (
                    <>
                      <IndicadorRelatorio
                        rotulo="Receita bruta"
                        valor={moeda(t.receitaBruta ?? 0, mascarado)}
                        variacao={selo(v?.receitaBruta, 'maior')}
                        apoio={apoioAnterior(dados.anterior?.receitaBruta) ?? 'Valor recebido antes das taxas.'}
                      />
                      <IndicadorRelatorio
                        rotulo="Taxas"
                        valor={moeda(t.taxas ?? 0, mascarado)}
                        variacao={selo(v?.taxas, 'menor')}
                        apoio={apoioAnterior(dados.anterior?.taxas) ?? 'Cobradas pelo Asaas.'}
                      />
                    </>
                  )}
                  <IndicadorRelatorio
                    rotulo="Recebimentos"
                    valor={inteiro(t.recebimentos)}
                    variacao={selo(v?.recebimentos, 'maior')}
                    apoio={apoioAnterior(dados.anterior?.recebimentos, false)}
                  />
                  <IndicadorRelatorio
                    rotulo="Pacientes pagantes"
                    valor={inteiro(t.pacientesPagantes)}
                    variacao={selo(v?.pacientesPagantes, 'maior')}
                    apoio={apoioAnterior(dados.anterior?.pacientesPagantes, false) ?? 'Pacientes diferentes que pagaram.'}
                  />
                  <IndicadorRelatorio
                    rotulo="Valor médio por paciente"
                    valor={t.ticketMedio == null ? 'Não se aplica' : moeda(t.ticketMedio, mascarado)}
                    variacao={selo(v?.ticketMedio, 'maior')}
                    apoio={
                      t.ticketMedio == null
                        ? 'Sem pacientes pagantes no período.'
                        : (apoioAnterior(dados.anterior?.ticketMedio) ?? 'Receita líquida dividida pelos pacientes.')
                    }
                  />
                </div>

                {/* Filtro novo volta a tabela para a primeira página */}
                <Evolucao key={JSON.stringify(params)} dados={dados} mascarado={mascarado} />

                {!resumido && dados.porForma && dados.porOrigem && (
                  <div className="grid min-w-0 gap-5 lg:grid-cols-2">
                    <Quebra
                      titulo="Por forma de pagamento"
                      mascarado={mascarado}
                      itens={dados.porForma.map((f) => ({
                        id: f.forma ?? 'NAO_INFORMADA',
                        nome: nomeForma(f.forma),
                        receitaLiquida: f.receitaLiquida,
                        taxas: f.taxas,
                        recebimentos: f.recebimentos,
                        participacao: f.participacao,
                      }))}
                    />
                    <Quebra
                      titulo="Por origem"
                      mascarado={mascarado}
                      itens={dados.porOrigem.map((o) => ({
                        id: o.origem,
                        nome: NOME_ORIGEM[o.origem],
                        receitaLiquida: o.receitaLiquida,
                        taxas: o.taxas,
                        recebimentos: o.recebimentos,
                        participacao: o.participacao,
                      }))}
                    />
                  </div>
                )}

                {!resumido && temEstornos && estornos && (
                  <NotaRelatorio>
                    <strong className="font-semibold text-bokka-ink">Estornos no período, só informativos.</strong>{' '}
                    Eles não entram nem saem da receita acima. {inteiro(estornos.totais)}{' '}
                    {estornos.totais === 1
                      ? 'recebimento estornado por inteiro ou contestado no cartão'
                      : 'recebimentos estornados por inteiro ou contestados no cartão'}{' '}
                    ({moeda(estornos.valorTotais, mascarado)}), pelo dia do estorno, e{' '}
                    {inteiro(estornos.parciais)} {estornos.parciais === 1 ? 'devolução' : 'devoluções'} em parte (
                    {moeda(estornos.valorParciais, mascarado)}), pelo dia do recebimento.
                  </NotaRelatorio>
                )}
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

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
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { Pagination } from '../../components/ui/Pagination';
import { useAuth } from '../../context/AuthContext';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { useFiltrosRelatorio } from '../../hooks/useFiltrosRelatorio';
import { useReduzirMovimento } from '../../hooks/useReduzirMovimento';
import { NOMES_FORMATO } from '../../lib/exportacao';
import type { MesFluxo } from '../../lib/fluxoCaixa';
import { fluxoRelatorioVazio, montarRelatorioFluxoCaixa } from '../../lib/relatorioFluxo';
import {
  diasNoPeriodo,
  inteiro,
  lerErroRelatorio,
  moeda,
  nomeArquivoRelatorio,
  rotuloEixo,
  rotuloPeriodo,
  rotuloPonto,
  serieTemVariosAnos,
  tituloDaChave,
  type AtalhoPeriodo,
} from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import { useRelatorioFluxoCaixa } from '../../services/relatorioService';
import type { GranularidadeRelatorio, PontoFluxoCaixa, RelatorioFluxoCaixaDTO } from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';

const ATALHOS: AtalhoPeriodo[] = [
  'MES_ATUAL',
  'MES_PASSADO',
  'ULTIMOS_3_MESES',
  'ANO_ATUAL',
  'PROXIMOS_3_MESES',
  'PERSONALIZADO',
];

const TITULO = 'Fluxo de caixa';
const DESCRICAO =
  'Entradas recebidas e saídas pagas em cada mês ou dia do período, com o que ainda está previsto a receber e a pagar.';

/** Períodos de até dois meses abrem por dia; os maiores, por mês (a pessoa pode trocar). */
const DIAS_PARA_ABRIR_POR_DIA = 62;
const DIAS_POR_PAGINA = 31;
/** Chave da linha de total da tabela (as chaves da série são datas). */
const CHAVE_TOTAL = 'total';

const ehGranularidade = (v: string | null): v is GranularidadeRelatorio => v === 'MES' || v === 'DIA';

const Legenda = ({ cor, linha, rotulo }: { cor: string; linha?: boolean; rotulo: string }) => (
  <li className="inline-flex items-center gap-2">
    <span className={cn('rounded-full', linha ? 'h-0.5 w-4' : 'h-2.5 w-2.5', cor)} />
    {rotulo}
  </li>
);

// ---------------------------------------------------------------- evolução e tabela

const Movimento = ({ dados, mascarado }: { dados: RelatorioFluxoCaixaDTO; mascarado: boolean }) => {
  const reduzirMovimento = useReduzirMovimento();
  const [pagina, setPagina] = useState(0);
  const diario = dados.granularidade === 'DIA';
  const previsto = dados.incluirPrevisto;
  const variosAnos = serieTemVariosAnos(dados.serie);

  const pontos: MesFluxo[] = dados.serie.map((p) => ({
    chave: p.chave,
    mes: rotuloEixo(p, dados.granularidade, variosAnos),
    receita: p.entradas,
    despesa: p.saidas,
    lucro: p.saldoAcumulado,
  }));

  const dinheiro = (v: number | null) => (v == null ? '' : moeda(v, mascarado));
  const comSinal = (v: number | null) => (
    <span className={cn(!mascarado && v != null && v < 0 && 'text-bokka-danger-ink')}>{dinheiro(v)}</span>
  );
  const colunas: ColunaTabela<PontoFluxoCaixa>[] = [
    {
      id: 'ponto',
      titulo: diario ? 'Dia' : 'Mês',
      render: (p) => (p.chave === CHAVE_TOTAL ? 'Total' : rotuloPonto(p, dados.granularidade)),
    },
    { id: 'entradas', titulo: 'Entradas', numerica: true, render: (p) => dinheiro(p.entradas) },
    { id: 'saidas', titulo: 'Saídas', numerica: true, render: (p) => dinheiro(p.saidas) },
    { id: 'resultado', titulo: 'Resultado', numerica: true, render: (p) => comSinal(p.resultado) },
    { id: 'saldo', titulo: 'Saldo acumulado', numerica: true, render: (p) => comSinal(p.saldoAcumulado) },
    ...(previsto
      ? ([
          { id: 'receber', titulo: 'Previsto a receber', numerica: true, render: (p) => dinheiro(p.previstoReceber) },
          { id: 'pagar', titulo: 'Previsto a pagar', numerica: true, render: (p) => dinheiro(p.previstoPagar) },
          { id: 'projetado', titulo: 'Saldo projetado', numerica: true, render: (p) => comSinal(p.saldoProjetado) },
        ] as ColunaTabela<PontoFluxoCaixa>[])
      : []),
  ];

  const totalPaginas = diario ? Math.ceil(dados.serie.length / DIAS_POR_PAGINA) : 1;
  const paginaAtual = Math.min(pagina, Math.max(0, totalPaginas - 1));
  const linhas = diario
    ? dados.serie.slice(paginaAtual * DIAS_POR_PAGINA, (paginaAtual + 1) * DIAS_POR_PAGINA)
    : dados.serie;

  const resumo = mascarado
    ? 'Gráfico de entradas, saídas e saldo acumulado. Valores financeiros ocultos.'
    : `Gráfico de entradas, saídas e saldo acumulado ${diario ? 'por dia' : 'por mês'} em ${rotuloPeriodo(dados.periodo)}. Entradas ${moeda(dados.totais.entradas, false)}, saídas ${moeda(dados.totais.saidas, false)}, resultado ${moeda(dados.totais.resultado, false)}.`;

  return (
    <Card className="@container min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
      <h2 className="text-base font-semibold text-bokka-ink">Movimento {diario ? 'por dia' : 'por mês'}</h2>
      <p className="mt-0.5 text-xs text-bokka-ink-3">{rotuloPeriodo(dados.periodo)}</p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-bokka-ink-2" aria-hidden="true">
        <Legenda cor="bg-(--positive)" rotulo="Entradas" />
        <Legenda cor="bg-(--negative)" rotulo="Saídas" />
        <Legenda cor="bg-(--profit)" linha rotulo="Saldo acumulado" />
      </ul>
      <div className="relative mt-3 h-56 min-w-0 sm:h-64 lg:h-72">
        <GraficoFluxoCaixa
          curva="linear"
          fluxo={pontos}
          mascarado={mascarado}
          reduzirMovimento={reduzirMovimento}
          resumo={resumo}
          rotulos={{ receita: 'Entradas', despesa: 'Saídas', lucro: 'Saldo acumulado' }}
          tituloPonto={tituloDaChave}
        />
      </div>

      <div className="mt-5 border-t border-bokka-border pt-4">
        <TabelaRelatorio
          legenda={`Fluxo de caixa ${diario ? 'por dia' : 'por mês'} de ${rotuloPeriodo(dados.periodo)}`}
          colunas={colunas}
          linhas={linhas}
          chave={(p) => p.chave}
          total={
            paginaAtual === totalPaginas - 1 || !diario
              ? {
                  chave: CHAVE_TOTAL,
                  inicio: dados.periodo.de,
                  fim: dados.periodo.ate,
                  entradas: dados.totais.entradas,
                  saidas: dados.totais.saidas,
                  resultado: dados.totais.resultado,
                  saldoAcumulado: dados.serie[dados.serie.length - 1]?.saldoAcumulado ?? 0,
                  previstoReceber: dados.totais.previstoReceber,
                  previstoPagar: dados.totais.previstoPagar,
                  saldoProjetado: dados.serie[dados.serie.length - 1]?.saldoProjetado ?? null,
                }
              : undefined
          }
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

// ---------------------------------------------------------------- página

export const FluxoCaixaRelatorioPage = () => {
  const termo = useTermoClinica();
  const { user } = useAuth();
  const { visible, toggleVisible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const plano = usePlanoRelatorios();
  const liberado = plano.conhecido && !plano.foraDoPlano;

  const [busca] = useSearchParams();
  const brutoAgrupar = busca.get('agrupar');
  const filtros = useFiltrosRelatorio({
    atalhos: ATALHOS,
    comparacoes: [],
    // Escolha explícita confere o teto daquele agrupamento; a automática só escolhe Dia em períodos curtos
    granularidade: ehGranularidade(brutoAgrupar) ? brutoAgrupar : 'MES',
  });
  const incluirPrevisto = filtros.ler('previsto') !== 'nao';

  const granularidade: GranularidadeRelatorio = ehGranularidade(brutoAgrupar)
    ? brutoAgrupar
    : filtros.periodo && diasNoPeriodo(filtros.periodo) <= DIAS_PARA_ABRIR_POR_DIA
      ? 'DIA'
      : 'MES';

  const params = useMemo(
    () => ({ de: filtros.periodo?.de ?? '', ate: filtros.periodo?.ate ?? '', granularidade, incluirPrevisto }),
    [filtros.periodo?.de, filtros.periodo?.ate, granularidade, incluirPrevisto],
  );
  const consulta = useRelatorioFluxoCaixa(params, liberado && filtros.valido);
  const dados = consulta.data;
  const erro = consulta.isError ? lerErroRelatorio(consulta.error) : null;
  const vazio = !!dados && fluxoRelatorioVazio(dados) && dados.aCreditarNoCartao.valor === 0;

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
        contexto={dados ? `Fluxo de caixa · ${rotuloPeriodo(dados.periodo)}` : 'Fluxo de caixa'}
        bloqueado={mascarado}
        gerando={gerando}
        indisponivel={motivoIndisponivel}
        onExportar={(formato) => {
          if (!dados) return;
          void exportar({
            formato,
            financeiro: true,
            descricao: 'do fluxo de caixa',
            montarRelatorio: () => montarRelatorioFluxoCaixa(dados, nomeDaClinica(user)),
            nomeArquivo: (ext) => nomeArquivoRelatorio('fluxo-de-caixa', dados.periodo, ext),
          });
        }}
        onMostrarValores={() => {
          if (!visible) toggleVisible();
        }}
      />
    </>
  ) : undefined;

  const t = dados?.totais;
  const cartao = dados?.aCreditarNoCartao;

  return (
    <div className="space-y-5">
      <CabecalhoRelatorio titulo={TITULO} descricao={DESCRICAO} acoes={acoes} />

      {!plano.conhecido ? (
        <EsqueletoRelatorio indicadores={3} />
      ) : plano.foraDoPlano ? (
        <AvisoForaDoPlano mensagem={plano.foraDoPlano} />
      ) : (
        <>
          <FiltrosRelatorio
            filtros={filtros}
            atalhos={ATALHOS}
            comparacoes={[]}
            errosServidor={erro?.tipo === 'validacao' ? erro.campos : undefined}
          >
            <GrupoOpcoes
              legenda="Agrupar por"
              opcoes={[
                { valor: 'MES', rotulo: 'Mês' },
                { valor: 'DIA', rotulo: 'Dia' },
              ]}
              valor={granularidade}
              onValor={(v) => filtros.gravar({ agrupar: v })}
            />
            <GrupoOpcoes
              legenda="Mostrar"
              opcoes={[
                { valor: 'sim', rotulo: 'Realizado e previsto' },
                { valor: 'nao', rotulo: 'Só o realizado' },
              ]}
              valor={incluirPrevisto ? 'sim' : 'nao'}
              onValor={(v) => filtros.gravar({ previsto: v === 'nao' ? 'nao' : null })}
            />
          </FiltrosRelatorio>

          <NotaRelatorio>
            O <strong className="font-semibold text-bokka-ink">saldo acumulado</strong> começa em zero no primeiro dia
            do período e soma só o que entrou e saiu nele. <strong className="font-semibold text-bokka-ink">Não é o
            saldo da conta bancária.</strong> O previsto considera as contas em aberto pela data de vencimento, inclusive
            as já vencidas.
          </NotaRelatorio>
          {dados?.podeIncluirPacientesExcluidos && <NotaPacientesExcluidos />}

          <EstadoRelatorio
            consulta={consulta}
            filtrosInvalidos={!filtros.valido}
            vazio={vazio}
            indicadores={3}
            tituloVazio="Sem movimento neste período"
            textoVazio="Recebimentos, contas pagas e contas em aberto aparecem aqui. Escolha outro período."
          >
            {dados && t && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                  <IndicadorRelatorio rotulo="Entradas" valor={moeda(t.entradas, mascarado)} apoio="Recebido, já sem as taxas." />
                  <IndicadorRelatorio rotulo="Saídas" valor={moeda(t.saidas, mascarado)} apoio="Contas pagas no período." />
                  <IndicadorRelatorio
                    rotulo="Resultado"
                    valor={moeda(t.resultado, mascarado)}
                    negativo={!mascarado && t.resultado < 0}
                    apoio="Entradas menos saídas."
                  />
                  {dados.incluirPrevisto && (
                    <>
                      <IndicadorRelatorio
                        rotulo="Previsto a receber"
                        valor={moeda(t.previstoReceber ?? 0, mascarado)}
                        apoio="Contas a receber em aberto."
                      />
                      <IndicadorRelatorio
                        rotulo="Previsto a pagar"
                        valor={moeda(t.previstoPagar ?? 0, mascarado)}
                        apoio="Contas a pagar em aberto."
                      />
                      <IndicadorRelatorio
                        rotulo="Resultado com o previsto"
                        valor={moeda(t.resultadoPrevisto ?? 0, mascarado)}
                        negativo={!mascarado && (t.resultadoPrevisto ?? 0) < 0}
                        apoio="Se tudo o que está em aberto for pago."
                      />
                    </>
                  )}
                </div>

                {cartao && cartao.valor > 0 && (
                  <NotaRelatorio>
                    <strong className="font-semibold text-bokka-ink">{moeda(cartao.valor, mascarado)}</strong> de{' '}
                    {inteiro(cartao.quantidade)} {cartao.quantidade === 1 ? 'recebimento' : 'recebimentos'} no cartão já
                    {cartao.quantidade === 1 ? ' conta' : ' contam'} nas entradas, mas o Asaas ainda vai creditar. É a
                    posição de hoje {termo.consultorio ? 'do consultório inteiro' : 'da clínica inteira'}, não só deste período.
                  </NotaRelatorio>
                )}

                <Movimento key={JSON.stringify(params)} dados={dados} mascarado={mascarado} />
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

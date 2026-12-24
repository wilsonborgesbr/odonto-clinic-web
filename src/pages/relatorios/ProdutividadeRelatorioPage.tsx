import { useMemo, type ReactNode } from 'react';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { MenuExportar } from '../../components/produtividade/MenuExportar';
import { ProdutividadeCard } from '../../components/produtividade/ProdutividadeCard';
import { nomeDaClinica, useExportacao } from '../../components/produtividade/useExportacao';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { EsqueletoRelatorio, EstadoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { FiltrosRelatorio } from '../../components/relatorios/FiltrosRelatorio';
import { IndicadorRelatorio } from '../../components/relatorios/IndicadorRelatorio';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import { SeloVariacao } from '../../components/relatorios/SeloVariacao';
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { useFiltrosRelatorio } from '../../hooks/useFiltrosRelatorio';
import { NOMES_FORMATO } from '../../lib/exportacao';
import {
  montarRelatorioProdutividadeDentistas,
  nomeDentista,
  produtividadeDentistasVazia,
} from '../../lib/relatorioProdutividadeDentistas';
import {
  inteiro,
  lerErroRelatorio,
  nomeArquivoRelatorio,
  percentual,
  rotuloPeriodo,
  textoComparacao,
  type AtalhoPeriodo,
  type SentidoVariacao,
} from '../../lib/relatorios';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import { useRelatorioProdutividadeDentistas } from '../../services/relatorioService';
import type {
  ComparacaoRelatorio,
  IndicadoresAgenda,
  ProdutividadeDentistaRelatorio,
  VariacaoAgenda,
} from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import type { FrasesTermo } from '../../lib/termoClinica';

const ATALHOS: AtalhoPeriodo[] = ['MES_ATUAL', 'MES_PASSADO', 'ULTIMOS_3_MESES', 'ANO_ATUAL', 'PERSONALIZADO'];
const COMPARACOES: ComparacaoRelatorio[] = ['NENHUM', 'ANTERIOR', 'CUSTOM'];

const TITULO = 'Produtividade';
const descricao = (t: FrasesTermo) =>
  `Consultas realizadas, faltas, cancelamentos e comparecimento ${t.doTermo} e de cada dentista, pela data do agendamento.`;

const CHAVE_CLINICA = 'clinica';

/** Número e, quando há comparação, o selo da variação abaixo (no celular, ao lado). */
const ComSelo = ({ valor, selo }: { valor: ReactNode; selo?: ReactNode }) => (
  <span className="inline-flex flex-col items-start gap-1 md:items-end">
    <span>{valor}</span>
    {selo}
  </span>
);

// ---------------------------------------------------------------- comparativo entre dentistas

const ComparativoDentistas = () => {
  const { user } = useAuth();
  const termo = useTermoClinica();
  const plano = usePlanoRelatorios();
  const liberado = plano.conhecido && !plano.foraDoPlano;
  const filtros = useFiltrosRelatorio({ atalhos: ATALHOS, comparacoes: COMPARACOES });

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
  // No plano sem relatórios avançados, nenhuma chamada: o backend responderia 403
  const consulta = useRelatorioProdutividadeDentistas(params, liberado && filtros.valido);
  const dados = consulta.data;
  const erro = consulta.isError ? lerErroRelatorio(consulta.error) : null;
  const vazio = !!dados && produtividadeDentistasVazia(dados);
  const comparando = !!dados?.anterior;

  // Sem valores em reais: o olho de privacidade não trava esta exportação
  const { gerando, exportar } = useExportacao();
  const motivoIndisponivel = !dados
    ? 'Aguarde o carregamento para exportar.'
    : consulta.isError
      ? 'Não foi possível carregar o relatório.'
      : vazio
        ? 'Sem agendamentos neste período para exportar.'
        : undefined;

  const selo = (v: VariacaoAgenda | null, campo: keyof VariacaoAgenda, sentido: SentidoVariacao) =>
    comparando ? <SeloVariacao valor={v?.[campo]} sentido={sentido} pontos={campo === 'comparecimento'} /> : undefined;

  const colunas: ColunaTabela<ProdutividadeDentistaRelatorio>[] = [
    {
      id: 'dentista',
      titulo: 'Dentista',
      render: (d) =>
        d.dentistaId === CHAVE_CLINICA ? (
          termo.Termo
        ) : (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span className={d.nome == null ? 'italic text-bokka-ink-3' : undefined}>{nomeDentista(d)}</span>
            {d.nome != null && !d.ativo && <Badge tone="neutral">Inativo</Badge>}
          </span>
        ),
    },
    { id: 'agendamentos', titulo: 'Agendamentos', numerica: true, render: (d) => inteiro(d.atual.agendamentos) },
    {
      id: 'realizadas',
      titulo: 'Realizadas',
      numerica: true,
      render: (d) => <ComSelo valor={inteiro(d.atual.realizadas)} selo={selo(d.variacao, 'realizadas', 'maior')} />,
    },
    {
      id: 'faltas',
      titulo: 'Faltas',
      numerica: true,
      render: (d) => <ComSelo valor={inteiro(d.atual.faltas)} selo={selo(d.variacao, 'faltas', 'menor')} />,
    },
    {
      id: 'canceladas',
      titulo: 'Cancelamentos',
      numerica: true,
      render: (d) => <ComSelo valor={inteiro(d.atual.canceladas)} selo={selo(d.variacao, 'canceladas', 'menor')} />,
    },
    // "Em aberto" fica no indicador de agendamentos e na exportação: a tabela cabe sem rolar em 1280 px
    {
      id: 'comparecimento',
      titulo: 'Comparecimento',
      numerica: true,
      render: (d) => (
        <ComSelo valor={percentual(d.atual.comparecimento)} selo={selo(d.variacao, 'comparecimento', 'maior')} />
      ),
    },
    {
      id: 'pacientes',
      titulo: 'Pacientes atendidos',
      numerica: true,
      render: (d) => <ComSelo valor={inteiro(d.atual.pacientesAtendidos)} selo={selo(d.variacao, 'pacientesAtendidos', 'maior')} />,
    },
  ];

  const indicador = (
    rotulo: string,
    campo: keyof IndicadoresAgenda,
    sentido: SentidoVariacao,
    apoio?: string,
  ) => {
    if (!dados) return null;
    const pontos = campo === 'comparecimento';
    const texto = (v: number | null) => (pontos ? percentual(v) : inteiro(v ?? 0));
    const anterior = dados.anterior ? dados.anterior[campo] : undefined;
    return (
      <IndicadorRelatorio
        rotulo={rotulo}
        valor={texto(dados.totais[campo])}
        variacao={
          comparando && campo !== 'emAberto' ? (
            <SeloVariacao valor={dados.variacao?.[campo]} sentido={sentido} pontos={pontos} avisarSemBase />
          ) : undefined
        }
        apoio={comparando && anterior !== undefined ? `Período comparado: ${texto(anterior)}` : apoio}
      />
    );
  };

  return (
    <section aria-labelledby="titulo-comparativo" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="titulo-comparativo" className="text-lg font-semibold text-bokka-ink">
            Comparativo entre dentistas
          </h2>
          <p className="mt-0.5 text-sm text-bokka-ink-2">Os mesmos indicadores da agenda, dentista por dentista.</p>
        </div>
        {liberado && (
          <MenuExportar
            contexto={dados ? `Produtividade por dentista · ${rotuloPeriodo(dados.periodo)}` : 'Produtividade por dentista'}
            bloqueado={false}
            gerando={gerando}
            indisponivel={motivoIndisponivel}
            onExportar={(formato) => {
              if (!dados) return;
              void exportar({
                formato,
                financeiro: false,
                descricao: 'da produtividade por dentista',
                montarRelatorio: () => montarRelatorioProdutividadeDentistas(dados, nomeDaClinica(user), termo),
                nomeArquivo: (ext) => nomeArquivoRelatorio('produtividade-dentistas', dados.periodo, ext),
              });
            }}
            onMostrarValores={() => undefined}
          />
        )}
      </div>

      {!plano.conhecido ? (
        <EsqueletoRelatorio indicadores={3} />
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

          <EstadoRelatorio
            consulta={consulta}
            filtrosInvalidos={!filtros.valido}
            vazio={vazio}
            indicadores={3}
            tituloVazio="Nenhum agendamento neste período"
            textoVazio="Os agendamentos da agenda aparecem aqui, por dentista. Escolha outro período."
          >
            {dados && (
              <>
                {comparando && dados.periodoAnterior && (
                  <p className="text-xs text-bokka-ink-3">
                    {rotuloPeriodo(dados.periodo)} · {textoComparacao(dados.periodoAnterior)}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                  {indicador('Consultas realizadas', 'realizadas', 'maior', termo.consultorio ? 'No consultório todo.' : 'Na clínica toda.')}
                  {indicador('Faltas', 'faltas', 'menor', 'Pacientes que não compareceram.')}
                  {indicador('Cancelamentos', 'canceladas', 'menor', 'Agendamentos cancelados.')}
                  {indicador('Comparecimento', 'comparecimento', 'maior', 'Realizadas sobre realizadas e faltas.')}
                  {indicador('Pacientes atendidos', 'pacientesAtendidos', 'maior', 'Pacientes diferentes.')}
                  {indicador('Agendamentos', 'agendamentos', 'maior', `${inteiro(dados.totais.emAberto)} ainda em aberto.`)}
                </div>

                <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
                  <h3 className="text-base font-semibold text-bokka-ink">Por dentista</h3>
                  <p className="mt-0.5 text-xs text-bokka-ink-3">
                    {rotuloPeriodo(dados.periodo)} · da maior quantidade de consultas realizadas para a menor
                  </p>
                  <div className="mt-4">
                    {dados.dentistas.length === 0 ? (
                      <p className="py-6 text-center text-sm text-bokka-ink-3">Nenhum dentista ativo no cadastro.</p>
                    ) : (
                      <TabelaRelatorio
                        legenda={`Produtividade por dentista de ${rotuloPeriodo(dados.periodo)}`}
                        colunas={colunas}
                        linhas={dados.dentistas}
                        chave={(d) => d.dentistaId}
                        total={{
                          dentistaId: CHAVE_CLINICA,
                          nome: termo.Termo,
                          ativo: true,
                          atual: dados.totais,
                          anterior: dados.anterior,
                          variacao: dados.variacao,
                        }}
                      />
                    )}
                  </div>
                </Card>

                <NotaRelatorio>
                  Na linha {termo.doTermo}, cada paciente atendido conta uma vez só. Por isso o total pode ser menor que a
                  soma dos dentistas, quando o mesmo paciente passou por mais de um. Em aberto são os horários
                  agendados, confirmados ou em atendimento.
                </NotaRelatorio>
              </>
            )}
          </EstadoRelatorio>
        </>
      )}

      <div className="sr-only" role="status" aria-live="polite">
        {gerando ? `Gerando arquivo ${NOMES_FORMATO[gerando]}.` : ''}
      </div>
    </section>
  );
};

// ---------------------------------------------------------------- página

export const ProdutividadeRelatorioPage = () => {
  const termo = useTermoClinica();
  return (
    <div className="space-y-6">
      <CabecalhoRelatorio titulo={TITULO} descricao={descricao(termo)} />

      <section aria-labelledby="titulo-clinica" className="space-y-3">
        <div>
          <h2 id="titulo-clinica" className="text-lg font-semibold text-bokka-ink">
            Visão geral {termo.doTermo}
          </h2>
          <p className="mt-0.5 text-sm text-bokka-ink-2">
            Uma métrica por vez, com o gráfico do período e a comparação com o período anterior.
          </p>
        </div>
        <ProdutividadeCard />
      </section>

      <ComparativoDentistas />
    </div>
  );
};

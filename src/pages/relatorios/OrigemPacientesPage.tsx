import { useMemo } from 'react';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { MenuExportar } from '../../components/produtividade/MenuExportar';
import { nomeDaClinica, useExportacao } from '../../components/produtividade/useExportacao';
import { BarrasRelatorio } from '../../components/relatorios/BarrasRelatorio';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { EsqueletoRelatorio, EstadoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { FiltrosRelatorio } from '../../components/relatorios/FiltrosRelatorio';
import { IndicadorRelatorio } from '../../components/relatorios/IndicadorRelatorio';
import { NotaPacientesExcluidos } from '../../components/relatorios/NotaPacientesExcluidos';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { useFiltrosRelatorio } from '../../hooks/useFiltrosRelatorio';
import { NOMES_FORMATO } from '../../lib/exportacao';
import { montarRelatorioOrigem, NOME_CANAL, origemVazia } from '../../lib/relatorioOrigem';
import {
  fracaoDoMaior,
  inteiro,
  lerErroRelatorio,
  moeda,
  nomeArquivoRelatorio,
  percentual,
  rotuloPeriodo,
  type AtalhoPeriodo,
} from '../../lib/relatorios';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import { useRelatorioOrigemPacientes } from '../../services/relatorioService';
import type { CanalOrigemRelatorio, RelatorioOrigemPacientesDTO } from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import type { FrasesTermo } from '../../lib/termoClinica';

const ATALHOS: AtalhoPeriodo[] = ['MES_ATUAL', 'MES_PASSADO', 'ULTIMOS_3_MESES', 'ANO_ATUAL', 'PERSONALIZADO'];

const TITULO = 'Origem de pacientes';
const descricao = (t: FrasesTermo) => `Por onde os pacientes conheceram ${t.aTermo}: quantos chegaram por canal e quanto cada canal rende.`;
/** Para quem não vê o financeiro: a tela não mostra receita, então o texto não fala dela. */
const descricaoSemReceita = (t: FrasesTermo) => `Por onde os pacientes conheceram ${t.aTermo}: quantos pacientes novos chegaram por canal.`;

/** Linha da tabela; a de total leva a marca. */
type LinhaTabela = CanalOrigemRelatorio & { total?: boolean };

const Canais = ({ dados, mascarado }: { dados: RelatorioOrigemPacientesDTO; mascarado: boolean }) => {
  const maiorNovos = Math.max(0, ...dados.canais.map((c) => c.novosPacientes));
  const maiorReceita = Math.max(0, ...dados.canais.map((c) => c.receitaLiquida ?? 0));
  return (
    <div className={dados.receitaVisivel ? 'grid gap-4 lg:grid-cols-2' : 'grid gap-4'}>
      <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
        <h2 className="text-base font-semibold text-bokka-ink">Novos pacientes por canal</h2>
        <p className="mt-0.5 text-xs text-bokka-ink-3">Cadastrados no período</p>
        <div className="mt-4">
          <BarrasRelatorio
            legenda="Novos pacientes por canal"
            itens={dados.canais.map((c) => ({
              id: c.canal,
              rotulo: NOME_CANAL[c.canal],
              valor: inteiro(c.novosPacientes),
              fracao: fracaoDoMaior(c.novosPacientes, maiorNovos),
              apoio: c.participacaoNovos == null ? undefined : `${percentual(c.participacaoNovos)} dos novos`,
              tom: c.canal === 'NAO_INFORMADO' ? 'neutro' : 'primario',
            }))}
          />
        </div>
      </Card>
      {dados.receitaVisivel && (
        <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
          <h2 className="text-base font-semibold text-bokka-ink">Receita líquida por canal</h2>
          <p className="mt-0.5 text-xs text-bokka-ink-3">Recebida no período, de pacientes novos e antigos</p>
          <div className="mt-4">
            <BarrasRelatorio
              legenda="Receita líquida por canal"
              itens={dados.canais.map((c) => ({
                id: c.canal,
                rotulo: NOME_CANAL[c.canal],
                valor: moeda(c.receitaLiquida ?? 0, mascarado),
                // Com o olho fechado a barra também some: o tamanho entregaria a proporção dos valores
                fracao: mascarado ? 0 : fracaoDoMaior(c.receitaLiquida ?? 0, maiorReceita),
                apoio: [
                  c.pacientesPagantes == null
                    ? null
                    : `${inteiro(c.pacientesPagantes)} ${c.pacientesPagantes === 1 ? 'paciente pagou' : 'pacientes pagaram'}`,
                  c.participacaoReceita == null || mascarado ? null : `${percentual(c.participacaoReceita)} da receita`,
                ]
                  .filter(Boolean)
                  .join(' · '),
                tom: c.canal === 'NAO_INFORMADO' ? 'neutro' : 'sucesso',
              }))}
            />
          </div>
        </Card>
      )}
    </div>
  );
};

export const OrigemPacientesPage = () => {
  const { user, hasPermissao } = useAuth();
  const termo = useTermoClinica();
  const { visible, toggleVisible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const plano = usePlanoRelatorios();
  const filtros = useFiltrosRelatorio({ atalhos: ATALHOS, comparacoes: [] });
  const liberado = plano.conhecido && !plano.foraDoPlano;

  const params = useMemo(
    () => ({ de: filtros.periodo?.de ?? '', ate: filtros.periodo?.ate ?? '' }),
    [filtros.periodo?.de, filtros.periodo?.ate],
  );
  const consulta = useRelatorioOrigemPacientes(params, liberado && filtros.valido);
  const dados = consulta.data;
  const erro = consulta.isError ? lerErroRelatorio(consulta.error) : null;
  const vazio = !!dados && origemVazia(dados);
  // Sem acesso ao financeiro, o backend manda a receita nula: não há valor a esconder nem a exigir para exportar
  const comReceita = dados?.receitaVisivel ?? false;
  // Antes da resposta, o cabeçalho segue a permissão do usuário (é ela que decide o receitaVisivel no backend)
  const textoComReceita = dados ? comReceita : hasPermissao('AUDITORIA_FINANCEIRA');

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
      {comReceita && (
        <VisibilityToggle className="m-0 h-9 w-9 rounded-full border border-bokka-border-strong bg-bokka-surface sm:h-8 sm:w-8 sm:rounded-lg" />
      )}
      <MenuExportar
        contexto={dados ? `Origem de pacientes · ${rotuloPeriodo(dados.periodo)}` : 'Origem de pacientes'}
        bloqueado={comReceita && mascarado}
        gerando={gerando}
        indisponivel={motivoIndisponivel}
        onExportar={(formato) => {
          if (!dados) return;
          void exportar({
            formato,
            financeiro: dados.receitaVisivel,
            descricao: 'da origem de pacientes',
            montarRelatorio: () => montarRelatorioOrigem(dados, nomeDaClinica(user), termo),
            nomeArquivo: (ext) => nomeArquivoRelatorio('origem-pacientes', dados.periodo, ext),
          });
        }}
        onMostrarValores={() => {
          if (!visible) toggleVisible();
        }}
      />
    </>
  ) : undefined;

  const colunas: ColunaTabela<LinhaTabela>[] = [
    { id: 'canal', titulo: 'Canal', render: (c) => (c.total ? 'Total' : NOME_CANAL[c.canal]) },
    { id: 'novos', titulo: 'Novos pacientes', numerica: true, render: (c) => inteiro(c.novosPacientes) },
    { id: 'pctNovos', titulo: '% dos novos', numerica: true, render: (c) => (c.total ? '' : percentual(c.participacaoNovos)) },
    ...(comReceita
      ? ([
          {
            id: 'pagantes',
            titulo: 'Pacientes que pagaram',
            numerica: true,
            render: (c) => inteiro(c.pacientesPagantes ?? 0),
          },
          { id: 'receita', titulo: 'Receita líquida', numerica: true, render: (c) => moeda(c.receitaLiquida ?? 0, mascarado) },
          {
            id: 'receitaNovos',
            titulo: 'Receita dos novos',
            numerica: true,
            render: (c) => moeda(c.receitaLiquidaNovos ?? 0, mascarado),
          },
          {
            id: 'pctReceita',
            titulo: '% da receita',
            numerica: true,
            render: (c) => (c.total ? '' : mascarado ? '' : percentual(c.participacaoReceita)),
          },
        ] as ColunaTabela<LinhaTabela>[])
      : []),
  ];

  return (
    <div className="space-y-5">
      <CabecalhoRelatorio titulo={TITULO} descricao={textoComReceita ? descricao(termo) : descricaoSemReceita(termo)} acoes={acoes} />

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
            <strong className="font-semibold text-bokka-ink">O canal vem do campo &ldquo;Como conheceu&rdquo; do
            cadastro do paciente.</strong>{' '}
            Novos pacientes contam pela data de cadastro. Quem não tem o campo preenchido aparece em Não informado.
            {comReceita &&
              ' A receita é o que entrou no período de todos os pacientes de cada canal, novos e antigos, a mesma do faturamento.'}
          </NotaRelatorio>
          {dados?.podeIncluirPacientesExcluidos && <NotaPacientesExcluidos />}

          <EstadoRelatorio
            consulta={consulta}
            filtrosInvalidos={!filtros.valido}
            vazio={vazio}
            indicadores={comReceita ? 4 : 1}
            tituloVazio={comReceita ? 'Nenhum paciente novo nem receita neste período' : 'Nenhum paciente novo neste período'}
            textoVazio={
              comReceita
                ? 'Os pacientes cadastrados e os recebimentos do período aparecem aqui. Escolha outro período.'
                : 'Os pacientes cadastrados no período aparecem aqui. Escolha outro período.'
            }
          >
            {dados && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <IndicadorRelatorio
                    rotulo="Novos pacientes"
                    valor={inteiro(dados.totais.novosPacientes)}
                    apoio="Cadastrados no período."
                  />
                  {dados.receitaVisivel && (
                    <>
                      <IndicadorRelatorio
                        rotulo="Pacientes que pagaram"
                        valor={inteiro(dados.totais.pacientesPagantes ?? 0)}
                        apoio="Com algum recebimento no período."
                      />
                      <IndicadorRelatorio rotulo="Receita líquida" valor={moeda(dados.totais.receitaLiquida ?? 0, mascarado)} />
                      <IndicadorRelatorio
                        rotulo="Receita dos novos"
                        valor={moeda(dados.totais.receitaLiquidaNovos ?? 0, mascarado)}
                        apoio="Parte da receita que veio dos pacientes novos."
                      />
                    </>
                  )}
                </div>

                {!dados.receitaVisivel && (
                  <NotaRelatorio>A receita por canal aparece para quem tem acesso ao financeiro {termo.doTermo}.</NotaRelatorio>
                )}

                <Canais dados={dados} mascarado={mascarado} />

                <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
                  <h2 className="text-base font-semibold text-bokka-ink">Detalhe por canal</h2>
                  <p className="mt-0.5 text-xs text-bokka-ink-3">{rotuloPeriodo(dados.periodo)}</p>
                  <div className="mt-4">
                    <TabelaRelatorio<LinhaTabela>
                      legenda={dados.receitaVisivel ? 'Novos pacientes e receita por canal' : 'Novos pacientes por canal'}
                      colunas={colunas}
                      linhas={dados.canais}
                      chave={(c) => c.canal}
                      total={{
                        canal: 'NAO_INFORMADO',
                        novosPacientes: dados.totais.novosPacientes,
                        participacaoNovos: null,
                        pacientesPagantes: dados.totais.pacientesPagantes,
                        receitaLiquida: dados.totais.receitaLiquida,
                        receitaLiquidaNovos: dados.totais.receitaLiquidaNovos,
                        participacaoReceita: null,
                        total: true,
                      }}
                    />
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

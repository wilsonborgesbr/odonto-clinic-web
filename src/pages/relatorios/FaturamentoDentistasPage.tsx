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
import { Badge } from '../../components/ui/Badge';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { useFiltrosRelatorio } from '../../hooks/useFiltrosRelatorio';
import { NOMES_FORMATO } from '../../lib/exportacao';
import {
  SEM_DENTISTA,
  faturamentoDentistasVazio,
  faturamentoSemDentistaVazio,
  montarRelatorioFaturamentoDentistas,
} from '../../lib/relatorioComissoes';
import {
  NAO_SE_APLICA,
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
import { useFaturamentoDentistas } from '../../services/comissaoService';
import type { FaturamentoDentistaBase } from '../../types';

const ATALHOS: AtalhoPeriodo[] = ['MES_ATUAL', 'MES_PASSADO', 'ULTIMOS_3_MESES', 'ANO_ATUAL', 'PERSONALIZADO'];

const TITULO = 'Faturamento por dentista';
const DESCRICAO =
  'Receita recebida, procedimentos concluídos, comissões, diárias e margem de cada dentista no período.';

/** Linha da tabela: dentista, sem dentista ou total (os dois últimos não têm comissão por dentista). */
interface LinhaTabela extends FaturamentoDentistaBase {
  id: string;
  nome: string;
  ativo: boolean;
  participacao: number | null;
  comissao: number | null;
  diarias: number | null;
  remuneracaoTotal: number | null;
  margemAposComissao: number | null;
  tipo: 'dentista' | 'sem' | 'total';
}

export const FaturamentoDentistasPage = () => {
  const { user } = useAuth();
  const { visible, toggleVisible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const plano = usePlanoRelatorios();
  const filtros = useFiltrosRelatorio({ atalhos: ATALHOS, comparacoes: [], granularidade: 'DIA' });
  const liberado = plano.conhecido && !plano.foraDoPlano;

  const params = useMemo(
    () => ({ de: filtros.periodo?.de ?? '', ate: filtros.periodo?.ate ?? '' }),
    [filtros.periodo?.de, filtros.periodo?.ate],
  );
  const consulta = useFaturamentoDentistas(params, liberado && filtros.valido);
  const dados = consulta.data;
  const erro = consulta.isError ? lerErroRelatorio(consulta.error) : null;
  const vazio = !!dados && faturamentoDentistasVazio(dados);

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
        contexto={dados ? `Faturamento por dentista · ${rotuloPeriodo(dados.periodo)}` : 'Faturamento por dentista'}
        bloqueado={mascarado}
        gerando={gerando}
        indisponivel={motivoIndisponivel}
        onExportar={(formato) => {
          if (!dados) return;
          void exportar({
            formato,
            financeiro: true,
            descricao: 'do faturamento por dentista',
            montarRelatorio: () => montarRelatorioFaturamentoDentistas(dados, nomeDaClinica(user)),
            nomeArquivo: (ext) => nomeArquivoRelatorio('faturamento-por-dentista', dados.periodo, ext),
          });
        }}
        onMostrarValores={() => {
          if (!visible) toggleVisible();
        }}
      />
    </>
  ) : undefined;

  const linhas: LinhaTabela[] = dados
    ? [
        ...dados.dentistas.map<LinhaTabela>((d) => ({ ...d, id: d.dentistaId, tipo: 'dentista' })),
        ...(faturamentoSemDentistaVazio(dados)
          ? []
          : [
              {
                ...dados.semDentista,
                id: 'sem-dentista',
                nome: SEM_DENTISTA,
                ativo: true,
                comissao: null,
                diarias: null,
                remuneracaoTotal: null,
                margemAposComissao: null,
                tipo: 'sem' as const,
              },
            ]),
      ]
    : [];

  const semValor = (v: number | null) => (v == null ? NAO_SE_APLICA : moeda(v, mascarado));
  const colunas: ColunaTabela<LinhaTabela>[] = [
    {
      id: 'dentista',
      titulo: 'Dentista',
      render: (l) =>
        l.tipo === 'total' ? (
          'Total'
        ) : (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            {l.nome}
            {!l.ativo && <Badge tone="neutral">Inativo</Badge>}
          </span>
        ),
    },
    { id: 'liquida', titulo: 'Receita líquida', numerica: true, render: (l) => moeda(l.receitaLiquida, mascarado) },
    {
      id: 'participacao',
      titulo: 'Participação',
      numerica: true,
      render: (l) => (l.tipo === 'total' || mascarado ? '' : percentual(l.participacao)),
    },
    { id: 'pagantes', titulo: 'Pacientes pagantes', numerica: true, render: (l) => inteiro(l.pacientesPagantes) },
    {
      id: 'ticket',
      titulo: 'Valor médio',
      numerica: true,
      render: (l) => (l.ticketMedio == null ? NAO_SE_APLICA : moeda(l.ticketMedio, mascarado)),
    },
    { id: 'concluidos', titulo: 'Concluídos', numerica: true, render: (l) => inteiro(l.procedimentosConcluidos) },
    { id: 'produzido', titulo: 'Valor produzido', numerica: true, render: (l) => moeda(l.valorProduzido, mascarado) },
    { id: 'comissao', titulo: 'Comissão', numerica: true, render: (l) => semValor(l.comissao) },
    { id: 'diarias', titulo: 'Diárias', numerica: true, render: (l) => semValor(l.diarias) },
    { id: 'remuneracao', titulo: 'Remuneração total', numerica: true, render: (l) => semValor(l.remuneracaoTotal) },
    { id: 'margem', titulo: 'Margem após comissões', numerica: true, render: (l) => semValor(l.margemAposComissao) },
  ];

  const maiorReceita = dados ? Math.max(0, ...linhas.map((l) => l.receitaLiquida)) : 0;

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
            <strong className="font-semibold text-bokka-ink">Receita</strong>: valor recebido no período, pelo dentista da
            conta a receber. <strong className="font-semibold text-bokka-ink">Produção</strong>: procedimentos concluídos,
            pela data de realização. <strong className="font-semibold text-bokka-ink">Margem</strong>: receita líquida menos
            comissões e diárias.
          </NotaRelatorio>
          {dados?.podeIncluirPacientesExcluidos && <NotaPacientesExcluidos />}

          <EstadoRelatorio
            consulta={consulta}
            filtrosInvalidos={!filtros.valido}
            vazio={vazio}
            tituloVazio="Nenhum recebimento ou procedimento concluído no período"
            textoVazio="Selecione outro período."
          >
            {dados && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <IndicadorRelatorio
                    rotulo="Receita líquida"
                    valor={moeda(dados.totais.receitaLiquida, mascarado)}
                    apoio={`${inteiro(dados.totais.pacientesPagantes)} ${dados.totais.pacientesPagantes === 1 ? 'paciente pagante' : 'pacientes pagantes'}.`}
                  />
                  <IndicadorRelatorio
                    rotulo="Valor produzido"
                    valor={moeda(dados.totais.valorProduzido, mascarado)}
                    apoio={`${inteiro(dados.totais.procedimentosConcluidos)} ${dados.totais.procedimentosConcluidos === 1 ? 'procedimento concluído' : 'procedimentos concluídos'}.`}
                  />
                  <IndicadorRelatorio
                    rotulo="Comissões e diárias"
                    valor={moeda(dados.totais.remuneracaoTotal, mascarado)}
                    apoio={`${moeda(dados.totais.comissao, mascarado)} de comissão e ${moeda(dados.totais.diarias, mascarado)} de diárias.`}
                  />
                  <IndicadorRelatorio
                    rotulo="Margem após comissões"
                    valor={moeda(dados.totais.margemAposComissao, mascarado)}
                    negativo={dados.totais.margemAposComissao < 0}
                    apoio="Receita líquida menos comissões e diárias."
                  />
                </div>

                {!faturamentoSemDentistaVazio(dados) && (
                  <NotaRelatorio>
                    {moeda(dados.semDentista.receitaLiquida, mascarado)} da receita
                    {dados.semDentista.participacao != null && !mascarado ? ` (${percentual(dados.semDentista.participacao)})` : ''} vem
                    de contas sem dentista vinculado.{' '}
                    {dados.podeIncluirPacientesExcluidos
                      ? 'Esse valor pode incluir recebimentos de pacientes excluídos que não tinham dentista vinculado e que já não podem ser atribuídos. Nas demais contas, informe o dentista na conta a receber ou no procedimento.'
                      : 'Para atribuir, informe o dentista na conta a receber ou no procedimento.'}
                  </NotaRelatorio>
                )}

                {linhas.some((l) => l.receitaLiquida > 0) && (
                  <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
                    <h2 className="text-base font-semibold text-bokka-ink">Receita líquida por dentista</h2>
                    <p className="mt-0.5 text-xs text-bokka-ink-3">{rotuloPeriodo(dados.periodo)}</p>
                    <div className="mt-4">
                      <BarrasRelatorio
                        legenda="Receita líquida por dentista"
                        itens={linhas.map((l) => ({
                          id: l.id,
                          rotulo: l.nome,
                          valor: moeda(l.receitaLiquida, mascarado),
                          fracao: mascarado ? 0 : fracaoDoMaior(l.receitaLiquida, maiorReceita),
                          apoio: l.participacao != null && !mascarado ? `${percentual(l.participacao)} da receita` : undefined,
                          tom: l.tipo === 'sem' ? 'neutro' : 'primario',
                        }))}
                      />
                    </div>
                  </Card>
                )}

                <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
                  <h2 className="text-base font-semibold text-bokka-ink">Detalhe por dentista</h2>
                  <p className="mt-0.5 text-xs text-bokka-ink-3">{rotuloPeriodo(dados.periodo)}</p>
                  <div className="mt-4">
                    <TabelaRelatorio<LinhaTabela>
                      legenda="Faturamento, produção, comissões e margem por dentista"
                      colunas={colunas}
                      linhas={linhas}
                      chave={(l) => l.id}
                      total={{
                        ...dados.totais,
                        id: 'total',
                        nome: 'Total',
                        ativo: true,
                        participacao: null,
                        tipo: 'total',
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

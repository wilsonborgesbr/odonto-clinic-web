import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { DetalheDentistaModal } from '../../components/comissoes/DetalheDentistaModal';
import { AbasComissoes } from '../../components/comissoes/PartesComissao';
import { MenuExportar } from '../../components/produtividade/MenuExportar';
import { nomeDaClinica, useExportacao } from '../../components/produtividade/useExportacao';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { EsqueletoRelatorio, EstadoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { FiltrosRelatorio } from '../../components/relatorios/FiltrosRelatorio';
import { IndicadorRelatorio } from '../../components/relatorios/IndicadorRelatorio';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { useFiltrosRelatorio } from '../../hooks/useFiltrosRelatorio';
import { somarReais } from '../../lib/dinheiro';
import { NOMES_FORMATO } from '../../lib/exportacao';
import {
  DESCRICAO_COMISSOES,
  NOME_BASE,
  SEM_DENTISTA,
  TITULO_COMISSOES,
  comissoesVazio,
  montarRelatorioComissoes,
  resumoRemuneracao,
  textoSemDentista,
} from '../../lib/relatorioComissoes';
import {
  inteiro,
  lerErroRelatorio,
  moeda,
  nomeArquivoRelatorio,
  rotuloPeriodo,
  type AtalhoPeriodo,
} from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import { useApuracaoComissoes } from '../../services/comissaoService';
import type { ApuracaoDentistaComissao, RelatorioComissoesDTO } from '../../types';

const ATALHOS: AtalhoPeriodo[] = ['MES_ATUAL', 'MES_PASSADO', 'ULTIMOS_3_MESES', 'ANO_ATUAL', 'PERSONALIZADO'];


/** Linha da tabela; a de total leva a marca. */
type LinhaTabela = ApuracaoDentistaComissao & { total?: boolean };

/** Lançamentos sem dentista: ficam fora das comissões e pedem revisão manual (nada é atribuído sozinho). */
const AvisoSemDentista = ({ dados, mascarado }: { dados: RelatorioComissoesDTO; mascarado: boolean }) => (
  <div
    role="note"
    className="flex items-start gap-2.5 rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft/60 px-3.5 py-3 text-sm text-bokka-ink-2"
  >
    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-bokka-warning-ink" strokeWidth={2} aria-hidden="true" />
    <div className="min-w-0 text-pretty">
      <p className="font-semibold text-bokka-ink">{SEM_DENTISTA}</p>
      <p className="mt-0.5">
        {textoSemDentista(dados.semDentista.itens)} Valor base: {moeda(dados.semDentista.valorBase, mascarado)}. Os
        registros antigos não recebem dentista automaticamente. Se algum deles for de um dentista parceiro, informe o
        dentista na conta a receber ou no procedimento.
      </p>
    </div>
  </div>
);

export const ComissoesPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { visible, toggleVisible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const plano = usePlanoRelatorios();
  const filtros = useFiltrosRelatorio({ atalhos: ATALHOS, comparacoes: [], granularidade: 'DIA' });
  const liberado = plano.conhecido && !plano.foraDoPlano;
  const dentistaAberto = filtros.ler('dentista');

  const params = useMemo(
    () => ({ de: filtros.periodo?.de ?? '', ate: filtros.periodo?.ate ?? '' }),
    [filtros.periodo?.de, filtros.periodo?.ate],
  );
  const consulta = useApuracaoComissoes(params, liberado && filtros.valido);
  const dados = consulta.data;
  const erro = consulta.isError ? lerErroRelatorio(consulta.error) : null;
  const vazio = !!dados && comissoesVazio(dados);
  const aberto = dados?.dentistas.find((d) => d.dentistaId === dentistaAberto) ?? null;
  // Chave do modal: nova a cada abertura (zera etapa e erro, também ao voltar e avançar no histórico) e a mesma ao
  // fechar, para a animação de saída
  const [abertoAntes, setAbertoAntes] = useState(dentistaAberto);
  const [chaveModal, setChaveModal] = useState(0);
  if (dentistaAberto !== abertoAntes) {
    setAbertoAntes(dentistaAberto);
    if (dentistaAberto) setChaveModal((c) => c + 1);
  }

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
        contexto={dados ? `Comissões · ${rotuloPeriodo(dados.periodo)}` : 'Comissões'}
        bloqueado={mascarado}
        gerando={gerando}
        indisponivel={motivoIndisponivel}
        onExportar={(formato) => {
          if (!dados) return;
          void exportar({
            formato,
            financeiro: true,
            descricao: 'das comissões',
            montarRelatorio: () => montarRelatorioComissoes(dados, nomeDaClinica(user)),
            nomeArquivo: (ext) => nomeArquivoRelatorio('comissoes', dados.periodo, ext),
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
      id: 'dentista',
      titulo: 'Dentista',
      render: (l) =>
        l.total ? (
          'Total'
        ) : (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            {l.nome}
            {!l.ativo && <Badge tone="neutral">Inativo</Badge>}
          </span>
        ),
    },
    {
      id: 'modelo',
      titulo: 'Modelo de comissão',
      render: (l) => (l.total ? '' : resumoRemuneracao(l.modeloRemuneracao, l.percentualPadrao, l.valorDiaria, mascarado)),
    },
    { id: 'gerada', titulo: 'Comissão gerada', numerica: true, render: (l) => moeda(l.comissaoGerada, mascarado) },
    { id: 'diarias', titulo: 'Diárias', numerica: true, render: (l) => moeda(l.diarias, mascarado) },
    {
      id: 'fechada',
      titulo: 'Já fechado',
      numerica: true,
      render: (l) => moeda(somarReais([l.jaFechada, l.diariasJaFechadas]), mascarado),
    },
    { id: 'afechar', titulo: 'A fechar', numerica: true, render: (l) => moeda(somarReais([l.aFechar, l.diariasAFechar]), mascarado) },
    {
      id: 'ajustes',
      titulo: 'Ajustes pendentes',
      numerica: true,
      render: (l) => (
        <span className={cn(l.ajustesPendentes < 0 && 'font-semibold text-bokka-danger-ink')}>
          {moeda(l.ajustesPendentes, mascarado)}
        </span>
      ),
    },
    {
      id: 'total',
      titulo: 'Total a fechar',
      numerica: true,
      render: (l) => (
        <span className={cn(l.totalAFechar < 0 && 'font-semibold text-bokka-danger-ink')}>
          {moeda(l.totalAFechar, mascarado)}
        </span>
      ),
    },
    {
      id: 'acao',
      titulo: 'Ações',
      numerica: true,
      render: (l) =>
        l.total ? null : (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => filtros.gravar({ dentista: l.dentistaId })}
            aria-label={`Ver itens e fechar as comissões de ${l.nome}`}
          >
            Ver e fechar
          </Button>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <CabecalhoRelatorio titulo={TITULO_COMISSOES} descricao={DESCRICAO_COMISSOES} acoes={acoes} />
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
            errosServidor={erro?.tipo === 'validacao' ? erro.campos : undefined}
          />

          <NotaRelatorio>
            <strong className="font-semibold text-bokka-ink">
              {dados ? `Base de cálculo: ${NOME_BASE[dados.base].toLowerCase()}.` : 'Comissão calculada item a item.'}
            </strong>{' '}
            Cada recebimento (ou procedimento concluído, na base produzido) gera a comissão pelo percentual do dentista, e
            cada diária de atendimento lançada entra pelo próprio valor. Fechar congela os itens; um estorno ou contestação depois do fechamento vira ajuste no próximo fechamento,
            sem alterar o fechamento passado. Os ajustes pendentes valem para qualquer período. A base, o modelo de comissão
            e os valores de cada dentista ficam em{' '}
            <Link to="/relatorios/comissoes/configuracao" className="font-medium text-bokka-link underline-offset-2 hover:underline">
              Configuração
            </Link>
            .
          </NotaRelatorio>

          <EstadoRelatorio
            consulta={consulta}
            filtrosInvalidos={!filtros.valido}
            vazio={vazio}
            tituloVazio="Nenhuma comissão neste período"
            textoVazio="Os recebimentos de contas com dentista vinculado e as diárias de atendimento aparecem aqui. Escolha outro período ou vincule o dentista nas contas e nos procedimentos."
          >
            {dados && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <IndicadorRelatorio
                    rotulo="Total gerado"
                    valor={moeda(somarReais([dados.totais.comissaoGerada, dados.totais.diarias]), mascarado)}
                    apoio={`${moeda(dados.totais.comissaoGerada, mascarado)} de comissão e ${moeda(dados.totais.diarias, mascarado)} de diárias.`}
                  />
                  <IndicadorRelatorio
                    rotulo="Já fechado"
                    valor={moeda(somarReais([dados.totais.jaFechada, dados.totais.diariasJaFechadas]), mascarado)}
                    apoio="Em fechamentos fechados ou pagos."
                  />
                  <IndicadorRelatorio
                    rotulo="Ajustes pendentes"
                    valor={moeda(dados.totais.ajustesPendentes, mascarado)}
                    negativo={dados.totais.ajustesPendentes < 0}
                    apoio="Estornos e mudanças depois de fechar."
                  />
                  <IndicadorRelatorio
                    rotulo="Total a fechar"
                    valor={moeda(dados.totais.totalAFechar, mascarado)}
                    negativo={dados.totais.totalAFechar < 0}
                    apoio={`${moeda(somarReais([dados.totais.aFechar, dados.totais.diariasAFechar]), mascarado)} do período mais os ajustes.`}
                  />
                </div>

                {dados.semDentista.itens > 0 && <AvisoSemDentista dados={dados} mascarado={mascarado} />}

                <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
                  <h2 className="text-base font-semibold text-bokka-ink">Por dentista</h2>
                  <p className="mt-0.5 text-xs text-bokka-ink-3">
                    {rotuloPeriodo(dados.periodo)} · {inteiro(dados.dentistas.length)}{' '}
                    {dados.dentistas.length === 1 ? 'dentista' : 'dentistas'}
                  </p>
                  <div className="mt-4">
                    {dados.dentistas.length === 0 ? (
                      <p className="py-6 text-center text-sm text-bokka-ink-3">
                        Nenhum dentista com comissão neste período.
                      </p>
                    ) : (
                      <TabelaRelatorio<LinhaTabela>
                        legenda="Comissões por dentista no período"
                        colunas={colunas}
                        linhas={dados.dentistas}
                        chave={(l) => l.dentistaId}
                        total={{
                          ...dados.totais,
                          dentistaId: 'total',
                          nome: 'Total',
                          ativo: true,
                          percentualPadrao: null,
                          itensAFechar: 0,
                          semPercentual: 0,
                          modeloRemuneracao: 'NENHUM',
                          valorDiaria: null,
                          quantidadeDiariasAFechar: 0,
                          total: true,
                        }}
                      />
                    )}
                  </div>
                </Card>
              </>
            )}
          </EstadoRelatorio>

          {filtros.periodo && (
            <DetalheDentistaModal
              key={chaveModal}
              dentista={aberto}
              periodo={filtros.periodo}
              mascarado={mascarado}
              onClose={() => filtros.gravar({ dentista: null })}
              onFechado={(f) => navigate(`/relatorios/comissoes/fechamentos?fechamento=${f.id}`)}
            />
          )}
        </>
      )}

      <div className="sr-only" role="status" aria-live="polite">
        {gerando ? `Gerando arquivo ${NOMES_FORMATO[gerando]}.` : ''}
      </div>
    </div>
  );
};

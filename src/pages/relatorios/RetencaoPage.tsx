import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { MenuExportar } from '../../components/produtividade/MenuExportar';
import { nomeDaClinica, useExportacao } from '../../components/produtividade/useExportacao';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { EsqueletoRelatorio, EstadoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { FiltrosRelatorio, GrupoOpcoes } from '../../components/relatorios/FiltrosRelatorio';
import { IndicadorRelatorio } from '../../components/relatorios/IndicadorRelatorio';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Card } from '../../components/ui/Card';
import { Pagination } from '../../components/ui/Pagination';
import { bokkaToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { useFiltrosRelatorio } from '../../hooks/useFiltrosRelatorio';
import { NOMES_FORMATO, type FormatoExportacao } from '../../lib/exportacao';
import { dataBr } from '../../lib/produtividade';
import {
  ehMesesSemConsulta,
  montarRelatorioRetencao,
  nomeInativo,
  OPCOES_SEM_CONSULTA,
  retencaoVazia,
  textoMesesSemConsulta,
} from '../../lib/relatorioRetencao';
import {
  inteiro,
  lerErroRelatorio,
  nomeArquivoRelatorio,
  percentual,
  rotuloPeriodo,
  type AtalhoPeriodo,
} from '../../lib/relatorios';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import {
  relatorioKeys,
  relatorioService,
  useRelatorioRetencao,
  type ParamsRetencao,
} from '../../services/relatorioService';
import type { MesesSemConsulta, PacienteInativoRelatorio } from '../../types';

const ATALHOS: AtalhoPeriodo[] = ['MES_ATUAL', 'MES_PASSADO', 'ULTIMOS_3_MESES', 'ANO_ATUAL', 'PERSONALIZADO'];

const TITULO = 'Retenção de pacientes';
const DESCRICAO =
  'Quantos pacientes voltaram no período e quem está há meses sem consulta, para a recepção entrar em contato.';

const TAMANHO_PAGINA = 20;
/** Exportação: busca a lista inteira em páginas de 100, até este limite de pacientes. */
const TAMANHO_EXPORTACAO = 100;
const MAXIMO_PAGINAS_EXPORTACAO = 50;

const textoDias = (n: number) => `${inteiro(n)} ${n === 1 ? 'dia' : 'dias'}`;

export const RetencaoPage = () => {
  const { user } = useAuth();
  const plano = usePlanoRelatorios();
  const queryClient = useQueryClient();
  const filtros = useFiltrosRelatorio({ atalhos: ATALHOS, comparacoes: [] });
  const liberado = plano.conhecido && !plano.foraDoPlano;

  const brutoMeses = Number(filtros.ler('semConsulta'));
  const semConsultaHa: MesesSemConsulta = ehMesesSemConsulta(brutoMeses) ? brutoMeses : 6;
  const pagina = Math.max(0, Math.min(10_000, Number.parseInt(filtros.ler('pagina') ?? '0', 10) || 0));

  const params = useMemo<ParamsRetencao>(
    () => ({
      de: filtros.periodo?.de ?? '',
      ate: filtros.periodo?.ate ?? '',
      semConsultaHa,
      pagina,
      tamanho: TAMANHO_PAGINA,
    }),
    [filtros.periodo?.de, filtros.periodo?.ate, semConsultaHa, pagina],
  );
  const consulta = useRelatorioRetencao(params, liberado && filtros.valido);
  const dados = consulta.data;
  const erro = consulta.isError ? lerErroRelatorio(consulta.error) : null;
  const vazio = !!dados && retencaoVazia(dados);

  // ---- exportação: a lista inteira de inativos, não só a página da tela
  const { gerando, exportar } = useExportacao();
  const [preparando, setPreparando] = useState<FormatoExportacao | null>(null);
  const buscarTodos = async (): Promise<PacienteInativoRelatorio[]> => {
    const itens: PacienteInativoRelatorio[] = [];
    for (let p = 0; p < MAXIMO_PAGINAS_EXPORTACAO; p++) {
      const pedido: ParamsRetencao = { ...params, pagina: p, tamanho: TAMANHO_EXPORTACAO };
      const parte = await queryClient.fetchQuery({
        queryKey: relatorioKeys.retencao(pedido),
        queryFn: () => relatorioService.retencao(pedido),
        staleTime: 30_000,
      });
      itens.push(...parte.inativos.itens);
      if (p >= parte.inativos.totalPaginas - 1) break;
    }
    return itens;
  };

  const motivoIndisponivel = !dados
    ? 'Aguarde o carregamento para exportar.'
    : consulta.isError
      ? 'Não foi possível carregar o relatório.'
      : vazio
        ? 'Sem dados neste período para exportar.'
        : undefined;

  const acoes = liberado ? (
    <MenuExportar
      contexto={dados ? `Retenção · ${rotuloPeriodo(dados.periodo)}` : 'Retenção'}
      bloqueado={false}
      gerando={gerando ?? preparando}
      indisponivel={motivoIndisponivel}
      onExportar={(formato) => {
        if (!dados || preparando || gerando) return;
        setPreparando(formato);
        void buscarTodos()
          .then((itens) => {
            // Acima do teto da exportação, o arquivo sai com os primeiros pacientes e a pessoa fica sabendo
            if (itens.length < dados.inativos.totalItens) {
              bokkaToast.warning(
                `O arquivo traz os primeiros ${inteiro(itens.length)} de ${inteiro(dados.inativos.totalItens)} pacientes sem consulta.`,
                { duration: 10000 },
              );
            }
            return exportar({
              formato,
              financeiro: false,
              descricao: 'da retenção',
              montarRelatorio: () => montarRelatorioRetencao(dados, itens, nomeDaClinica(user)),
              nomeArquivo: (ext) => nomeArquivoRelatorio('retencao', dados.periodo, ext),
            });
          })
          .catch(() => bokkaToast.error('Não foi possível buscar a lista completa. Tente novamente.'))
          .finally(() => setPreparando(null));
      }}
      onMostrarValores={() => undefined}
    />
  ) : undefined;

  const colunas: ColunaTabela<PacienteInativoRelatorio>[] = [
    {
      id: 'paciente',
      titulo: 'Paciente',
      // Quem abre este relatório tem PACIENTES: o nome leva à ficha, onde estão o telefone e a agenda
      render: (p) =>
        p.pacienteNome ? (
          <Link to={`/pacientes/${p.pacienteId}`} className="font-medium text-bokka-link underline-offset-2 hover:underline">
            {p.pacienteNome}
          </Link>
        ) : (
          <span className="italic text-bokka-ink-3">{nomeInativo(p)}</span>
        ),
    },
    { id: 'ultima', titulo: 'Última consulta', render: (p) => dataBr(p.ultimaConsulta) },
    { id: 'dias', titulo: 'Sem consulta há', numerica: true, render: (p) => textoDias(p.diasSemConsulta) },
    { id: 'consultas', titulo: 'Consultas realizadas', numerica: true, render: (p) => inteiro(p.consultasRealizadas) },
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
          >
            <GrupoOpcoes<string>
              legenda="Sem consulta há"
              opcoes={OPCOES_SEM_CONSULTA.map((m) => ({ valor: String(m), rotulo: textoMesesSemConsulta(m) }))}
              valor={String(semConsultaHa)}
              onValor={(v) => filtros.gravar({ semConsulta: v === '6' ? null : v, pagina: null })}
            />
          </FiltrosRelatorio>

          <NotaRelatorio>
            <strong className="font-semibold text-bokka-ink">O retorno conta dentro do período;</strong> a lista de
            pacientes sem consulta, não. Ela mostra quem teve a última consulta realizada antes do prazo escolhido e não
            tem nada marcado na agenda, qualquer que seja o período. Pacientes inativados ficam de fora.
          </NotaRelatorio>

          <EstadoRelatorio
            consulta={consulta}
            filtrosInvalidos={!filtros.valido}
            vazio={vazio}
            tituloVazio="Nenhuma consulta realizada e nenhum paciente sem retorno"
            textoVazio="As consultas marcadas como realizadas na agenda aparecem aqui. Escolha outro período."
          >
            {dados && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <IndicadorRelatorio
                    rotulo="Pacientes atendidos"
                    valor={inteiro(dados.totais.pacientesAtendidos)}
                    apoio="Com ao menos uma consulta realizada no período."
                  />
                  <IndicadorRelatorio rotulo="Consultas realizadas" valor={inteiro(dados.totais.consultasRealizadas)} />
                  <IndicadorRelatorio
                    rotulo="Pacientes que voltaram"
                    valor={inteiro(dados.totais.pacientesComRetorno)}
                    apoio="Com duas ou mais consultas no período."
                  />
                  <IndicadorRelatorio
                    rotulo="Taxa de retorno"
                    valor={percentual(dados.totais.taxaRetorno)}
                    apoio={
                      dados.totais.taxaRetorno == null
                        ? 'Nenhum paciente atendido no período.'
                        : 'Pacientes que voltaram sobre os atendidos.'
                    }
                  />
                </div>

                <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
                  <h2 className="text-base font-semibold text-bokka-ink">
                    Pacientes sem consulta{' '}
                    <span className="font-normal text-bokka-ink-3">({inteiro(dados.inativos.totalItens)})</span>
                  </h2>
                  <p className="mt-0.5 text-pretty text-xs text-bokka-ink-3">
                    Última consulta antes de {dataBr(dados.semConsultaDesde)} e nada marcado na agenda. Quem passou do
                    prazo há menos tempo aparece primeiro. Abra a ficha para ver o contato e marcar o retorno.
                  </p>
                  <div className="mt-4">
                    {dados.inativos.itens.length === 0 ? (
                      <p className="py-6 text-center text-sm text-bokka-ink-3">
                        {dados.inativos.totalItens === 0
                          ? `Nenhum paciente está há ${semConsultaHa === 12 ? 'mais de 12 meses' : 'mais de 6 meses'} sem consulta.`
                          : 'Nenhum paciente nesta página.'}
                      </p>
                    ) : (
                      <TabelaRelatorio
                        legenda="Pacientes sem consulta"
                        colunas={colunas}
                        linhas={dados.inativos.itens}
                        chave={(p) => p.pacienteId}
                      />
                    )}
                    {dados.inativos.totalPaginas > 1 && (
                      <Pagination
                        page={dados.inativos.pagina}
                        totalPages={dados.inativos.totalPaginas}
                        totalItems={dados.inativos.totalItens}
                        onPageChange={(p) => filtros.gravar({ pagina: p > 0 ? String(p) : null })}
                        loading={consulta.isFetching}
                        itemName="pacientes"
                        className="mt-3 px-0"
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
        {gerando ? `Gerando arquivo ${NOMES_FORMATO[gerando]}.` : preparando ? 'Buscando a lista completa.' : ''}
      </div>
    </div>
  );
};

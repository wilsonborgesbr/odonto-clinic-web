import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { MenuExportar } from '../../components/produtividade/MenuExportar';
import { nomeDaClinica, useExportacao } from '../../components/produtividade/useExportacao';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { EsqueletoRelatorio, EstadoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { GrupoOpcoes } from '../../components/relatorios/FiltrosRelatorio';
import { IndicadorRelatorio } from '../../components/relatorios/IndicadorRelatorio';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { bokkaToast } from '../../components/ui/Toast';
import { Input } from '../../components/ui/Field';
import { Pagination } from '../../components/ui/Pagination';
import { useAuth } from '../../context/AuthContext';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { NOMES_FORMATO, type FormatoExportacao } from '../../lib/exportacao';
import { hojeBrasilIso } from '../../lib/fusoBrasil';
import {
  dataCurta,
  ehFiltroFaixa,
  FAIXAS_ATRASO,
  inadimplenciaResumida,
  inadimplenciaVazia,
  montarRelatorioInadimplencia,
  NOME_FAIXA,
  NOME_FILTRO_FAIXA,
  nomePaciente,
  textoDias,
  textoParcela,
} from '../../lib/relatorioInadimplencia';
import { dataIsoValida, inteiro, lerErroRelatorio, moeda, percentual } from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import {
  relatorioKeys,
  relatorioService,
  useRelatorioInadimplencia,
  type ParamsInadimplencia,
} from '../../services/relatorioService';
import type { FiltroFaixaAtraso, RelatorioInadimplenciaDTO, TituloEmAtraso } from '../../types';

const TITULO = 'Inadimplência';
const DESCRICAO = 'Contas a receber vencidas e não pagas, com o tempo de atraso e o saldo de cada uma.';

const TAMANHO_PAGINA = 20;
/** Exportação: busca a lista inteira em páginas de 100, até este limite de contas. */
const TAMANHO_EXPORTACAO = 100;
const MAXIMO_PAGINAS_EXPORTACAO = 50;
const EH_DATA = /^\d{4}-\d{2}-\d{2}$/;

type ModoCorte = 'HOJE' | 'DATA';

// ---------------------------------------------------------------- faixas de atraso

const Faixas = ({
  dados,
  mascarado,
  faixa,
  onFaixa,
}: {
  dados: RelatorioInadimplenciaDTO;
  mascarado: boolean;
  faixa: FiltroFaixaAtraso;
  onFaixa: (f: FiltroFaixaAtraso) => void;
}) => {
  const total = dados.totais.valorEmAtraso;
  return (
    <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
      <h2 className="text-base font-semibold text-bokka-ink">Por tempo de atraso</h2>
      <p className="mt-0.5 text-xs text-bokka-ink-3">Toque em uma faixa para ver só as contas dela na lista.</p>
      <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {FAIXAS_ATRASO.map((f) => {
          const item = dados.faixas?.find((x) => x.faixa === f);
          const valor = item?.valor ?? 0;
          const titulos = item?.titulos ?? 0;
          const fatia = total > 0 ? (valor / total) * 100 : 0;
          const ativa = faixa === f;
          return (
            <li key={f} className="min-w-0">
              <button
                type="button"
                aria-pressed={ativa}
                onClick={() => onFaixa(ativa ? 'TODAS' : f)}
                className={cn(
                  'w-full min-w-0 rounded-xl border p-3 text-left transition-colors',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bokka-focus',
                  ativa
                    ? 'border-bokka-primary bg-bokka-primary-soft'
                    : 'border-bokka-border bg-bokka-surface hover:bg-bokka-hover',
                )}
              >
                <span className="block text-xs font-medium text-bokka-ink-3">{NOME_FAIXA[f]}</span>
                <span className="mt-1 block truncate text-base font-semibold tabular-nums text-bokka-ink">
                  {moeda(valor, mascarado)}
                </span>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-bokka-surface-2" aria-hidden="true">
                  <span className="block h-full rounded-full bg-bokka-danger" style={{ width: `${Math.min(100, fatia)}%` }} />
                </span>
                <span className="mt-1.5 block text-xs text-bokka-ink-3">
                  {inteiro(titulos)} {titulos === 1 ? 'conta' : 'contas'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};

// ---------------------------------------------------------------- página

export const InadimplenciaPage = () => {
  const { user, hasPermissao } = useAuth();
  const { visible, toggleVisible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const plano = usePlanoRelatorios();
  // No plano sem relatórios avançados: total e lista; o filtro por faixa responderia 403
  const resumo = !!plano.foraDoPlano;
  const podeVerFicha = hasPermissao('PACIENTES');
  const queryClient = useQueryClient();
  const hoje = useMemo(() => hojeBrasilIso(), []);

  // Filtros na URL (corte, faixa e página). Aqui não há período: há data de corte. Texto vazio em "corte" mantém o
  // campo de data aberto enquanto a pessoa digita; só null apaga a chave.
  const [busca, setBusca] = useSearchParams();
  const gravar = useCallback(
    (valores: Record<string, string | null>) =>
      setBusca(
        (atual) => {
          const novo = new URLSearchParams(atual);
          for (const [k, v] of Object.entries(valores)) {
            if (v == null) novo.delete(k);
            else novo.set(k, v);
          }
          return novo;
        },
        { replace: true },
      ),
    [setBusca],
  );
  const corteBruto = busca.get('corte');
  const modoCorte: ModoCorte = corteBruto != null ? 'DATA' : 'HOJE';
  const corteCampo = corteBruto ?? '';
  const brutoFaixa = resumo ? null : busca.get('faixa');
  const faixa: FiltroFaixaAtraso = ehFiltroFaixa(brutoFaixa) ? brutoFaixa : 'TODAS';
  const pagina = Math.max(0, Math.min(10_000, Number.parseInt(busca.get('pagina') ?? '0', 10) || 0));

  const erroCorte =
    modoCorte === 'HOJE'
      ? null
      : !EH_DATA.test(corteCampo)
        ? 'Informe a data de corte.'
        : !dataIsoValida(corteCampo)
          ? 'Data inválida. Use o formato AAAA-MM-DD.'
          : corteCampo > hoje
            ? 'A data de corte não pode ser depois de hoje.'
            : null;

  const params: ParamsInadimplencia = useMemo(
    () => ({
      ...(modoCorte === 'DATA' && EH_DATA.test(corteCampo) ? { ate: corteCampo } : {}),
      ...(faixa !== 'TODAS' ? { faixa } : {}),
      pagina,
      tamanho: TAMANHO_PAGINA,
    }),
    [modoCorte, corteCampo, faixa, pagina],
  );
  const consulta = useRelatorioInadimplencia(params, plano.conhecido && !erroCorte);
  const dados = consulta.data;
  const erro = consulta.isError ? lerErroRelatorio(consulta.error) : null;
  const vazio = !!dados && inadimplenciaVazia(dados);
  const resumido = dados ? inadimplenciaResumida(dados) : resumo;

  // ---- exportação: a lista inteira, não só a página da tela
  const { gerando, exportar } = useExportacao();
  const [preparando, setPreparando] = useState<FormatoExportacao | null>(null);
  const buscarTodos = async (): Promise<TituloEmAtraso[]> => {
    const itens: TituloEmAtraso[] = [];
    for (let p = 0; p < MAXIMO_PAGINAS_EXPORTACAO; p++) {
      const pedido: ParamsInadimplencia = { ...params, pagina: p, tamanho: TAMANHO_EXPORTACAO };
      const parte = await queryClient.fetchQuery({
        queryKey: relatorioKeys.inadimplencia(pedido),
        queryFn: () => relatorioService.inadimplencia(pedido),
        staleTime: 30_000,
      });
      itens.push(...parte.titulos.itens);
      if (p >= parte.titulos.totalPaginas - 1) break;
    }
    return itens;
  };

  const motivoIndisponivel = !dados
    ? 'Aguarde o carregamento para exportar.'
    : consulta.isError
      ? 'Não foi possível carregar o relatório.'
      : vazio || dados.titulos.totalItens === 0
        ? 'Sem contas em atraso para exportar.'
        : undefined;

  const acoes = plano.conhecido ? (
    <>
      <VisibilityToggle className="m-0 h-9 w-9 rounded-full border border-bokka-border-strong bg-bokka-surface sm:h-8 sm:w-8 sm:rounded-lg" />
      <MenuExportar
        contexto={dados ? `Inadimplência · corte em ${dataCurta(dados.ate)}` : 'Inadimplência'}
        bloqueado={mascarado}
        gerando={gerando ?? preparando}
        indisponivel={motivoIndisponivel}
        onExportar={(formato) => {
          if (!dados || preparando || gerando) return;
          setPreparando(formato);
          void buscarTodos()
            .then((itens) => {
              // Acima do teto da exportação, o arquivo sai com as primeiras contas e a pessoa fica sabendo
              if (itens.length < dados.titulos.totalItens) {
                bokkaToast.warning(
                  `O arquivo traz as primeiras ${inteiro(itens.length)} de ${inteiro(dados.titulos.totalItens)} contas em atraso. ${resumido ? 'Use outra data de corte' : 'Use o filtro de faixa ou outra data de corte'} para exportar o restante.`,
                  { duration: 10000 },
                );
              }
              return exportar({
                formato,
                financeiro: true,
                descricao: 'da inadimplência',
                montarRelatorio: () => montarRelatorioInadimplencia(dados, itens, nomeDaClinica(user)),
                nomeArquivo: (ext) => `bokka-inadimplencia-ate-${dados.ate}.${ext}`,
              });
            })
            .catch(() => bokkaToast.error('Não foi possível buscar a lista completa. Tente novamente.'))
            .finally(() => setPreparando(null));
        }}
        onMostrarValores={() => {
          if (!visible) toggleVisible();
        }}
      />
    </>
  ) : undefined;

  const trocarFaixa = (f: FiltroFaixaAtraso) => gravar({ faixa: f === 'TODAS' ? null : f, pagina: null });

  const colunas: ColunaTabela<TituloEmAtraso>[] = [
    {
      id: 'paciente',
      titulo: 'Paciente',
      render: (t) =>
        podeVerFicha && t.pacienteId && t.pacienteNome ? (
          <Link
            to={`/pacientes/${t.pacienteId}`}
            className="font-medium text-bokka-link underline-offset-2 hover:underline"
          >
            {t.pacienteNome}
          </Link>
        ) : (
          <span className={cn(!t.pacienteNome && 'italic text-bokka-ink-3')}>{nomePaciente(t)}</span>
        ),
    },
    { id: 'parcela', titulo: 'Parcela', render: (t) => textoParcela(t) },
    { id: 'vencimento', titulo: 'Vencimento', render: (t) => dataCurta(t.dataVencimento) },
    { id: 'dias', titulo: 'Atraso', numerica: true, render: (t) => textoDias(t.diasAtraso) },
    // A faixa fica no cartão e no filtro (e na exportação): na tabela, os dias de atraso já dizem o mesmo
    { id: 'total', titulo: 'Valor total', numerica: true, render: (t) => moeda(t.valorTotal, mascarado) },
    { id: 'pago', titulo: 'Pago', numerica: true, render: (t) => moeda(t.valorPago, mascarado) },
    {
      id: 'saldo',
      titulo: 'Saldo em atraso',
      numerica: true,
      render: (t) => <span className="font-semibold text-bokka-ink">{moeda(t.saldo, mascarado)}</span>,
    },
  ];

  const taxa = dados?.taxa;

  return (
    <div className="space-y-5">
      <CabecalhoRelatorio titulo={TITULO} descricao={DESCRICAO} acoes={acoes} />

      {!plano.conhecido ? (
        <EsqueletoRelatorio />
      ) : (
        <>
          <section
            aria-label="Filtros do relatório"
            className="min-w-0 rounded-2xl border border-bokka-border bg-bokka-surface p-4 shadow-sm lg:p-5"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-start lg:gap-x-8">
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
                <GrupoOpcoes<ModoCorte>
                  legenda="Data de corte"
                  opcoes={[
                    { valor: 'HOJE', rotulo: 'Hoje' },
                    { valor: 'DATA', rotulo: 'Outra data' },
                  ]}
                  valor={modoCorte}
                  onValor={(m) => gravar({ corte: m === 'HOJE' ? null : (corteBruto ?? hoje), pagina: null })}
                />
                {modoCorte === 'DATA' && (
                  <Input
                    type="date"
                    label="Vencidas até"
                    containerClassName="sm:w-48"
                    max={hoje}
                    value={corteCampo}
                    onChange={(e) => gravar({ corte: e.target.value, pagina: null })}
                    error={erroCorte ?? (erro?.tipo === 'validacao' ? erro.campos.ate : undefined)}
                  />
                )}
              </div>
              {!resumo && (
                <GrupoOpcoes<FiltroFaixaAtraso>
                  legenda="Faixa de atraso na lista"
                  opcoes={(['TODAS', ...FAIXAS_ATRASO] as FiltroFaixaAtraso[]).map((f) => ({
                    valor: f,
                    rotulo: NOME_FILTRO_FAIXA[f],
                  }))}
                  valor={faixa}
                  onValor={trocarFaixa}
                />
              )}
            </div>
          </section>

          {resumo && (
            <AvisoForaDoPlano
              compacto
              mensagem="No seu plano, a inadimplência mostra o total em atraso e a lista de contas. A divisão por tempo de atraso, a taxa de inadimplência e o filtro por faixa fazem parte do plano Pro."
            />
          )}

          <NotaRelatorio>
            <strong className="font-semibold text-bokka-ink">A data de corte não reconstrói o passado.</strong> O
            sistema guarda só a situação atual de cada conta: com uma data antiga, uma conta paga depois dela não aparece
            como em atraso. Os dias de atraso são sempre contados até hoje, e a conta que vence hoje ainda não está em
            atraso.
          </NotaRelatorio>

          <EstadoRelatorio
            consulta={consulta}
            filtrosInvalidos={!!erroCorte}
            vazio={vazio}
            indicadores={resumido ? 3 : 4}
            tituloVazio="Nenhuma conta em atraso"
            textoVazio="Contas a receber vencidas e não pagas até a data de corte aparecem aqui."
          >
            {dados && (
              <>
                <div className={resumido ? 'grid grid-cols-2 gap-3 lg:grid-cols-3' : 'grid grid-cols-2 gap-3 lg:grid-cols-4'}>
                  <IndicadorRelatorio
                    rotulo="Valor em atraso"
                    valor={moeda(dados.totais.valorEmAtraso, mascarado)}
                    apoio={dados.ate === dados.hoje ? 'Vencido até ontem e não pago.' : `Vencido até ${dataCurta(dados.ate)}.`}
                  />
                  <IndicadorRelatorio rotulo="Contas em atraso" valor={inteiro(dados.totais.titulos)} />
                  <IndicadorRelatorio rotulo="Pacientes" valor={inteiro(dados.totais.pacientes)} apoio="Pacientes diferentes com conta em atraso." />
                  {!resumido && (
                    <IndicadorRelatorio
                      rotulo="Taxa de inadimplência"
                      valor={percentual(taxa?.percentual)}
                      apoio={
                        // O total vencido usa o mesmo critério do valor em atraso: antes de hoje e até a data de corte
                        taxa?.percentual == null
                          ? `Nenhuma conta venceu ${dados.ate === dados.hoje ? 'até ontem' : `até ${dataCurta(dados.ate)}`}.`
                          : `Sobre ${moeda(taxa.valorVencido, mascarado)} vencidos ${dados.ate === dados.hoje ? 'até ontem' : `até ${dataCurta(dados.ate)}`}, pagos ou não.`
                      }
                    />
                  )}
                </div>

                {!resumido && dados.faixas && (
                  <Faixas dados={dados} mascarado={mascarado} faixa={faixa} onFaixa={trocarFaixa} />
                )}

                <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
                  <h2 className="text-base font-semibold text-bokka-ink">Contas em atraso</h2>
                  <p className="mt-0.5 text-xs text-bokka-ink-3">
                    Da que venceu primeiro para a mais recente
                    {faixa !== 'TODAS' ? ` · só ${NOME_FILTRO_FAIXA[faixa].toLowerCase()} de atraso` : ''}
                  </p>
                  <div className="mt-4">
                    {dados.titulos.itens.length === 0 ? (
                      <p className="py-6 text-center text-sm text-bokka-ink-3">
                        {faixa !== 'TODAS' ? 'Nenhuma conta nesta faixa de atraso.' : 'Nenhuma conta nesta página.'}
                      </p>
                    ) : (
                      <TabelaRelatorio
                        legenda="Contas em atraso"
                        colunas={colunas}
                        linhas={dados.titulos.itens}
                        chave={(t) => t.contaId}
                      />
                    )}
                    {dados.titulos.totalPaginas > 1 && (
                      <Pagination
                        page={dados.titulos.pagina}
                        totalPages={dados.titulos.totalPaginas}
                        totalItems={dados.titulos.totalItens}
                        onPageChange={(p) => gravar({ pagina: p > 0 ? String(p) : null })}
                        loading={consulta.isFetching}
                        itemName="contas"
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

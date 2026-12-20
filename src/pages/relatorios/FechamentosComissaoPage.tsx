import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileBarChart } from 'lucide-react';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { FechamentoModal, SeloStatusFechamento } from '../../components/comissoes/FechamentoModal';
import { AbasComissoes } from '../../components/comissoes/PartesComissao';
import { PainelEstado } from '../../components/produtividade/PainelEstado';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { AreaEstado, EsqueletoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Button } from '../../components/ui/Button';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { Select } from '../../components/ui/Field';
import { Pagination } from '../../components/ui/Pagination';
import { SkeletonTableRows } from '../../components/ui/Skeleton';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import {
  DESCRICAO_COMISSOES,
  NOME_BASE,
  NOME_STATUS_FECHAMENTO,
  TITULO_COMISSOES,
  textoDoErro,
} from '../../lib/relatorioComissoes';
import { dataBr } from '../../lib/produtividade';
import { moeda, rotuloPeriodo } from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import { useConfiguracaoComissao, useFechamentosComissao } from '../../services/comissaoService';
import type { FechamentoComissaoDTO, StatusFechamentoComissao } from '../../types';

const TAMANHO = 20;

const STATUS: StatusFechamentoComissao[] = ['FECHADO', 'PAGO', 'CANCELADO'];
const ehStatus = (v: string | null): v is StatusFechamentoComissao => STATUS.some((s) => s === v);

/** Fechamentos de comissão, do mais recente para o mais antigo, com filtro por dentista e por situação. */
export const FechamentosComissaoPage = () => {
  const [params, setParams] = useSearchParams();
  const { visible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const plano = usePlanoRelatorios();
  const liberado = plano.conhecido && !plano.foraDoPlano;

  const dentistaId = params.get('dentista') ?? '';
  const brutoStatus = params.get('status');
  const status = ehStatus(brutoStatus) ? brutoStatus : undefined;
  const pagina = Math.max(0, Math.min(10_000, Number.parseInt(params.get('pagina') ?? '0', 10) || 0));
  const aberto = params.get('fechamento');
  // Chave do modal: nova a cada abertura (zera etapa, erro e data, também ao voltar e avançar no histórico) e a mesma
  // ao fechar, para a animação de saída
  const [abertoAntes, setAbertoAntes] = useState(aberto);
  const [chaveModal, setChaveModal] = useState(0);
  if (aberto !== abertoAntes) {
    setAbertoAntes(aberto);
    if (aberto) setChaveModal((c) => c + 1);
  }

  const gravar = (valores: Record<string, string | null>) =>
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual);
        for (const [k, v] of Object.entries(valores)) {
          if (v == null || v === '') novo.delete(k);
          else novo.set(k, v);
        }
        return novo;
      },
      { replace: true },
    );

  const pedido = useMemo(
    () => ({ dentistaId: dentistaId || undefined, status, pagina, tamanho: TAMANHO }),
    [dentistaId, status, pagina],
  );
  const consulta = useFechamentosComissao(pedido, liberado);
  const config = useConfiguracaoComissao(liberado);
  const dados = consulta.data;
  const totalPaginas = dados ? Math.max(1, Math.ceil(dados.total / TAMANHO)) : 1;
  const filtrado = !!dentistaId || !!status;

  const opcoesDentista = [
    { value: '', label: 'Todos os dentistas' },
    ...(config.data?.dentistas ?? []).map((d) => ({
      value: d.dentistaId,
      label: d.ativo ? d.nome : `${d.nome} (inativo)`,
    })),
  ];
  const opcoesStatus = [
    { value: '', label: 'Todas as situações' },
    ...STATUS.map((s) => ({ value: s, label: NOME_STATUS_FECHAMENTO[s] })),
  ];

  const colunas: ColunaTabela<FechamentoComissaoDTO>[] = [
    { id: 'dentista', titulo: 'Dentista', render: (f) => f.dentistaNome },
    {
      id: 'periodo',
      titulo: 'Período',
      render: (f) => rotuloPeriodo({ de: f.periodoInicio, ate: f.periodoFim }),
    },
    { id: 'base', titulo: 'Base', render: (f) => NOME_BASE[f.base] },
    {
      id: 'ajustes',
      titulo: 'Ajustes',
      numerica: true,
      render: (f) => (
        <span className={cn(f.valorAjustes < 0 && 'text-bokka-danger-ink')}>{moeda(f.valorAjustes, mascarado)}</span>
      ),
    },
    { id: 'final', titulo: 'Valor final', numerica: true, render: (f) => moeda(f.valorFinal, mascarado) },
    { id: 'situacao', titulo: 'Situação', render: (f) => <SeloStatusFechamento status={f.status} /> },
    {
      id: 'data',
      titulo: 'Fechado em',
      numerica: true,
      render: (f) => dataBr(f.fechadoEm.slice(0, 10)),
    },
    {
      id: 'acao',
      titulo: 'Ações',
      numerica: true,
      render: (f) => (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => gravar({ fechamento: f.id })}
          aria-label={`Abrir o fechamento de ${f.dentistaNome}`}
        >
          {f.status === 'FECHADO' ? 'Abrir e pagar' : 'Abrir'}
        </Button>
      ),
    },
  ];

  const acoes = liberado ? (
    <VisibilityToggle className="m-0 h-9 w-9 rounded-full border border-bokka-border-strong bg-bokka-surface sm:h-8 sm:w-8 sm:rounded-lg" />
  ) : undefined;

  return (
    <div className="space-y-5">
      <CabecalhoRelatorio titulo={TITULO_COMISSOES} descricao={DESCRICAO_COMISSOES} acoes={acoes} />
      <AbasComissoes />

      {!plano.conhecido ? (
        <EsqueletoRelatorio />
      ) : plano.foraDoPlano ? (
        <AvisoForaDoPlano mensagem={plano.foraDoPlano} />
      ) : (
        <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-bokka-ink">Fechamentos</h2>
              <p className="mt-0.5 text-xs text-bokka-ink-3">
                {dados ? `${dados.total} ${dados.total === 1 ? 'fechamento' : 'fechamentos'}` : 'Do mais recente para o mais antigo'}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 md:w-[28rem]">
              <Select
                label="Dentista"
                value={dentistaId}
                onChange={(e) => gravar({ dentista: e.target.value, pagina: null })}
                options={opcoesDentista}
              />
              <Select
                label="Situação"
                value={status ?? ''}
                onChange={(e) => gravar({ status: e.target.value, pagina: null })}
                options={opcoesStatus}
              />
            </div>
          </div>

          <div className="mt-4">
            {consulta.isError ? (
              <AreaEstado>
                <PainelEstado
                  alerta
                  icone={<FileBarChart className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
                  titulo="Não foi possível carregar os fechamentos."
                  texto={textoDoErro(consulta.error)}
                >
                  <Button variant="secondary" size="sm" onClick={() => void consulta.refetch()} loading={consulta.isFetching}>
                    Tentar novamente
                  </Button>
                </PainelEstado>
              </AreaEstado>
            ) : !dados ? (
              <SkeletonTableRows rows={5} className="-mx-4" />
            ) : dados.itens.length === 0 ? (
              <p className="py-8 text-center text-sm text-bokka-ink-3">
                {filtrado
                  ? 'Nenhum fechamento com estes filtros.'
                  : 'Nenhum fechamento ainda. Feche a comissão de um dentista na aba Apuração.'}
              </p>
            ) : (
              <div
                aria-busy={consulta.isFetching && consulta.isPlaceholderData}
                className={cn(consulta.isFetching && consulta.isPlaceholderData && 'opacity-60')}
              >
                <TabelaRelatorio<FechamentoComissaoDTO>
                  legenda="Fechamentos de comissão"
                  colunas={colunas}
                  linhas={dados.itens}
                  chave={(f) => f.id}
                />
              </div>
            )}
            {dados && totalPaginas > 1 && (
              <Pagination
                page={dados.pagina}
                totalPages={totalPaginas}
                totalItems={dados.total}
                onPageChange={(p) => gravar({ pagina: p > 0 ? String(p) : null })}
                loading={consulta.isFetching}
                itemName="fechamentos"
                className="mt-3 px-0"
              />
            )}
          </div>
        </Card>
      )}

      {liberado && <FechamentoModal key={chaveModal} id={aberto} onClose={() => gravar({ fechamento: null })} />}
    </div>
  );
};

import { Link } from 'react-router-dom';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { MenuExportar } from '../../components/produtividade/MenuExportar';
import { nomeDaClinica, useExportacao } from '../../components/produtividade/useExportacao';
import { BarrasRelatorio } from '../../components/relatorios/BarrasRelatorio';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { EsqueletoRelatorio, EstadoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { IndicadorRelatorio } from '../../components/relatorios/IndicadorRelatorio';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import { TabelaRelatorio, type ColunaTabela } from '../../components/relatorios/TabelaRelatorio';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { NOMES_FORMATO } from '../../lib/exportacao';
import { dataBr } from '../../lib/produtividade';
import {
  estoqueVazio,
  montarRelatorioEstoque,
  NOME_CATEGORIA_ESTOQUE,
  NOME_FAIXA_VALIDADE,
  nomeCategoria,
  textoQuantidade,
  textoValidade,
} from '../../lib/relatorioEstoque';
import { fracaoDoMaior, inteiro, moeda, percentual } from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import { useRelatorioEstoque } from '../../services/relatorioService';
import type { ItemEstoqueRelatorio, RelatorioEstoqueDTO } from '../../types';

const TITULO = 'Estoque e validade';
const DESCRICAO =
  'Valor parado no estoque por categoria, itens abaixo do mínimo e materiais vencidos ou perto de vencer.';

const Distribuicao = ({ dados, mascarado }: { dados: RelatorioEstoqueDTO; mascarado: boolean }) => {
  const maiorCategoria = Math.max(0, ...dados.porCategoria.map((c) => c.valorImobilizado));
  const maiorFaixa = Math.max(0, ...dados.validade.map((f) => f.itens));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
        <h2 className="text-base font-semibold text-bokka-ink">Valor por categoria</h2>
        <p className="mt-0.5 text-xs text-bokka-ink-3">Quantidade atual vezes o valor de compra de cada item</p>
        <div className="mt-4">
          <BarrasRelatorio
            legenda="Valor imobilizado por categoria"
            itens={dados.porCategoria.map((c) => ({
              id: c.categoria,
              rotulo: NOME_CATEGORIA_ESTOQUE[c.categoria],
              valor: moeda(c.valorImobilizado, mascarado),
              // Com o olho fechado a barra também some: o tamanho entregaria a proporção dos valores
              fracao: mascarado ? 0 : fracaoDoMaior(c.valorImobilizado, maiorCategoria),
              apoio: [
                `${inteiro(c.itens)} ${c.itens === 1 ? 'item' : 'itens'}`,
                c.participacao == null || mascarado ? null : `${percentual(c.participacao)} do valor`,
              ]
                .filter(Boolean)
                .join(' · '),
            }))}
          />
        </div>
      </Card>
      <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
        <h2 className="text-base font-semibold text-bokka-ink">Validade</h2>
        <p className="mt-0.5 text-xs text-bokka-ink-3">Itens com data de validade, vencidos e nos próximos 90 dias</p>
        <div className="mt-4">
          <BarrasRelatorio
            legenda="Itens por faixa de validade"
            itens={dados.validade.map((f) => ({
              id: f.faixa,
              rotulo: NOME_FAIXA_VALIDADE[f.faixa],
              valor: `${inteiro(f.itens)} ${f.itens === 1 ? 'item' : 'itens'}`,
              fracao: fracaoDoMaior(f.itens, maiorFaixa),
              apoio: `${moeda(f.valorImobilizado, mascarado)} em estoque`,
              tom: f.faixa === 'VENCIDO' ? 'perigo' : 'alerta',
            }))}
          />
        </div>
      </Card>
    </div>
  );
};

const ListaItens = ({
  titulo,
  apoio,
  itens,
  total,
  colunas,
  vazio,
}: {
  titulo: string;
  apoio: string;
  itens: ItemEstoqueRelatorio[];
  total: number;
  colunas: ColunaTabela<ItemEstoqueRelatorio>[];
  vazio: string;
}) => (
  <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-bokka-ink">
          {titulo} <span className="font-normal text-bokka-ink-3">({inteiro(total)})</span>
        </h2>
        <p className="mt-0.5 text-pretty text-xs text-bokka-ink-3">
          {apoio}
          {total > itens.length ? ` Mostrando os primeiros ${inteiro(itens.length)} de ${inteiro(total)}.` : ''}
        </p>
      </div>
      <Link
        to="/estoque"
        className="shrink-0 text-sm font-medium text-bokka-link underline-offset-2 hover:text-bokka-link-hover hover:underline"
      >
        Abrir o estoque
      </Link>
    </div>
    <div className="mt-4">
      {itens.length === 0 ? (
        <p className="py-6 text-center text-sm text-bokka-ink-3">{vazio}</p>
      ) : (
        <TabelaRelatorio legenda={titulo} colunas={colunas} linhas={itens} chave={(i) => i.id} />
      )}
    </div>
  </Card>
);

export const EstoqueRelatorioPage = () => {
  const { user } = useAuth();
  const { visible, toggleVisible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const plano = usePlanoRelatorios();
  const liberado = plano.conhecido && !plano.foraDoPlano;
  const consulta = useRelatorioEstoque(liberado);
  const dados = consulta.data;
  const vazio = !!dados && estoqueVazio(dados);

  const { gerando, exportar } = useExportacao();
  const motivoIndisponivel = !dados
    ? 'Aguarde o carregamento para exportar.'
    : consulta.isError
      ? 'Não foi possível carregar o relatório.'
      : vazio
        ? 'Sem itens no estoque para exportar.'
        : undefined;

  const acoes = liberado ? (
    <>
      <VisibilityToggle className="m-0 h-9 w-9 rounded-full border border-bokka-border-strong bg-bokka-surface sm:h-8 sm:w-8 sm:rounded-lg" />
      <MenuExportar
        contexto={dados ? `Estoque · situação em ${dataBr(dados.hoje)}` : 'Estoque'}
        bloqueado={mascarado}
        gerando={gerando}
        indisponivel={motivoIndisponivel}
        onExportar={(formato) => {
          if (!dados) return;
          void exportar({
            formato,
            financeiro: true,
            descricao: 'do estoque',
            montarRelatorio: () => montarRelatorioEstoque(dados, nomeDaClinica(user)),
            nomeArquivo: (ext) => `bokka-estoque-${dados.hoje}.${ext}`,
          });
        }}
        onMostrarValores={() => {
          if (!visible) toggleVisible();
        }}
      />
    </>
  ) : undefined;

  const material: ColunaTabela<ItemEstoqueRelatorio> = {
    id: 'material',
    titulo: 'Material',
    render: (i) => i.nomeMaterial,
  };
  const categoria: ColunaTabela<ItemEstoqueRelatorio> = {
    id: 'categoria',
    titulo: 'Categoria',
    render: (i) => nomeCategoria(i.categoria),
  };
  const valor: ColunaTabela<ItemEstoqueRelatorio> = {
    id: 'valor',
    titulo: 'Valor imobilizado',
    numerica: true,
    render: (i) => moeda(i.valorImobilizado, mascarado),
  };
  const colunasMinimo: ColunaTabela<ItemEstoqueRelatorio>[] = [
    material,
    categoria,
    {
      id: 'atual',
      titulo: 'Quantidade atual',
      numerica: true,
      render: (i) => (
        <span className={cn((i.quantidadeAtual ?? 0) <= 0 && 'font-semibold text-bokka-danger-ink')}>
          {textoQuantidade(i.quantidadeAtual, i.unidadeMedida)}
        </span>
      ),
    },
    { id: 'minima', titulo: 'Mínimo', numerica: true, render: (i) => inteiro(i.quantidadeMinima ?? 0) },
    valor,
  ];
  const colunasValidade: ColunaTabela<ItemEstoqueRelatorio>[] = [
    material,
    categoria,
    { id: 'data', titulo: 'Validade', render: (i) => (i.dataValidade ? dataBr(i.dataValidade) : 'Sem validade') },
    {
      id: 'situacao',
      titulo: 'Situação',
      render: (i) => (
        <span className={cn((i.diasParaVencer ?? 0) < 0 ? 'font-semibold text-bokka-danger-ink' : 'text-bokka-warning-ink')}>
          {textoValidade(i)}
        </span>
      ),
    },
    {
      id: 'quantidade',
      titulo: 'Quantidade',
      numerica: true,
      render: (i) => textoQuantidade(i.quantidadeAtual, i.unidadeMedida),
    },
    valor,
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
          <NotaRelatorio>
            <strong className="font-semibold text-bokka-ink">
              Situação de hoje{dados ? `, ${dataBr(dados.hoje)}` : ''}.
            </strong>{' '}
            O valor imobilizado é a quantidade atual de cada item vezes o valor de compra por unidade, e inclui os itens
            vencidos. Abaixo do mínimo é o item com quantidade igual ou menor que a mínima cadastrada, a mesma regra do
            aviso do estoque.
          </NotaRelatorio>

          <EstadoRelatorio
            consulta={consulta}
            filtrosInvalidos={false}
            vazio={vazio}
            tituloVazio="Nenhum item cadastrado no estoque"
            textoVazio="Os materiais cadastrados no módulo de estoque aparecem aqui."
          >
            {dados && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <IndicadorRelatorio
                    rotulo="Valor imobilizado"
                    valor={moeda(dados.totais.valorImobilizado, mascarado)}
                    apoio={`${inteiro(dados.totais.itens)} ${dados.totais.itens === 1 ? 'item cadastrado' : 'itens cadastrados'}.`}
                  />
                  <IndicadorRelatorio
                    rotulo="Abaixo do mínimo"
                    valor={inteiro(dados.totais.abaixoDoMinimo)}
                    negativo={dados.totais.abaixoDoMinimo > 0}
                    apoio="Precisam de reposição."
                  />
                  <IndicadorRelatorio
                    rotulo="Vencidos"
                    valor={inteiro(dados.totais.vencidos)}
                    negativo={dados.totais.vencidos > 0}
                    apoio="Validade antes de hoje."
                  />
                  <IndicadorRelatorio
                    rotulo="Vencem em até 90 dias"
                    valor={inteiro(dados.totais.aVencerEm90Dias)}
                    apoio="Contando a partir de hoje."
                  />
                </div>

                <Distribuicao dados={dados} mascarado={mascarado} />

                <ListaItens
                  titulo="Abaixo do mínimo"
                  apoio="Do mais crítico (menor quantidade em relação ao mínimo) para o menos crítico."
                  itens={dados.abaixoDoMinimo.itens}
                  total={dados.abaixoDoMinimo.total}
                  colunas={colunasMinimo}
                  vazio="Nenhum item abaixo do mínimo."
                />
                <ListaItens
                  titulo="Vencidos e perto de vencer"
                  apoio="Vencidos e com validade nos próximos 90 dias, da validade mais antiga para a mais nova."
                  itens={dados.validadeProxima.itens}
                  total={dados.validadeProxima.total}
                  colunas={colunasValidade}
                  vazio="Nenhum item vencido ou próximo ao vencimento."
                />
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

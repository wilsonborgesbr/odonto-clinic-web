import { useState } from 'react';
import { Lock } from 'lucide-react';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import { AbasComissoes, AlertaAcao } from '../../components/comissoes/PartesComissao';
import { RemuneracaoModal } from '../../components/comissoes/RemuneracaoModal';
import { CabecalhoRelatorio } from '../../components/relatorios/CabecalhoRelatorio';
import { EsqueletoRelatorio } from '../../components/relatorios/EstadoRelatorio';
import { GrupoOpcoes } from '../../components/relatorios/FiltrosRelatorio';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, VisibilityToggle } from '../../components/ui/Card';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { Skeleton } from '../../components/ui/Skeleton';
import { bokkaToast } from '../../components/ui/Toast';
import {
  DESCRICAO_COMISSOES,
  EXPLICACAO_BASE,
  NOME_BASE,
  ORDEM_BASES,
  TITULO_COMISSOES,
  resumoRemuneracao,
  textoDoErro,
} from '../../lib/relatorioComissoes';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import { useConfiguracaoComissao, useSalvarBaseComissao } from '../../services/comissaoService';
import type { BaseComissao, ConfiguracaoComissaoDTO, DentistaComissaoDTO } from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';

const SO_DONO = 'Somente o proprietário ou um sócio pode alterar as comissões.';

const CardBase = ({ config }: { config: ConfiguracaoComissaoDTO }) => {
  const termo = useTermoClinica();
  const [escolhida, setEscolhida] = useState<BaseComissao>(config.baseComissao);
  const [erro, setErro] = useState<string | null>(null);
  const salvar = useSalvarBaseComissao();
  const mudou = escolhida !== config.baseComissao;

  const confirmar = async () => {
    setErro(null);
    try {
      await salvar.mutateAsync(escolhida);
      bokkaToast.success(`Base de cálculo alterada para ${NOME_BASE[escolhida].toLowerCase()}.`);
    } catch (e) {
      setErro(textoDoErro(e, 'Não foi possível salvar a base de cálculo.'));
    }
  };

  return (
    <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
      <h2 className="text-base font-semibold text-bokka-ink">Base de cálculo {termo.doTermo}</h2>
      <p className="mt-0.5 text-sm text-bokka-ink-3">
        Define quando e sobre qual valor a comissão é gerada, por percentual ou por valor fixo. Aplica-se aos lançamentos ainda não fechados.
      </p>
      <div className="mt-4 space-y-3">
        {erro && <AlertaAcao>{erro}</AlertaAcao>}
        <GrupoOpcoes
          legenda="Base de cálculo"
          legendaOculta
          opcoes={ORDEM_BASES.map((b) => ({
            valor: b,
            rotulo: b === 'RECEBIDO_LIQUIDO' ? `${NOME_BASE[b]} (recomendado)` : NOME_BASE[b],
          }))}
          valor={escolhida}
          onValor={setEscolhida}
          desabilitado={!config.podeEditar || salvar.isPending}
        />
        <p className="text-sm text-bokka-ink-2">{EXPLICACAO_BASE[escolhida]}</p>
        {mudou && (
          <NotaRelatorio>
            A troca de base não gera novo pagamento de lançamentos já fechados.
          </NotaRelatorio>
        )}
        {config.podeEditar && (
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void confirmar()} disabled={!mudou} loading={salvar.isPending}>
              Salvar base de cálculo
            </Button>
            {mudou && (
              <Button type="button" variant="secondary" onClick={() => setEscolhida(config.baseComissao)} disabled={salvar.isPending}>
                Desfazer
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};

/** Uma linha de dentista: o modelo de repasse resumido em uma linha e o botão que abre a configuração. */
const LinhaDentista = ({
  d,
  podeEditar,
  mascarado,
  onConfigurar,
}: {
  d: DentistaComissaoDTO;
  podeEditar: boolean;
  mascarado: boolean;
  onConfigurar: () => void;
}) => (
  <li className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
    <div className="min-w-0">
      <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-bokka-ink">
        {d.nome}
        {!d.ativo && <Badge tone="neutral">Inativo</Badge>}
      </p>
      <p className="mt-0.5 text-sm tabular-nums text-bokka-ink-2">
        {resumoRemuneracao(
          d.modeloRemuneracao,
          d.percentualComissaoPadrao,
          d.valorDiaria,
          mascarado,
          d.regras,
          d.valorFixoPadraoCentavos ?? null,
        )}
      </p>
    </div>
    {podeEditar && (
      <Button
        type="button"
        size="sm"
        variant="secondary"
        onClick={onConfigurar}
        aria-label={`Configurar as comissões de ${d.nome}`}
      >
        Configurar
      </Button>
    )}
  </li>
);

export const ConfiguracaoComissaoPage = () => {
  const termo = useTermoClinica();
  const plano = usePlanoRelatorios();
  const liberado = plano.conhecido && !plano.foraDoPlano;
  const consulta = useConfiguracaoComissao(liberado);
  const config = consulta.data;
  const { visible, pronto } = useFinancialVisibility();
  const mascarado = !visible || !pronto;
  const [configurando, setConfigurando] = useState<string | null>(null);
  // Nova chave a cada abertura: o formulário começa sempre do valor salvo
  const [chaveModal, setChaveModal] = useState(0);
  const dentistaConfigurando = config?.dentistas.find((d) => d.dentistaId === configurando) ?? null;

  return (
    <div className="space-y-5">
      <CabecalhoRelatorio
        titulo={TITULO_COMISSOES}
        descricao={DESCRICAO_COMISSOES}
        acoes={
          liberado ? (
            <VisibilityToggle className="m-0 h-9 w-9 rounded-full border border-bokka-border-strong bg-bokka-surface sm:h-8 sm:w-8 sm:rounded-lg" />
          ) : undefined
        }
      />
      <AbasComissoes />

      {!plano.conhecido ? (
        <EsqueletoRelatorio indicadores={2} />
      ) : plano.foraDoPlano ? (
        <AvisoForaDoPlano mensagem={plano.foraDoPlano} />
      ) : consulta.isError ? (
        <div className="space-y-3">
          <AlertaAcao>{textoDoErro(consulta.error, 'Não foi possível carregar a configuração das comissões.')}</AlertaAcao>
          <Button type="button" variant="secondary" size="sm" onClick={() => void consulta.refetch()} loading={consulta.isFetching}>
            Tentar novamente
          </Button>
        </div>
      ) : !config ? (
        <div className="space-y-4" aria-hidden="true">
          <Skeleton className="h-44 w-full" rounded="xl" />
          <Skeleton className="h-64 w-full" rounded="xl" />
        </div>
      ) : (
        <>
          {!config.podeEditar && (
            <NotaRelatorio>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                {SO_DONO}
              </span>{' '}
              Somente leitura. Alterações restritas ao proprietário ou sócio.
            </NotaRelatorio>
          )}

          <CardBase key={config.baseComissao} config={config} />

          <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
            <h2 className="text-base font-semibold text-bokka-ink">Comissão por dentista</h2>
            <p className="mt-0.5 text-sm text-bokka-ink-3">
              Modelo de comissão de cada dentista, aplicado aos lançamentos ainda não fechados. Procedimentos já lançados
              são ajustados na ficha do paciente.
            </p>
            <div className="mt-4">
              {config.dentistas.length === 0 ? (
                <p className="py-6 text-center text-sm text-bokka-ink-3">Nenhum dentista cadastrado {termo.naTermo}.</p>
              ) : (
                <ul className="divide-y divide-bokka-border">
                  {config.dentistas.map((d) => (
                    <LinhaDentista
                      key={d.dentistaId}
                      d={d}
                      podeEditar={config.podeEditar}
                      mascarado={mascarado}
                      onConfigurar={() => {
                        setChaveModal((c) => c + 1);
                        setConfigurando(d.dentistaId);
                      }}
                    />
                  ))}
                </ul>
              )}
            </div>
          </Card>
          {config.podeEditar && (
            <RemuneracaoModal key={chaveModal} dentista={dentistaConfigurando} onClose={() => setConfigurando(null)} />
          )}
        </>
      )}
    </div>
  );
};

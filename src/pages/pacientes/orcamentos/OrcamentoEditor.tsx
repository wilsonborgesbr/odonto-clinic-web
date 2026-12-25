import { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Send, Trash2 } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { bokkaToast } from '../../../components/ui/Toast';
import { useOpcoesDentista } from '../../../hooks/useOpcoesDentista';
import { deCentavos, paraCentavos } from '../../../lib/dinheiro';
import { hojeBrasilIso } from '../../../lib/fusoBrasil';
import { calcularValores, ErroCalculo, planejar, type ValoresOrcamento } from '../../../lib/orcamento';
import { resumoParcelas } from '../../../lib/parcelamento';
import type { Orcamento, Paciente } from '../../../types';
import { CampoDesconto } from './CampoDesconto';
import { dinheiro } from './comum';
import { CondicoesPagamento } from './CondicoesPagamento';
import { ConfirmacoesEditor, type Confirmacao } from './ConfirmacoesEditor';
import { descontoDe, lerPercentual, type EstadoEditor } from './estadoEditor';
import { SEM_LISTA_DE_DENTISTAS, type ItemPendente } from './ItemOrcamentoForm';
import { ItensOrcamento } from './ItensOrcamento';
import { ResumoOrcamento } from './ResumoOrcamento';
import { useAvisoAoSair } from './useAvisoAoSair';
import { useBaixarPdf } from './useBaixarPdf';
import { useRascunhoOrcamento } from './useRascunhoOrcamento';
import { ValidadeObservacoes } from './ValidadeObservacoes';

interface Previa {
  valores: ValoresOrcamento | null;
  erroValores: string | null;
  erroPagamento: ErroCalculo | null;
}

/** Totais como o servidor vai calcular; o servidor tem a palavra final. */
const preverTotais = (e: EstadoEditor): Previa => {
  if (!e.itens.length) return { valores: null, erroValores: null, erroPagamento: null };
  let valores: ValoresOrcamento;
  try {
    valores = calcularValores(
      e.itens.map((i) => ({ id: i.chave, valorCentavos: i.valorCentavos, convenio: !!i.convenioId })),
      descontoDe(e),
    );
  } catch (err) {
    if (!(err instanceof ErroCalculo)) throw err;
    return { valores: null, erroValores: err.message, erroPagamento: null };
  }
  try {
    // Datas ainda em branco não impedem a prévia do valor das parcelas
    const hoje = hojeBrasilIso();
    planejar(valores.itens, {
      entradaCentavos: paraCentavos(e.entrada),
      vencimentoEntrada: e.vencimentoEntrada || hoje,
      numeroParcelas: e.numeroParcelas,
      primeiroVencimento: e.primeiroVencimento || hoje,
    });
  } catch (err) {
    if (!(err instanceof ErroCalculo)) throw err;
    return { valores, erroValores: null, erroPagamento: err };
  }
  return { valores, erroValores: null, erroPagamento: null };
};

interface Props {
  paciente: Paciente;
  /** Rascunho gravado; null enquanto é novo. */
  orcamento: Orcamento | null;
  inicial: EstadoEditor;
  validadePadrao: number;
  /** Avisa o id do rascunho recém-criado, para a rota acompanhar sem perder o que está na tela. */
  onCriado: (o: Orcamento) => void;
  onRecarregar: () => void;
  onEnviado: (o: Orcamento) => void;
}

export const OrcamentoEditor = ({ paciente, orcamento, inicial, validadePadrao, onCriado, onRecarregar, onEnviado }: Props) => {
  const itemPendente = useRef<ItemPendente>(null);
  const r = useRascunhoOrcamento({ pacienteId: paciente.id!, orcamento, inicial, onCriado, itemPendente, onEnviado });
  const pdf = useBaixarPdf();
  const { estado, set, erros, ocupado } = r;
  const [confirmar, setConfirmar] = useState<Confirmacao | null>(null);
  // Sem a lista de dentistas, "selecione o profissional" não se resolve nesta tela: orientar
  const semListaDeDentistas =
    !useOpcoesDentista(undefined).disponivel && Object.keys(erros).some((k) => k.endsWith('.dentistaId'));
  const saida = useAvisoAoSair(() => r.alterado || itemPendente.current !== null);

  // Quem grava pelo rodapé precisa ver o aviso, que fica no topo
  const avisos = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (r.erroGeral || r.aviso) avisos.current?.scrollIntoView({ block: 'nearest' });
  }, [r.erroGeral, r.aviso]);

  const previa = useMemo(() => preverTotais(estado), [estado]);
  const { valores } = previa;
  const total = valores?.totalCentavos ?? 0;
  const entrada = paraCentavos(estado.entrada);
  const percentualInvalido = estado.descontoTipo === 'PERCENTUAL' && lerPercentual(estado.percentual) === null;
  const desconto = descontoDe(estado);
  const concedido = r.concessao?.desconto;
  const descontoPor = desconto?.tipo === concedido?.tipo && desconto?.valor === concedido?.valor ? r.concessao?.por : null;
  const erroDoDesconto =
    erros['desconto.valor'] ??
    (percentualInvalido ? 'Informe um percentual válido (ex.: 5 ou 7,5).' : previa.erroValores);
  const erroDePagamento = (campo: string) =>
    erros[campo] ?? (previa.erroPagamento?.campo === campo ? previa.erroPagamento.message : undefined);

  const botaoEnviar = (
    <Button type="button" icon={<Send />} disabled={ocupado} loading={r.enviando} onClick={() => setConfirmar('enviar')}>
      Salvar e enviar
    </Button>
  );
  const botaoSalvar = (
    <Button type="button" variant="secondary" disabled={ocupado} loading={r.salvando} onClick={() => void r.salvarRascunho()}>
      Salvar rascunho
    </Button>
  );
  // O PDF sai do que está gravado: com alteração pendente, o documento não bateria com a tela
  const baixarRascunho = () => {
    if (!r.base || r.alterado || itemPendente.current !== null) {
      bokkaToast.warning('Salve o rascunho antes de baixar o PDF.');
      return;
    }
    void pdf.baixar(r.base.id);
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      {/* Bloqueado durante a gravação, para nada mudar entre o que foi enviado e a resposta */}
      <fieldset disabled={ocupado} className="contents">
        <div className="min-w-0 space-y-6">
          <div ref={avisos} className="scroll-mt-24 space-y-3 empty:hidden">
            {r.aviso && (
              <div role="alert" className="rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft p-4 text-sm text-bokka-warning-ink">
                <p className="font-semibold">{r.aviso.titulo}</p>
                <p className="mt-1">{semListaDeDentistas ? SEM_LISTA_DE_DENTISTAS : r.aviso.texto}</p>
                {(r.aviso.podeSobrepor || r.aviso.podeRecarregar) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.aviso.podeSobrepor && (
                      <Button type="button" size="sm" variant="secondary" onClick={() => setConfirmar('sobrepor')}>
                        Salvar sobre a versão atual
                      </Button>
                    )}
                    {r.aviso.podeRecarregar && (
                      <Button type="button" size="sm" variant="secondary" onClick={() => setConfirmar('recarregar')}>
                        Carregar a versão atual
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
            {r.erroGeral && (
              <div role="alert" className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink">
                {r.erroGeral}
              </div>
            )}
          </div>

          <ItensOrcamento
            paciente={paciente}
            itens={estado.itens}
            onItens={(itens) => set('itens', itens)}
            erros={erros}
            onAviso={r.setErroGeral}
            pendente={itemPendente}
          />

          <Card>
            <h2 className="mb-4 text-base font-semibold text-bokka-ink">Condições de pagamento</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <CampoDesconto
                valor={estado}
                onValor={set}
                descontoCentavos={valores?.descontoCentavos ?? 0}
                concedidoPor={descontoPor?.nome}
                erro={erroDoDesconto}
              />
              <CondicoesPagamento valor={estado} onValor={set} totalCentavos={total} erro={erroDePagamento} />
            </div>
          </Card>

          <ValidadeObservacoes valor={estado} onValor={set} validadePadrao={validadePadrao} erros={erros} />
        </div>

        <aside className="min-w-0 space-y-3 xl:sticky xl:top-20">
          <ResumoOrcamento
            subtotalCentavos={valores?.subtotalCentavos ?? 0}
            descontoCentavos={valores?.descontoCentavos ?? 0}
            totalCentavos={total}
            totalConvenioCentavos={valores?.totalConvenioCentavos ?? 0}
            entradaCentavos={entrada}
            saldo={
              total > 0 && !previa.erroPagamento
                ? resumoParcelas(deCentavos(Math.max(0, total - entrada)), estado.numeroParcelas)
                : null
            }
            validade={estado.validade}
          >
            <div className="mt-4 hidden flex-col gap-2 xl:flex">
              {botaoEnviar}
              {botaoSalvar}
            </div>
          </ResumoOrcamento>
          <Button
            type="button"
            variant="secondary"
            fullWidth
            icon={<FileText />}
            loading={pdf.gerando !== null}
            onClick={baixarRascunho}
          >
            Baixar PDF do rascunho
          </Button>
          {r.base && (
            <Button type="button" variant="ghost" fullWidth icon={<Trash2 />} onClick={() => setConfirmar('excluir')}>
              Excluir rascunho
            </Button>
          )}
        </aside>

        {/* Abaixo de xl o resumo desce para o fim: o total e as ações ficam presos ao rodapé */}
        <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-20 -mx-4 flex flex-wrap items-center justify-between gap-2 border-t border-bokka-border bg-bokka-surface px-4 py-3 lg:bottom-0 lg:mx-0 lg:rounded-xl lg:border xl:hidden">
          <div>
            <p className="text-xs text-bokka-ink-3">Total do paciente</p>
            <p className="text-lg font-bold tabular-nums text-bokka-ink">{dinheiro(total)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {botaoSalvar}
            {botaoEnviar}
          </div>
        </div>
      </fieldset>

      <ConfirmacoesEditor
        aberta={confirmar}
        onFechar={() => setConfirmar(null)}
        acoes={{
          enviar: () => void r.enviar(),
          excluir: () => void r.excluir(),
          sobrepor: () => void r.sobrepor(),
          recarregar: onRecarregar,
        }}
        saida={saida}
      />
    </div>
  );
};

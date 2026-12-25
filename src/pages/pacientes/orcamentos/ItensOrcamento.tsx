import { useCallback, useState, useSyncExternalStore, type RefObject } from 'react';
import { Info, ListPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Modal } from '../../../components/ui/Modal';
import { useOpcoesDentista } from '../../../hooks/useOpcoesDentista';
import { MAXIMO_DE_ITENS } from '../../../lib/orcamento';
import { nomeProcLabel } from '../../../lib/procedimentoLabels';
import { useConvenio } from '../../../services/convenioService';
import { useProcedimentosDisponiveis } from '../../../services/orcamentoService';
import type { Paciente, ProcedimentoDisponivelOrcamento } from '../../../types';
import { dinheiro, localDoItem } from './comum';
import { novaChave, type ItemEstado } from './estadoEditor';
import { ItemOrcamentoForm, SEM_LISTA_DE_DENTISTAS, type ItemPendente } from './ItemOrcamentoForm';
import { ProcedimentosOrcadosModal } from './ProcedimentosOrcadosModal';
import { MENSAGEM_ITEM_PENDENTE } from './useRascunhoOrcamento';

const CONSULTA_CELULAR = '(max-width: 639px)';
const useCelular = () =>
  useSyncExternalStore(
    (avisar) => {
      const mq = window.matchMedia(CONSULTA_CELULAR);
      mq.addEventListener('change', avisar);
      return () => mq.removeEventListener('change', avisar);
    },
    () => window.matchMedia(CONSULTA_CELULAR).matches,
  );

const botaoItem = 'alvo-toque flex h-8 w-8 items-center justify-center rounded-full text-bokka-ink-3';

interface Props {
  paciente: Paciente;
  itens: ItemEstado[];
  onItens: (itens: ItemEstado[]) => void;
  erros: Record<string, string>;
  onAviso: (mensagem: string | null) => void;
  /** Mantido aqui para quem grava saber se há item ainda fora da lista. */
  pendente: RefObject<ItemPendente>;
}

export const ItensOrcamento = ({ paciente, itens, onItens, erros, onAviso, pendente }: Props) => {
  const celular = useCelular();
  const [editando, setEditando] = useState<string | null>(null);
  const [incluindo, setIncluindo] = useState(false);
  const [orcados, setOrcados] = useState(false);
  const aoPendente = useCallback(
    (p: ItemPendente) => {
      pendente.current = p;
    },
    [pendente],
  );

  const dentistas = useOpcoesDentista(undefined);
  const convenioQ = useConvenio(paciente.convenioId || undefined);
  const disponiveisQ = useProcedimentosDisponiveis(paciente.id!, true);
  const usados = new Set(itens.map((i) => i.procedimentoOrigemId));
  const disponiveis = (disponiveisQ.data ?? []).filter((p) => !usados.has(p.id));

  const nomeDentista = (i: ItemEstado) => {
    if (!i.dentistaId) return 'Dentista não selecionado';
    const nome = dentistas.opcoes.find((o) => o.value === i.dentistaId)?.label ?? i.dentistaNome;
    if (nome) return nome;
    if (dentistas.carregando) return '';
    return dentistas.disponivel ? 'Dentista inativo' : 'Dentista vinculado';
  };
  const nomeConvenio = (i: ItemEstado) =>
    i.convenioNome ?? (i.convenioId === paciente.convenioId ? convenioQ.data?.nome : undefined) ?? 'Convênio';
  const errosDoItem = (indice: number) =>
    Object.entries(erros)
      .filter(([k]) => k.startsWith(`itens[${indice}].`))
      .map(([k, v]) => (k.endsWith('.dentistaId') && !dentistas.disponivel ? SEM_LISTA_DE_DENTISTAS : v));

  const fecharForm = () => {
    setEditando(null);
    setIncluindo(false);
    onAviso(null);
  };

  const salvarItem = (item: ItemEstado) => {
    const existe = itens.some((i) => i.chave === item.chave);
    if (!existe && itens.length >= MAXIMO_DE_ITENS) {
      onAviso(`O orçamento aceita no máximo ${MAXIMO_DE_ITENS} itens.`);
      return;
    }
    onItens(existe ? itens.map((i) => (i.chave === item.chave ? item : i)) : [...itens, item]);
    setEditando(null);
    onAviso(null);
  };

  const editar = (chave: string) => {
    // Trocar de item descartaria o que está no formulário
    if (pendente.current && chave !== editando) {
      onAviso(MENSAGEM_ITEM_PENDENTE[pendente.current]);
      return;
    }
    setEditando(chave);
    setIncluindo(false);
  };

  const incluirOrcados = (escolhidos: ProcedimentoDisponivelOrcamento[]) =>
    onItens([
      ...itens,
      ...escolhidos.map((p) => ({
        chave: novaChave(),
        nomeProcedimento: p.nomeProcedimento,
        descricao: p.descricao,
        dente: p.dente,
        faces: p.faces,
        regiao: p.regiao,
        dentistaId: p.dentistaId,
        convenioId: p.convenioId,
        valorCentavos: p.valorCentavos ?? 0,
        procedimentoOrigemId: p.id,
      })),
    ]);

  const emEdicao = itens.find((i) => i.chave === editando);
  const form = (noCelular: boolean) => (
    <ItemOrcamentoForm
      key={emEdicao?.chave ?? 'novo'}
      paciente={paciente}
      dentistas={dentistas}
      dentistaSugerido={itens.at(-1)?.dentistaId ?? null}
      item={emEdicao}
      onSalvar={salvarItem}
      onPendente={aoPendente}
      onCancelar={noCelular || emEdicao ? fecharForm : undefined}
      celular={noCelular}
    />
  );

  return (
    <Card padded={false}>
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-3">
        <div>
          <h2 className="text-base font-semibold text-bokka-ink">Itens</h2>
          <p className="mt-0.5 text-xs text-bokka-ink-3">
            {itens.length} {itens.length === 1 ? 'item' : 'itens'}
          </p>
        </div>
        {disponiveis.length > 0 && (
          <Button type="button" size="sm" variant="secondary" icon={<ListPlus />} onClick={() => setOrcados(true)}>
            Trazer procedimentos orçados ({disponiveis.length})
          </Button>
        )}
      </div>
      {itens.length === 0 ? (
        <p className="border-t border-bokka-border px-5 py-4 text-sm text-bokka-ink-3">Nenhum item incluído.</p>
      ) : (
        <ul className="divide-y divide-bokka-border border-t border-bokka-border">
          {itens.map((i, indice) => (
            <li key={i.chave} className="flex items-start gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-bokka-ink">{nomeProcLabel[i.nomeProcedimento]}</p>
                {localDoItem(i) && <p className="text-xs text-bokka-ink-3">{localDoItem(i)}</p>}
                <p className="text-xs text-bokka-ink-3">{nomeDentista(i)}</p>
                {i.convenioId && (
                  <Badge tone="info" className="mt-1">
                    {nomeConvenio(i)}
                  </Badge>
                )}
                {errosDoItem(indice).map((m) => (
                  <p key={m} className="mt-1 text-xs font-medium text-bokka-danger-ink">
                    {m}
                  </p>
                ))}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
                <span className="text-sm font-semibold tabular-nums text-bokka-ink">{dinheiro(i.valorCentavos)}</span>
                <span className="flex">
                  <button
                    type="button"
                    aria-label="Editar item"
                    title="Editar item"
                    onClick={() => editar(i.chave)}
                    className={`${botaoItem} hover:bg-bokka-primary-soft hover:text-bokka-primary-text`}
                  >
                    <Pencil className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    aria-label="Remover item"
                    title="Remover item"
                    onClick={() => {
                      onItens(itens.filter((x) => x.chave !== i.chave));
                      if (editando === i.chave) fecharForm();
                    }}
                    className={`${botaoItem} hover:bg-bokka-danger-soft hover:text-bokka-danger-ink`}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {itens.some((i) => i.convenioId) && (
        <p className="mx-5 mb-4 flex gap-2 rounded-md bg-bokka-info-soft px-3 py-2 text-xs text-bokka-info-ink">
          <Info className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          O item de convênio fica fora do total do paciente e não gera conta para ele. A cobrança da operadora nasce na
          conclusão do procedimento.
        </p>
      )}
      <div className="rounded-b-xl border-t border-bokka-border bg-bokka-surface-2 p-5">
        {celular ? (
          <Button type="button" variant="secondary" fullWidth icon={<Plus />} onClick={() => setIncluindo(true)}>
            Adicionar item
          </Button>
        ) : (
          form(false)
        )}
      </div>

      <Modal
        open={celular && (incluindo || !!emEdicao)}
        onClose={fecharForm}
        title={emEdicao ? 'Editar item' : 'Adicionar item'}
        size="lg"
      >
        {form(true)}
      </Modal>
      <ProcedimentosOrcadosModal open={orcados} onClose={() => setOrcados(false)} disponiveis={disponiveis} onIncluir={incluirOrcados} />
    </Card>
  );
};

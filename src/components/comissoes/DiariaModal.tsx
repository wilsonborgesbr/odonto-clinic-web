import { useMemo, useRef, useState } from 'react';
import { deCentavos, paraCentavos } from '../../lib/dinheiro';
import { ApiError } from '../../lib/api';
import { hojeBrasilIso } from '../../lib/fusoBrasil';
import { dataBr } from '../../lib/produtividade';
import {
  MENSAGEM_VALOR_DIARIA,
  NOME_TIPO_DIARIA,
  fatiarDatas,
  textoDoErro,
  valorDiariaValido,
  valorPadraoDiaria,
} from '../../lib/relatorioComissoes';
import { inteiro, moeda } from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { useDiarias, useEditarDiaria, useLancarDiaria, useLancarDiariasLote } from '../../services/comissaoService';
import type { DentistaComissaoDTO, DiariaDentista, TipoDiaria } from '../../types';
import { GrupoOpcoes } from '../relatorios/FiltrosRelatorio';
import { NotaRelatorio } from '../relatorios/NotaRelatorio';
import { Button } from '../ui/Button';
import { CurrencyInput, Input, Select } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { bokkaToast } from '../ui/Toast';
import { CalendarioDiarias } from './CalendarioDiarias';
import { AlertaAcao } from './PartesComissao';
import { useTermoClinica } from '../../hooks/useTermoClinica';

export type AlvoDiaria = { modo: 'novo'; dentistaId?: string } | { modo: 'editar'; diaria: DiariaDentista };

interface DiariaModalProps {
  /** null fecha o modal. */
  alvo: AlvoDiaria | null;
  /** Dentistas que recebem diária (para escolher no lançamento e saber o valor padrão). */
  dentistas: DentistaComissaoDTO[];
  /** Proprietário ou sócio: só ele lança ou edita com valor diferente do padrão. */
  podeMudarValor: boolean;
  mascarado: boolean;
  onClose: () => void;
}

type Campo = 'dentistaId' | 'data' | 'datas' | 'tipo' | 'valor' | 'observacao';
type Quantidade = 'UM' | 'VARIOS';

const ultimoDiaDoMes = (mes: string) => {
  const [a, m] = mes.split('-').map(Number);
  return `${mes}-${String(new Date(Date.UTC(a, m, 0)).getUTCDate()).padStart(2, '0')}`;
};

/** "3 diárias inteiras" ou "2 meias diárias". */
const resumoQuantidade = (n: number, tipo: TipoDiaria) =>
  tipo === 'MEIA'
    ? `${inteiro(n)} ${n === 1 ? 'meia diária' : 'meias diárias'}`
    : `${inteiro(n)} ${n === 1 ? 'diária inteira' : 'diárias inteiras'}`;

const TIPOS: TipoDiaria[] = ['INTEIRA', 'MEIA'];
const LIMITE_OBSERVACAO = 200;

/** Lançamento manual ou edição de uma diária de atendimento (seção 26). A data e o dentista não mudam na edição. */
export const DiariaModal = ({ alvo, dentistas, podeMudarValor, mascarado, onClose }: DiariaModalProps) => {
  const termo = useTermoClinica();
  const editando = alvo?.modo === 'editar' ? alvo.diaria : null;
  const hoje = useMemo(() => hojeBrasilIso(), []);
  const [dentistaId, setDentistaId] = useState(
    editando?.dentistaId ?? (alvo?.modo === 'novo' ? (alvo.dentistaId ?? '') : ''),
  );
  const [data, setData] = useState(editando?.data ?? hoje);
  const [tipo, setTipo] = useState<TipoDiaria>(editando?.tipo ?? 'INTEIRA');
  const [outroValor, setOutroValor] = useState(editando ? !editando.valorPadrao : false);
  const [valor, setValor] = useState<number | undefined>(editando?.valor);
  const [observacao, setObservacao] = useState(editando?.observacao ?? '');
  const [erros, setErros] = useState<Partial<Record<Campo, string>>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [quantidade, setQuantidade] = useState<Quantidade>('UM');
  const [mes, setMes] = useState(hoje.slice(0, 7));
  const [selecionadas, setSelecionadas] = useState<ReadonlySet<string>>(new Set());
  const lancar = useLancarDiaria();
  const lote = useLancarDiariasLote();
  const editar = useEditarDiaria();
  const pendente = lancar.isPending || editar.isPending || lote.isPending;
  const varios = !editando && quantidade === 'VARIOS';
  // Diárias já lançadas do dentista no mês exibido: esses dias ficam bloqueados
  const existentes = useDiarias(
    { de: `${mes}-01`, ate: ultimoDiaDoMes(mes), dentistaId: dentistaId || undefined },
    varios && !!dentistaId,
  );
  const ocupadas = useMemo(
    () => new Set(existentes.isPlaceholderData ? [] : (existentes.data?.diarias ?? []).map((d) => d.data)),
    [existentes.data, existentes.isPlaceholderData],
  );
  const carregandoOcupadas = varios && !!dentistaId && (!existentes.data || existentes.isPlaceholderData);
  const enviando = useRef(false);

  const dentista = dentistas.find((d) => d.dentistaId === dentistaId);
  const padrao = dentista?.valorDiaria != null ? valorPadraoDiaria(dentista.valorDiaria, tipo) : null;
  // Valor fora do padrão já gravado: quem não é dono vê o valor, mas não altera
  const valorTravado = !podeMudarValor && !!editando && !editando.valorPadrao;

  const limpar = (c: Campo) => setErros((x) => ({ ...x, [c]: undefined }));
  const escolhidas = [...selecionadas].filter((d) => !ocupadas.has(d)).sort();
  const totalVarios = padrao == null ? null : deCentavos(paraCentavos(padrao) * escolhidas.length);

  const alternar = (d: string) => {
    setSelecionadas((atual) => {
      const novo = new Set(atual);
      if (novo.has(d)) novo.delete(d);
      else novo.add(d);
      return novo;
    });
    limpar('datas');
  };

  /** Vários dias: no valor padrão, pelo lote (até 62 datas por pedido). */
  const confirmarVarios = async () => {
    if (enviando.current) return;
    const novos: Partial<Record<Campo, string>> = {};
    if (!dentistaId) novos.dentistaId = 'Informe o dentista.';
    if (!escolhidas.length) novos.datas = 'Selecione ao menos uma data.';
    if (observacao.trim().length > LIMITE_OBSERVACAO)
      novos.observacao = 'A observação deve ter no máximo 200 caracteres.';
    setErros(novos);
    setErroGeral(null);
    if (Object.keys(novos).length) return;
    enviando.current = true;
    let criadas = 0;
    let ignoradas = 0;
    try {
      for (const parte of fatiarDatas(escolhidas)) {
        const r = await lote.mutateAsync({
          dentistaId,
          datas: parte,
          tipo,
          origem: 'MANUAL',
          observacao: observacao.trim() || null,
        });
        criadas += r.criadas.length;
        ignoradas += r.ignoradas.length;
      }
      bokkaToast.success(
        `${inteiro(criadas)} ${criadas === 1 ? 'diária lançada' : 'diárias lançadas'} para ${dentista?.nome ?? 'o dentista'}.` +
          (ignoradas
            ? ` ${inteiro(ignoradas)} ${ignoradas === 1 ? 'data ignorada por já possuir diária' : 'datas ignoradas por já possuírem diária'}.`
            : ''),
      );
      onClose();
    } catch (e) {
      const campos = e instanceof ApiError ? e.fieldErrors() : {};
      if (Object.keys(campos).length) setErros({ ...campos, datas: campos.datas ?? campos.data });
      else setErroGeral(textoDoErro(e, 'Não foi possível lançar as diárias.'));
    } finally {
      enviando.current = false;
    }
  };

  const confirmar = async () => {
    // Defesa: a página já não oferece Editar nesse caso; o PUT do não dono com valor fora do padrão dá 403
    if (!alvo || enviando.current || valorTravado) return;
    const novos: Partial<Record<Campo, string>> = {};
    if (!editando) {
      if (!dentistaId) novos.dentistaId = 'Informe o dentista.';
      if (!data) novos.data = 'Informe a data.';
      else if (data > hoje) novos.data = 'A data da diária não pode ser posterior à data atual.';
    }
    if (outroValor && !valorTravado && !valorDiariaValido(valor)) novos.valor = MENSAGEM_VALOR_DIARIA;
    if (observacao.trim().length > LIMITE_OBSERVACAO)
      novos.observacao = 'A observação deve ter no máximo 200 caracteres.';
    setErros(novos);
    setErroGeral(null);
    if (Object.keys(novos).length) return;

    const valorEnviado = outroValor ? (valor ?? null) : null;
    const obs = observacao.trim() || null;
    enviando.current = true;
    try {
      if (editando) {
        const d = await editar.mutateAsync({ id: editando.id, corpo: { tipo, valor: valorEnviado, observacao: obs } });
        bokkaToast.success(`Diária de ${d.dentistaNome} em ${dataBr(d.data)} atualizada.`);
      } else {
        const d = await lancar.mutateAsync({ dentistaId, data, tipo, valor: valorEnviado, observacao: obs });
        bokkaToast.success(`Diária de ${d.dentistaNome} em ${dataBr(d.data)} lançada.`);
      }
      onClose();
    } catch (e) {
      const campos = e instanceof ApiError ? e.fieldErrors() : {};
      if (Object.keys(campos).length) setErros(campos);
      else setErroGeral(textoDoErro(e, 'Não foi possível salvar a diária.'));
    } finally {
      enviando.current = false;
    }
  };

  // Inativos no fim: a diária de um dia em que ele ainda atendia pode ser lançada depois
  const opcoesDentista = [
    { value: '', label: 'Selecione o dentista' },
    ...dentistas.filter((d) => d.ativo).map((d) => ({ value: d.dentistaId, label: d.nome })),
    ...dentistas.filter((d) => !d.ativo).map((d) => ({ value: d.dentistaId, label: `${d.nome} (inativo)` })),
  ];

  return (
    <Modal
      open={!!alvo}
      onClose={() => {
        if (!pendente) onClose();
      }}
      size="md"
      title={editando ? 'Editar diária' : 'Lançar diária de atendimento'}
      subtitle={
        editando
          ? `${editando.dentistaNome} · ${dataBr(editando.data)}`
          : `Dias de atendimento do dentista ${termo.naTermo}.`
      }
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={pendente}>
            Cancelar
          </Button>
          {!valorTravado && (
            <Button type="submit" form="form-diaria" loading={pendente}>
              {editando
                ? 'Salvar'
                : varios
                  ? escolhidas.length > 1
                    ? `Lançar ${inteiro(escolhidas.length)} diárias`
                    : 'Lançar diária'
                  : 'Lançar diária'}
            </Button>
          )}
        </>
      }
    >
      <form
        id="form-diaria"
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void (varios ? confirmarVarios() : confirmar());
        }}
      >
        {erroGeral && <AlertaAcao>{erroGeral}</AlertaAcao>}
        {!editando && (
          <GrupoOpcoes
            legenda="Lançamento"
            opcoes={[
              { valor: 'UM' as const, rotulo: 'Data única' },
              { valor: 'VARIOS' as const, rotulo: 'Várias datas' },
            ]}
            valor={quantidade}
            onValor={(q) => {
              setQuantidade(q);
              setErros({});
              setErroGeral(null);
            }}
            desabilitado={pendente}
          />
        )}
        {!editando && (
          <div className={cn('grid gap-3', !varios && 'sm:grid-cols-2')}>
            <Select
              label="Dentista"
              required
              value={dentistaId}
              onChange={(e) => {
                setDentistaId(e.target.value);
                setSelecionadas(new Set());
                limpar('dentistaId');
              }}
              options={opcoesDentista}
              error={erros.dentistaId}
            />
            {!varios && (
              <Input
                label="Data"
                type="date"
                required
                max={hoje}
                value={data}
                onChange={(e) => {
                  setData(e.target.value);
                  limpar('data');
                }}
                error={erros.data}
              />
            )}
          </div>
        )}
        {varios && (
          <div className="space-y-1.5">
            <CalendarioDiarias
              mes={mes}
              onMes={setMes}
              hoje={hoje}
              selecionadas={selecionadas}
              onAlternar={alternar}
              ocupadas={ocupadas}
              desabilitado={!dentistaId || carregandoOcupadas || pendente}
            />
            {!dentistaId && <p className="text-xs text-bokka-ink-3">Selecione o dentista para marcar as datas.</p>}
            {erros.datas && <p className="text-xs text-bokka-danger-ink">{erros.datas}</p>}
          </div>
        )}

        <div className="space-y-1.5">
          <GrupoOpcoes
            legenda="Tipo"
            opcoes={TIPOS.map((t) => ({ valor: t, rotulo: NOME_TIPO_DIARIA[t] }))}
            valor={tipo}
            onValor={(t) => {
              setTipo(t);
              limpar('tipo');
            }}
            desabilitado={pendente}
          />
          {erros.tipo && <p className="text-xs text-bokka-danger-ink">{erros.tipo}</p>}
          <p className="text-sm text-bokka-ink-2">
            {padrao == null
              ? dentista
                ? 'Dentista sem valor de diária cadastrado. Defina o valor em Configuração.'
                : 'Selecione o dentista para exibir o valor padrão.'
              : `Valor padrão: ${moeda(padrao, mascarado)}${tipo === 'MEIA' ? ' (50% da diária, com arredondamento para cima no centavo)' : ''}.`}
          </p>
        </div>

        {varios ? (
          <NotaRelatorio>
            {escolhidas.length === 0 ? (
              'Selecione as datas no calendário. O lançamento em lote usa o valor padrão do dentista.'
            ) : (
              <>
                <strong className="font-semibold text-bokka-ink">
                  {resumoQuantidade(escolhidas.length, tipo)}
                  {totalVarios != null ? `, ${moeda(totalVarios, mascarado)}` : ''}
                </strong>
                : {escolhidas.map((d) => dataBr(d).slice(0, 5)).join(', ')}. Valor padrão do dentista.
              </>
            )}
          </NotaRelatorio>
        ) : valorTravado ? (
          <NotaRelatorio>
            Diária com valor diferente do padrão ({moeda(editando?.valor ?? 0, mascarado)}). Alteração restrita ao
            proprietário ou sócio; a exclusão continua disponível.
          </NotaRelatorio>
        ) : podeMudarValor ? (
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm text-bokka-ink-2">
              <input
                type="checkbox"
                className="h-4 w-4 accent-bokka-primary"
                checked={outroValor}
                onChange={(e) => {
                  setOutroValor(e.target.checked);
                  if (e.target.checked && valor == null && padrao != null) setValor(padrao);
                  limpar('valor');
                }}
              />
              Informar valor diferente do padrão
            </label>
            {outroValor && (
              <CurrencyInput
                label="Valor da diária"
                required
                value={valor}
                onChange={(v) => {
                  setValor(v);
                  limpar('valor');
                }}
                error={erros.valor}
              />
            )}
          </div>
        ) : (
          <p className="text-xs text-bokka-ink-3">
            Valor diferente do padrão: lançamento restrito ao proprietário ou sócio.
          </p>
        )}

        <Input
          label="Observação"
          value={observacao}
          maxLength={LIMITE_OBSERVACAO}
          placeholder="Opcional. Ex.: atendimento de sábado"
          onChange={(e) => {
            setObservacao(e.target.value);
            limpar('observacao');
          }}
          error={erros.observacao}
        />
      </form>
    </Modal>
  );
};

import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Plus } from 'lucide-react';
import { CampoDentista } from '../../../components/CampoDentista';
import { Button } from '../../../components/ui/Button';
import { CurrencyInput, Input, Select } from '../../../components/ui/Field';
import { useOpcoesDentista, type OpcoesDentista } from '../../../hooks/useOpcoesDentista';
import { useValorConvenio, type FormaCobranca } from '../../../hooks/useValorConvenio';
import { denteValido, faceDaLetra, letrasDasFaces, letrasDoDente, nomeDaFace, type LetraFace } from '../../../lib/dentes';
import { deCentavos, paraCentavos } from '../../../lib/dinheiro';
import { VALOR_MAXIMO_DO_ITEM } from '../../../lib/orcamento';
import { nomeProcOptions } from '../../../lib/procedimentoLabels';
import { cn } from '../../../lib/utils';
import type { FaceDenteEnum, NomeProcedimentoEnum, Paciente, Procedimento } from '../../../types';
import { novaChave, type ItemEstado } from './estadoEditor';

export const SEM_LISTA_DE_DENTISTAS =
  'Este usuário não tem acesso à lista de dentistas. Para o envio, solicite a quem tenha a permissão Dentistas ou Agenda que selecione o profissional.';

export type ItemPendente = 'novo' | 'edicao' | null;

/** As faces marcadas que existem no dente informado. */
const facesDoDente = (faces: FaceDenteEnum[], dente: string): FaceDenteEnum[] =>
  denteValido(dente) ? letrasDasFaces(faces).filter((l) => letrasDoDente(dente).includes(l)).map((l) => faceDaLetra(l, dente)) : [];

interface Props {
  paciente: Paciente;
  dentistas: OpcoesDentista;
  /** Item em edição; ausente, um novo. */
  item?: ItemEstado;
  /** Dentista do último item incluído, repetido no próximo. */
  dentistaSugerido: string | null;
  onSalvar: (item: ItemEstado) => void;
  onCancelar?: () => void;
  /** Avisa quando há item preenchido ou alteração ainda não levada à lista, para não se perder ao gravar. */
  onPendente: (pendente: ItemPendente) => void;
  /** No celular o botão continua a inclusão e o "Concluir" fecha a janela. */
  celular: boolean;
}

export const ItemOrcamentoForm = ({
  paciente,
  dentistas,
  item,
  dentistaSugerido,
  onSalvar,
  onCancelar,
  onPendente,
  celular,
}: Props) => {
  const [nome, setNome] = useState<NomeProcedimentoEnum | ''>(item?.nomeProcedimento ?? '');
  const [dente, setDente] = useState(item?.dente ?? '');
  const [faces, setFaces] = useState<FaceDenteEnum[]>(item?.faces ?? []);
  // null: ainda não escolhido, então segue o dentista do item anterior
  const [escolhido, setDentista] = useState<string | null>(item ? (item.dentistaId ?? '') : null);
  // O sugerido só vale se ainda for um dentista ativo
  const sugerido = dentistas.opcoes.some((o) => o.value === dentistaSugerido) ? dentistaSugerido : null;
  const dentista = escolhido ?? sugerido ?? '';
  // Inclui o dentista do item na lista mesmo inativo
  const opcoesDentista = useOpcoesDentista(item?.dentistaId);
  const [valor, setValor] = useState<number | undefined>(item ? deCentavos(item.valorCentavos) : undefined);
  const [erros, setErros] = useState<{ nome?: string; dente?: string; valor?: string }>({});
  const raiz = useRef<HTMLDivElement>(null);
  const procedimento = useRef<HTMLSelectElement>(null);
  const d = dente.trim();
  const facesMarcadas = letrasDasFaces(faces);
  const letras: LetraFace[] = denteValido(d) ? letrasDoDente(d) : ['O', 'M', 'D', 'V', 'L'];

  const convenio = useValorConvenio({
    paciente,
    initial: item
      ? ({ id: item.chave, nomeProcedimento: item.nomeProcedimento, convenioId: item.convenioId } as Procedimento)
      : null,
    pacienteId: paciente.id!,
    nomeProcedimento: nome,
    valor,
    setValor: (v) => setValor(v === 0 ? undefined : v),
  });

  const alterado =
    !!item &&
    (nome !== item.nomeProcedimento ||
      d !== (item.dente ?? '') ||
      facesMarcadas.join() !== letrasDasFaces(item.faces ?? []).join() ||
      dentista !== (item.dentistaId ?? '') ||
      paraCentavos(valor) !== item.valorCentavos ||
      (convenio.podeEscolher && convenio.forma !== (item.convenioId ? 'CONVENIO' : 'PARTICULAR')));
  const pendente: ItemPendente = item
    ? alterado
      ? 'edicao'
      : null
    : nome !== '' || d !== '' || valor !== undefined
      ? 'novo'
      : null;
  useEffect(() => {
    onPendente(pendente);
    return () => onPendente(null);
  }, [pendente, onPendente]);

  // O formulário fica no fim da lista: ao editar, ele vem até a pessoa
  useEffect(() => {
    if (!item || celular) return;
    raiz.current?.scrollIntoView({ block: 'center' });
    procedimento.current?.focus({ preventScroll: true });
  }, [item, celular]);

  const limpar = () => {
    setNome('');
    setDente('');
    setFaces([]);
    setValor(undefined);
    setErros({});
  };

  const salvar = () => {
    const centavos = paraCentavos(valor);
    const novos = {
      nome: nome ? undefined : 'Selecione o procedimento.',
      dente: d && !denteValido(d) ? 'Informe o número de um dente válido (ex.: 36).' : undefined,
      valor:
        valor === undefined
          ? 'Informe o valor.'
          : centavos > VALOR_MAXIMO_DO_ITEM
            ? 'O valor deve ficar entre R$ 0,00 e R$ 100.000,00.'
            : undefined,
    };
    setErros(novos);
    if (!nome || novos.dente || novos.valor) return;
    onSalvar({
      chave: item?.chave ?? novaChave(),
      id: item?.id,
      nomeProcedimento: nome,
      descricao: item?.descricao ?? null,
      regiao: item?.regiao ?? null,
      procedimentoOrigemId: item?.procedimentoOrigemId ?? null,
      dente: d || null,
      faces: facesDoDente(faces, d).length ? facesDoDente(faces, d) : null,
      dentistaId: dentista || null,
      convenioId: convenio.convenioId ?? null,
      dentistaNome: dentista === item?.dentistaId ? item?.dentistaNome : null,
      convenioNome: convenio.convenioId === item?.convenioId ? item?.convenioNome : null,
      valorCentavos: centavos,
    });
    if (!item) {
      limpar();
      procedimento.current?.focus();
    }
  };

  // O formulário fica dentro do editor, sem <form> próprio: Enter em um campo de texto inclui o item
  const aoTeclar = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return;
    e.preventDefault();
    salvar();
  };

  return (
    <div ref={raiz} className="space-y-4" onKeyDown={aoTeclar}>
      {item && !celular && <h3 className="text-sm font-semibold text-bokka-ink">Editar item</h3>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Select
          ref={procedimento}
          containerClassName="sm:col-span-3"
          label="Procedimento"
          required
          value={nome}
          placeholder="Selecione"
          onChange={(e) => setNome(e.target.value as NomeProcedimentoEnum)}
          options={nomeProcOptions}
          error={erros.nome}
        />
        <Input
          label="Dente"
          value={dente}
          onChange={(e) => setDente(e.target.value)}
          placeholder="Ex.: 36"
          inputMode="numeric"
          error={erros.dente}
        />
        {dentistas.disponivel ? (
          <CampoDentista
            valor={dentista}
            onChange={setDentista}
            dentistas={opcoesDentista}
            hint="Obrigatório para o envio."
            containerClassName={convenio.podeEscolher ? 'sm:col-span-2' : 'sm:col-span-4'}
          />
        ) : (
          <p className="text-xs text-bokka-ink-3 sm:col-span-4">{SEM_LISTA_DE_DENTISTAS}</p>
        )}
        {convenio.podeEscolher && (
          <Select
            containerClassName="sm:col-span-2"
            label="Cobrança"
            value={convenio.forma}
            onChange={(e) => convenio.setForma(e.target.value as FormaCobranca)}
            options={[
              { value: 'CONVENIO', label: 'Convênio' },
              { value: 'PARTICULAR', label: 'Particular' },
            ]}
          />
        )}
      </div>
      <div className="flex flex-wrap items-start gap-4">
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-1.5 p-0 text-sm font-medium text-bokka-ink-2">Faces</legend>
          <div className="flex flex-wrap gap-1.5">
            {letras.map((l) => {
              const marcada = !!d && facesMarcadas.includes(l);
              const rotulo = nomeDaFace(l, denteValido(d) ? d : '36');
              return (
                <button
                  key={l}
                  type="button"
                  aria-pressed={marcada}
                  aria-label={rotulo}
                  title={rotulo}
                  disabled={!denteValido(d)}
                  onClick={() =>
                    setFaces(
                      (marcada ? facesMarcadas.filter((x) => x !== l) : [...facesMarcadas, l]).map((x) => faceDaLetra(x, d)),
                    )
                  }
                  className={cn(
                    'h-10 w-10 rounded-md border text-sm font-semibold transition-colors disabled:opacity-40',
                    marcada
                      ? 'border-bokka-primary bg-bokka-primary-soft text-bokka-primary-text'
                      : 'border-bokka-field-edge bg-bokka-surface text-bokka-ink-2',
                  )}
                >
                  {l}
                </button>
              );
            })}
          </div>
        </fieldset>
        <CurrencyInput
          label="Valor"
          required
          allowEmpty={false}
          value={valor}
          onChange={setValor}
          hint={convenio.aviso ?? undefined}
          error={erros.valor}
          containerClassName="w-full sm:w-48"
        />
      </div>
      <div className={cn('flex gap-2', celular ? 'flex-col' : 'flex-wrap justify-end')}>
        <Button type="button" onClick={salvar} icon={item ? undefined : <Plus />} fullWidth={celular}>
          {item ? 'Salvar item' : celular ? 'Adicionar e continuar' : 'Adicionar'}
        </Button>
        {onCancelar && (
          <Button type="button" variant="secondary" onClick={onCancelar} fullWidth={celular}>
            {item ? 'Cancelar' : 'Concluir'}
          </Button>
        )}
      </div>
    </div>
  );
};

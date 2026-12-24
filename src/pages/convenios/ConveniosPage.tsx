import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  RotateCcw,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  Percent,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import {
  CnpjInput,
  EmailInput,
  Input,
  PhoneInput,
  Textarea,
} from '../../components/ui/Field';
import { bokkaToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { useEditarPorUrl } from '../../hooks/useEditarPorUrl';
import {
  convenioService,
  useConvenios,
  useCriarConvenio,
  useAtualizarConvenio,
  useInativarConvenio,
  useReativarConvenio,
  useRecarregarConvenio,
  useSalvarTabelaConvenio,
} from '../../services/convenioService';
import { TabelaValoresConvenio } from '../../components/convenios/TabelaValoresConvenio';
import { AcoesTabelaValores } from '../../components/convenios/AcoesTabelaValores';
import {
  camposParaItens,
  errosPorProcedimento,
  mesmaTabela,
  tabelaParaCampos,
  type CamposTabela,
} from '../../lib/tabelaConvenio';
import { ApiError } from '../../lib/api';
import { applyApiError } from '../../lib/formErrors';
import {
  coletarErros,
  compararNomes,
  formatCnpj,
  formatDate,
  formatPhone,
  omitirVazios,
  validateCep,
  validateCnpj,
  validateEmail,
  validatePhone,
} from '../../lib/utils';
import { nomeProcLabel } from '../../lib/procedimentoLabels';
import type { Convenio, NomeProcedimentoEnum, Endereco } from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import { CampoCep } from '../../components/endereco/CampoCep';

interface ProcedureGroup {
  label: string;
  items: NomeProcedimentoEnum[];
}

const procedureGroups: ProcedureGroup[] = [
  {
    label: 'Prevenção',
    items: [
      'PROFILAXIA',
      'RASPAGEM_SUPRAGENGIVAL',
      'RASPAGEM_SUBGENGIVAL',
      'FLUORTERAPIA',
      'SELANTE',
      'RADIOGRAFIA_PERIAPICAL',
      'RADIOGRAFIA_PANORAMICA',
      'TOMOGRAFIA',
    ],
  },
  {
    label: 'Dentística',
    items: [
      'RESTAURACAO_RESINA',
      'RESTAURACAO_AMALGAMA',
      'INLAY',
      'ONLAY',
      'FACETA_PORCELANA',
      'FACETA_RESINA',
      'CLAREAMENTO_CASEIRO',
      'CLAREAMENTO_CONSULTORIO',
      'MICROABRASAO',
    ],
  },
  {
    label: 'Endodontia',
    items: [
      'TRATAMENTO_CANAL_UNIRRADICULAR',
      'TRATAMENTO_CANAL_BIRRADICULAR',
      'TRATAMENTO_CANAL_MULTIRRADICULAR',
      'RETRATAMENTO_CANAL',
    ],
  },
  {
    label: 'Periodontia',
    items: ['GENGIVECTOMIA', 'ENXERTO_GENGIVAL', 'CIRURGIA_PERIODONTAL'],
  },
  {
    label: 'Cirurgia',
    items: ['EXTRACAO_SIMPLES', 'EXTRACAO_DENTE_SISO', 'FRENECTOMIA', 'BIOPSIA'],
  },
  {
    label: 'Prótese',
    items: [
      'PROTESE_PARCIAL_REMOVIVEL',
      'PROTESE_TOTAL',
      'COROA_PORCELANA',
      'COROA_METALICA',
      'PONTE_FIXA',
      'INSTALACAO_IMPLANTE',
      'INSTALACAO_PROTESE_SOBRE_IMPLANTE',
      'ENXERTO_OSSEO',
    ],
  },
  {
    label: 'Ortodontia',
    items: [
      'APARELHO_METALICO',
      'APARELHO_ESTETICO',
      'APARELHO_INVISIVEL',
      'MANUTENCAO_ORTODONTICA',
      'CONTENCAO',
    ],
  },
  {
    label: 'Odontopediatria',
    items: ['COROA_PEDIATRICA', 'PULPOTOMIA'],
  },
];

const ITEMS_PER_PAGE = 10;

// Campos do formulário que exibem erro do backend (as demais chaves vão para o aviso geral)
const CAMPOS_API = ['nome', 'cnpj', 'registroANS', 'nomeContato', 'telefone', 'email', 'website', 'endereco.cep', 'prazoRecebimentoDias'] as const;

const emptyConvenio: Convenio = {
  nome: '',
  cnpj: '',
  registroANS: '',
  nomeContato: '',
  telefone: '',
  email: '',
  website: '',
  endereco: {
    cep: '',
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    estado: '',
  },
  tabelaDePrecos: '',
  percentualCobertura: 0,
  carenciaDias: 0,
  prazoRecebimentoDias: 30,
  dataInicioContrato: '',
  dataFimContrato: '',
  limiteConsultasMes: 0,
  coberturas: [],
  observacoes: '',
};

const CoberturasPicker = ({
  selected,
  onChange,
}: {
  selected: NomeProcedimentoEnum[];
  onChange: (next: NomeProcedimentoEnum[]) => void;
}) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggle = (proc: NomeProcedimentoEnum) => {
    const next = selected.includes(proc)
      ? selected.filter((p) => p !== proc)
      : [...selected, proc];
    onChange(next);
  };

  const toggleGroup = (group: ProcedureGroup) => {
    const allSelected = group.items.every((p) => selected.includes(p));
    if (allSelected) {
      onChange(selected.filter((p) => !group.items.includes(p)));
    } else {
      const toAdd = group.items.filter((p) => !selected.includes(p));
      onChange([...selected, ...toAdd]);
    }
  };

  const toggleExpand = (label: string) => {
    setExpanded((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <div className="space-y-2">
      {procedureGroups.map((group) => {
        const isExpanded = expanded[group.label] ?? false;
        const allSelected = group.items.every((p) => selected.includes(p));
        const someSelected =
          !allSelected && group.items.some((p) => selected.includes(p));
        const selectedCount = group.items.filter((p) =>
          selected.includes(p),
        ).length;

        return (
          <div
            key={group.label}
            className="border border-bokka-border rounded-lg overflow-hidden"
          >
            <div className="flex items-center gap-3 px-3 py-2.5 bg-bokka-surface-2">
              <button
                type="button"
                onClick={() => toggleExpand(group.label)}
                className="text-bokka-ink-3 hover:text-bokka-ink transition-colors"
              >
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4" strokeWidth={1.75} />
                ) : (
                  <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                )}
              </button>
              <label className="flex items-center gap-2 flex-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected;
                  }}
                  onChange={() => toggleGroup(group)}
                  className="w-4 h-4 rounded border-bokka-border-strong text-bokka-primary-text focus:ring-bokka-primary-ring accent-bokka-primary"
                />
                <span className="text-sm font-semibold text-bokka-ink">
                  {group.label}
                </span>
              </label>
              <span className="text-xs text-bokka-ink-3 tabular-nums">
                {selectedCount}/{group.items.length}
              </span>
            </div>
            {isExpanded && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 px-4 py-3">
                {group.items.map((proc) => (
                  <label
                    key={proc}
                    className="flex items-center gap-2 cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(proc)}
                      onChange={() => toggle(proc)}
                      className="w-3.5 h-3.5 rounded border-bokka-border-strong text-bokka-primary-text focus:ring-bokka-primary-ring accent-bokka-primary"
                    />
                    <span className="text-sm text-bokka-ink-2">
                      {nomeProcLabel[proc]}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const ConvenioForm = ({
  initial,
  origensTabela,
  onSubmit,
  onConcluido,
  onCancel,
  podeCadastro,
  podeTabela,
}: {
  initial: Convenio | null;
  /** CONVENIOS: dados do convênio. Sem ela (financeiro), os dados ficam só para consulta. */
  podeCadastro: boolean;
  /** TABELA_PRECOS: alterar, copiar e reajustar a tabela. Sem ela (recepção), a tabela fica só para consulta. */
  podeTabela: boolean;
  /** Outros convênios ativos com tabela, para copiar valores. */
  origensTabela: Convenio[];
  /** Cria (sem id) ou atualiza o convênio e devolve o gravado. */
  onSubmit: (values: Convenio, id: string | undefined) => Promise<Convenio>;
  onConcluido: (criado: boolean) => void;
  onCancel: () => void;
}) => {
  const [values, setValues] = useState<Convenio>(() => initial ?? emptyConvenio);
  const [campos, setCampos] = useState<CamposTabela>(() => tabelaParaCampos(initial?.tabelaValores));
  const [vigencia, setVigencia] = useState(initial?.tabelaVigenteDesde ?? '');
  const [errosTabela, setErrosTabela] = useState<Record<string, string>>({});
  // Convênio novo já gravado quando só a tabela falhou: o próximo envio atualiza em vez de criar de novo.
  const [idGravado, setIdGravado] = useState(initial?.id);
  // Tabela como está no servidor: base do reajuste e do aviso de alterações não salvas
  const [tabelaGravada, setTabelaGravada] = useState({
    itens: initial?.tabelaValores ?? [],
    vigencia: initial?.tabelaVigenteDesde ?? '',
    por: initial?.tabelaAlteradaPor ?? null,
    em: initial?.tabelaAlteradaEm ?? null,
  });
  const salvarTabelaM = useSalvarTabelaConvenio();
  const recarregarConvenio = useRecarregarConvenio();
  // 409 de alteração simultânea: traz a tabela do servidor para o formulário e mostra a mensagem
  const recarregarTabela = async (id: string, mensagem?: string) => {
    try {
      const atual = await recarregarConvenio(id);
      setCampos(tabelaParaCampos(atual.tabelaValores));
      setVigencia(atual.tabelaVigenteDesde ?? '');
      setTabelaGravada({
        itens: atual.tabelaValores ?? [],
        vigencia: atual.tabelaVigenteDesde ?? '',
        por: atual.tabelaAlteradaPor ?? null,
        em: atual.tabelaAlteradaEm ?? null,
      });
      setErrosTabela({});
    } catch {
      // Sem a releitura, fica o que está na tela; a mensagem abaixo orienta a tentar de novo
    }
    if (mensagem) setGlobalError(mensagem);
  };
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const set = <K extends keyof Convenio>(k: K, v: Convenio[K]) =>
    setValues((prev) => ({ ...prev, [k]: v }));

  const refNumero = useRef<HTMLInputElement>(null);

  const setEnd = (k: keyof Endereco, v: string) =>
    setValues((prev) => ({
      ...prev,
      endereco: { ...(prev.endereco ?? {}), [k]: v },
    }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGlobalError(null);

    const errosCliente = !podeCadastro ? {} : coletarErros({
      cnpj: validateCnpj(values.cnpj, { required: true }),
      telefone: validatePhone(values.telefone, { variant: 'servico' }),
      email: validateEmail(values.email),
      'endereco.cep': validateCep(values.endereco?.cep),
    });
    const prazo = values.prazoRecebimentoDias;
    if (podeCadastro && prazo != null && (!Number.isInteger(prazo) || prazo < 0 || prazo > 365)) {
      errosCliente.prazoRecebimentoDias = 'O prazo de recebimento deve ser de 0 a 365 dias.';
    }
    const lidos = camposParaItens(campos);
    const itens = lidos.itens;
    const errosItens = podeTabela ? lidos.erros : {};
    setErrors(errosCliente);
    setErrosTabela(errosItens);
    if (Object.keys(errosCliente).length) return;
    if (Object.keys(errosItens).length) {
      setGlobalError('Confira os valores destacados na tabela de valores.');
      return;
    }

    setSubmitting(true);
    let gravado: Convenio | null = null;
    try {
      // A tabela muda só pela rota própria (contrato-tabela-convenio, seção 2)
      const { tabelaValores: _t, tabelaVigenteDesde: _v, ...dados } = values;
      // Sem CONVENIOS os dados não são enviados: só a tabela é gravada
      gravado = podeCadastro || !initial ? await onSubmit(omitirVazios(dados), idGravado) : initial;
      setIdGravado(gravado.id);
      const vigenciaEnviada = vigencia || null;
      const mudouTabela =
        !mesmaTabela(itens, gravado.tabelaValores ?? []) || vigenciaEnviada !== (gravado.tabelaVigenteDesde ?? null);
      if (podeTabela && mudouTabela && gravado.id) {
        try {
          await salvarTabelaM.mutateAsync({ id: gravado.id, req: { tabelaVigenteDesde: vigenciaEnviada, itens } });
        } catch (err) {
          if (err instanceof ApiError && err.status === 409) {
            await recarregarTabela(gravado.id, `Os dados do convênio foram salvos, mas a tabela de valores não. ${err.friendlyMessage()}`);
            return;
          }
          const fe = err instanceof ApiError ? err.fieldErrors() : {};
          const { porProcedimento, outros } = errosPorProcedimento(fe, itens);
          setErrosTabela({ ...porProcedimento, ...(fe.tabelaVigenteDesde ? { tabelaVigenteDesde: fe.tabelaVigenteDesde } : {}) });
          setGlobalError(
            `Os dados do convênio foram salvos, mas a tabela de valores não. ${
              outros[0] ?? (err instanceof ApiError && !Object.keys(fe).length ? err.friendlyMessage() : 'Confira os valores destacados.')
            }`,
          );
          return;
        }
      }
      onConcluido(!initial?.id);
    } catch (err) {
      applyApiError(err, {
        campos: CAMPOS_API,
        setErrors,
        setGlobalError,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {globalError && (
        <div className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2">
          {globalError}
        </div>
      )}

      {!podeCadastro && (
        <p className="text-xs text-bokka-ink-3">
          Os dados do convênio são somente para consulta. A tabela de valores pode ser alterada.
        </p>
      )}

      {/* Sem CONVENIOS, os dados do convênio ficam desativados (o fieldset desativa os controles internos) */}
      <fieldset disabled={!podeCadastro} className="min-w-0 space-y-6">
      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">
          Dados do convênio
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Nome"
            required
            value={values.nome ?? ''}
            onChange={(e) => set('nome', e.target.value)}
            error={errors.nome}
            containerClassName="sm:col-span-2"
          />
          <CnpjInput
            label="CNPJ"
            required
            value={values.cnpj ?? ''}
            onChange={(v) => set('cnpj', v)}
            error={errors.cnpj}
          />
          <Input
            label="Registro ANS"
            value={values.registroANS ?? ''}
            onChange={(e) => set('registroANS', e.target.value)}
            error={errors.registroANS}
          />
          <Input
            label="Nome do contato"
            value={values.nomeContato ?? ''}
            onChange={(e) => set('nomeContato', e.target.value)}
            error={errors.nomeContato}
          />
          <PhoneInput
            label="Telefone"
            variant="servico"
            hint="Celular, fixo ou 0800/0300."
            value={values.telefone ?? ''}
            onChange={(v) => set('telefone', v)}
            error={errors.telefone}
          />
          <EmailInput
            label="E-mail"
            value={values.email ?? ''}
            onChange={(v) => set('email', v)}
            error={errors.email}
          />
          <Input
            label="Site"
            value={values.website ?? ''}
            onChange={(e) => set('website', e.target.value)}
            placeholder="https://"
            error={errors.website}
          />
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">
          Endereço
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
          <CampoCep
            value={values.endereco?.cep ?? ''}
            onChange={(v) => setEnd('cep', v)}
            endereco={values.endereco}
            aoPreencher={setEnd}
            refNumero={refNumero}
            error={errors['endereco.cep']}
            containerClassName="sm:col-span-2"
          />
          <Input
            label="Logradouro"
            value={values.endereco?.logradouro ?? ''}
            onChange={(e) => setEnd('logradouro', e.target.value)}
            containerClassName="sm:col-span-4"
          />
          <Input
            ref={refNumero}
            label="Número"
            value={values.endereco?.numero ?? ''}
            onChange={(e) => setEnd('numero', e.target.value)}
            containerClassName="sm:col-span-1"
          />
          <Input
            label="Complemento"
            value={values.endereco?.complemento ?? ''}
            onChange={(e) => setEnd('complemento', e.target.value)}
            containerClassName="sm:col-span-2"
          />
          <Input
            label="Bairro"
            value={values.endereco?.bairro ?? ''}
            onChange={(e) => setEnd('bairro', e.target.value)}
            containerClassName="sm:col-span-3"
          />
          <Input
            label="Cidade"
            value={values.endereco?.cidade ?? ''}
            onChange={(e) => setEnd('cidade', e.target.value)}
            containerClassName="sm:col-span-4"
          />
          <Input
            label="UF"
            maxLength={2}
            value={values.endereco?.estado ?? ''}
            onChange={(e) => setEnd('estado', e.target.value.toUpperCase())}
            containerClassName="sm:col-span-2"
          />
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">Contrato</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Tabela de preços"
            value={values.tabelaDePrecos ?? ''}
            onChange={(e) => set('tabelaDePrecos', e.target.value)}
            error={errors.tabelaDePrecos}
          />
          <Input
            label="Cobertura (%)"
            type="number"
            min={0}
            max={100}
            value={values.percentualCobertura ?? 0}
            onChange={(e) =>
              set('percentualCobertura', Number(e.target.value))
            }
            error={errors.percentualCobertura}
          />
          <Input
            label="Carência (dias)"
            type="number"
            min={0}
            value={values.carenciaDias ?? 0}
            onChange={(e) => set('carenciaDias', Number(e.target.value))}
            error={errors.carenciaDias}
          />
          <Input
            label="Início do contrato"
            type="date"
            value={values.dataInicioContrato ?? ''}
            onChange={(e) => set('dataInicioContrato', e.target.value)}
            error={errors.dataInicioContrato}
          />
          <Input
            label="Fim do contrato"
            type="date"
            value={values.dataFimContrato ?? ''}
            onChange={(e) => set('dataFimContrato', e.target.value)}
            error={errors.dataFimContrato}
          />
          <Input
            label="Limite consultas/mês"
            type="number"
            min={0}
            value={values.limiteConsultasMes ?? 0}
            onChange={(e) =>
              set('limiteConsultasMes', Number(e.target.value))
            }
            error={errors.limiteConsultasMes}
          />
          <Input
            label="Prazo de recebimento (dias)"
            type="number"
            min={0}
            max={365}
            value={values.prazoRecebimentoDias ?? ''}
            onChange={(e) => set('prazoRecebimentoDias', e.target.value === '' ? null : Number(e.target.value))}
            hint="Dias entre o atendimento e o vencimento da conta do convênio."
            error={errors.prazoRecebimentoDias}
          />
        </div>
      </section>

      </fieldset>

      <TabelaValoresConvenio
        somenteLeitura={!podeTabela}
        campos={campos}
        onCampos={setCampos}
        vigencia={vigencia}
        onVigencia={setVigencia}
        erros={errosTabela}
        origens={origensTabela.filter((o) => o.id !== idGravado)}
        desabilitado={submitting}
        acoes={
          <AcoesTabelaValores
            alvo={idGravado ? { tipo: 'convenio', id: idGravado } : null}
            itensGravados={tabelaGravada.itens}
            vigenciaAtual={tabelaGravada.vigencia || null}
            alteradaPor={tabelaGravada.por}
            alteradaEm={tabelaGravada.em}
            pendente={!mesmaTabela(camposParaItens(campos).itens, tabelaGravada.itens) || vigencia !== tabelaGravada.vigencia}
            onConflito={() => idGravado && void recarregarTabela(idGravado)}
            podeAlterar={podeTabela}
            onReajustado={(r) => {
              setCampos(tabelaParaCampos(r.itens));
              setVigencia(r.tabelaVigenteDesde ?? '');
              setTabelaGravada({
                itens: r.itens,
                vigencia: r.tabelaVigenteDesde ?? '',
                por: r.convenio?.tabelaAlteradaPor ?? null,
                em: r.convenio?.tabelaAlteradaEm ?? null,
              });
            }}
          />
        }
      />

      <fieldset disabled={!podeCadastro} className="min-w-0 space-y-6">
      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">
          Coberturas
        </h3>
        <CoberturasPicker
          selected={values.coberturas ?? []}
          onChange={(next) => set('coberturas', next)}
        />
      </section>

      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">
          Observações
        </h3>
        <Textarea
          value={values.observacoes ?? ''}
          onChange={(e) => set('observacoes', e.target.value)}
          placeholder="Anotações sobre o convênio..."
          rows={3}
        />
      </section>
      </fieldset>

      <div className="flex justify-end gap-3 pt-2 border-t border-bokka-border -mx-6 px-6 pt-4">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancelar
        </Button>
        <Button type="submit" loading={submitting}>
          {!podeCadastro ? 'Salvar tabela' : initial?.id ? 'Salvar alterações' : 'Cadastrar convênio'}
        </Button>
      </div>
    </form>
  );
};

export const ConveniosPage = () => {
  const termo = useTermoClinica();
  const [filter, setFilter] = useState<'todos' | 'ativos' | 'inativos'>(
    'todos',
  );
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<Convenio | null>(null);
  const [confirmar, setConfirmar] = useState<{
    id: string;
    nome: string;
  } | null>(null);

  const { hasPermissao } = useAuth();
  const podeCadastro = hasPermissao('CONVENIOS');
  const podeTabela = hasPermissao('TABELA_PRECOS');
  const conveniosQ = useConvenios();
  const criarM = useCriarConvenio();
  const atualizarM = useAtualizarConvenio();
  const inativarM = useInativarConvenio();
  const reativarM = useReativarConvenio();

  const todos = useMemo(() => conveniosQ.data ?? [], [conveniosQ.data]);

  const filtrados = useMemo(() => {
    let list = [...todos];
    if (filter === 'ativos') list = list.filter((c) => c.ativo);
    if (filter === 'inativos') list = list.filter((c) => !c.ativo);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          (c.nome ?? '').toLowerCase().includes(q) ||
          (c.cnpj ?? '').toLowerCase().includes(q) ||
          (c.registroANS ?? '').toLowerCase().includes(q),
      );
    }
    list.sort((a, b) => compararNomes(a.nome, b.nome));
    return list;
  }, [todos, filter, search]);

  const totalPages = Math.ceil(filtrados.length / ITEMS_PER_PAGE);
  const paginados = filtrados.slice(
    page * ITEMS_PER_PAGE,
    (page + 1) * ITEMS_PER_PAGE,
  );

  const stats = useMemo(() => {
    const ativos = todos.filter((c) => c.ativo).length;
    return { total: todos.length, ativos, inativos: todos.length - ativos };
  }, [todos]);

  const handleSubmit = (values: Convenio, id: string | undefined) =>
    id ? atualizarM.mutateAsync({ id, convenio: values }) : criarM.mutateAsync(values);

  const aoConcluir = (criado: boolean) => {
    bokkaToast.success(criado ? 'Convênio cadastrado.' : 'Convênio atualizado.');
    setFormOpen(false);
    setFormInitial(null);
  };

  const origensTabela = useMemo(
    () => todos.filter((c) => c.ativo && (c.tabelaValores ?? []).length > 0).sort((a, b) => compararNomes(a.nome, b.nome)),
    [todos],
  );

  const handleInativar = async () => {
    if (!confirmar) return;
    try {
      await inativarM.mutateAsync(confirmar.id);
      bokkaToast.success('Convênio inativado.');
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError
          ? err.friendlyMessage()
          : 'Não foi possível inativar o convênio. Tente novamente.',
      );
    } finally {
      setConfirmar(null);
    }
  };

  const handleReativar = async (id: string) => {
    try {
      await reativarM.mutateAsync(id);
      bokkaToast.success('Convênio reativado.');
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError
          ? err.friendlyMessage()
          : 'Não foi possível reativar o convênio. Tente novamente.',
      );
    }
  };

  const editarPorId = async (id: string) => {
    try {
      openEdit(await convenioService.buscarPorId(id));
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível carregar o convênio. Tente novamente.',
      );
    }
  };
  useEditarPorUrl(editarPorId);

  const openEdit = (c: Convenio) => {
    setFormInitial({
      id: c.id,
      nome: c.nome ?? '',
      cnpj: c.cnpj ?? '',
      registroANS: c.registroANS ?? '',
      nomeContato: c.nomeContato ?? '',
      telefone: c.telefone ?? '',
      email: c.email ?? '',
      website: c.website ?? '',
      endereco: {
        cep: c.endereco?.cep ?? '',
        logradouro: c.endereco?.logradouro ?? '',
        numero: c.endereco?.numero ?? '',
        complemento: c.endereco?.complemento ?? '',
        bairro: c.endereco?.bairro ?? '',
        cidade: c.endereco?.cidade ?? '',
        estado: c.endereco?.estado ?? '',
      },
      tabelaDePrecos: c.tabelaDePrecos ?? '',
      percentualCobertura: c.percentualCobertura ?? 0,
      carenciaDias: c.carenciaDias ?? 0,
      dataInicioContrato: c.dataInicioContrato ?? '',
      dataFimContrato: c.dataFimContrato ?? '',
      limiteConsultasMes: c.limiteConsultasMes ?? 0,
      coberturas: c.coberturas ?? [],
      observacoes: c.observacoes ?? '',
      tabelaValores: c.tabelaValores ?? [],
      tabelaVigenteDesde: c.tabelaVigenteDesde ?? null,
      prazoRecebimentoDias: c.prazoRecebimentoDias ?? 30,
    });
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-bokka-ink tracking-tight">
            Convênios
          </h1>
          <p className="text-sm text-bokka-ink-3 mt-1">
            Convênios que {termo.suaTermo} atende.
          </p>
        </div>
        {podeCadastro && (
          <Button
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setFormInitial(null);
              setFormOpen(true);
            }}
          >
            Novo convênio
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-bokka-surface border border-bokka-border rounded-2xl p-4">
          <p className="text-xs font-semibold text-bokka-ink-3">Total</p>
          <p className="text-2xl font-bold text-bokka-ink mt-1 tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="bg-bokka-surface border border-bokka-border rounded-2xl p-4">
          <p className="text-xs font-semibold text-bokka-ink-3">Ativos</p>
          <p className="text-2xl font-bold text-bokka-success-ink mt-1 tabular-nums">
            {stats.ativos}
          </p>
        </div>
        <div className="bg-bokka-surface border border-bokka-border rounded-2xl p-4">
          <p className="text-xs font-semibold text-bokka-ink-3">Inativos</p>
          <p className="text-2xl font-bold text-bokka-ink-3 mt-1 tabular-nums">
            {stats.inativos}
          </p>
        </div>
      </div>

      <Card padded={false}>
        <div className="p-4 border-b border-bokka-border flex flex-wrap items-center gap-3">
          <select
            value={filter}
            onChange={(e) => { setFilter(e.target.value as typeof filter); setPage(0); }}
            className="text-sm bg-bokka-surface-2 border border-bokka-field-edge rounded-lg px-3 h-9 text-bokka-ink outline-none focus:border-bokka-primary-ring"
          >
            <option value="todos">Todos</option>
            <option value="ativos">Ativos</option>
            <option value="inativos">Inativos</option>
          </select>
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-bokka-ink-3" />
            <input
              type="text"
              placeholder="Buscar por nome, CNPJ ou registro ANS..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full text-sm bg-bokka-surface-2 border border-bokka-field-edge rounded-lg pl-9 pr-3 h-9 placeholder:text-bokka-ink-3 outline-none focus:border-bokka-primary-ring"
            />
          </div>
        </div>

        {conveniosQ.isLoading ? (
          <div className="p-5 space-y-3">
            <Skeleton className="h-20 w-full" rounded="xl" />
            <Skeleton className="h-20 w-full" rounded="xl" />
            <Skeleton className="h-20 w-full" rounded="xl" />
          </div>
        ) : filtrados.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="w-6 h-6" strokeWidth={1.75} />}
            title="Nenhum convênio encontrado"
            description={
              search.trim()
                ? 'Nenhum resultado para os critérios informados.'
                : `Cadastre o primeiro convênio ${termo.daSuaTermo}.`
            }
            action={
              !search.trim() && podeCadastro ? (
                <Button
                  icon={<Plus className="w-4 h-4" />}
                  onClick={() => {
                    setFormInitial(null);
                    setFormOpen(true);
                  }}
                >
                  Cadastrar convênio
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="divide-y divide-bokka-border">
              {paginados.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-4 px-5 py-4 hover:bg-bokka-surface-3/50 transition-colors cursor-pointer"
                  onClick={() => openEdit(c)}
                >
                  <div className="w-10 h-10 rounded-full bg-bokka-primary-soft text-bokka-primary-text flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-bokka-ink truncate">
                        {c.nome}
                      </span>
                      <Badge tone={c.ativo ? 'success' : 'neutral'} dot>
                        {c.ativo ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                      <span className="text-xs text-bokka-ink-3 tabular-nums">
                        {c.cnpj ? formatCnpj(c.cnpj) : 'CNPJ não informado'}
                      </span>
                      {c.registroANS && (
                        <span className="text-xs text-bokka-ink-3">
                          ANS {c.registroANS}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {c.percentualCobertura != null &&
                        c.percentualCobertura > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-bokka-primary-soft text-bokka-primary-text text-[10px] font-semibold">
                            <Percent
                              className="w-3 h-3"
                              strokeWidth={1.75}
                            />
                            {c.percentualCobertura}%
                          </span>
                        )}
                      {(c.coberturas ?? []).length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-bokka-surface-3 text-bokka-ink-3 text-[10px] font-semibold">
                          {c.coberturas!.length} procedimento
                          {c.coberturas!.length !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="hidden sm:flex items-center gap-4 text-xs text-bokka-ink-3 shrink-0">
                    {c.telefone && (
                      <span className="tabular-nums">
                        {formatPhone(c.telefone)}
                      </span>
                    )}
                    {c.dataFimContrato && (
                      <span className="tabular-nums">
                        Vigência até {formatDate(c.dataFimContrato)}
                      </span>
                    )}
                  </div>

                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {c.ativo ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-primary-soft hover:text-bokka-primary-text transition-colors"
                          title={podeCadastro ? 'Editar' : 'Tabela de valores'}
                        >
                          <Pencil
                            className="w-3.5 h-3.5"
                            strokeWidth={1.75}
                          />
                        </button>
                        {podeCadastro && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmar({
                              id: c.id!,
                              nome: c.nome ?? '',
                            })
                          }
                          className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink transition-colors"
                          title="Inativar"
                        >
                          <Trash2
                            className="w-3.5 h-3.5"
                            strokeWidth={1.75}
                          />
                        </button>
                        )}
                      </>
                    ) : podeCadastro ? (
                      <button
                        type="button"
                        onClick={() => handleReativar(c.id!)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-success-soft hover:text-bokka-success-ink transition-colors"
                        title="Reativar"
                      >
                        <RotateCcw
                          className="w-3.5 h-3.5"
                          strokeWidth={1.75}
                        />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={filtrados.length}
              onPageChange={setPage}
              itemName="convênios"
            />
          </>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setFormInitial(null);
        }}
        title={formInitial?.id ? 'Editar convênio' : 'Novo convênio'}
        subtitle={
          formInitial?.id
            ? podeCadastro
              ? 'Atualize os dados do convênio.'
              : 'Consulte os dados e altere a tabela de valores.'
            : 'Preencha os dados para cadastrar.'
        }
        size="xl"
      >
        <ConvenioForm
          initial={formInitial}
          onCancel={() => {
            setFormOpen(false);
            setFormInitial(null);
          }}
          origensTabela={origensTabela}
          onSubmit={handleSubmit}
          onConcluido={aoConcluir}
          podeCadastro={podeCadastro}
          podeTabela={podeTabela}
        />
      </Modal>

      <ConfirmModal
        open={!!confirmar}
        onClose={() => setConfirmar(null)}
        title="Inativar convênio"
        message={`Tem certeza que deseja inativar ${confirmar?.nome}? O cadastro poderá ser reativado posteriormente.`}
        confirmLabel="Inativar"
        danger
        onConfirm={handleInativar}
      />
    </div>
  );
};

import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { CurrencyInput, Input, Select, Textarea } from '../../components/ui/Field';
import { ApiError } from '../../lib/api';
import { useDentistasAtivos } from '../../services/dentistaService';
import { PacienteCombobox } from '../../components/PacienteCombobox';
import { usePaciente } from '../../services/pacienteService';
import { cn, compararNomes, formatCro, ordenarPorNome } from '../../lib/utils';
import { useProcedimentosAprovados } from '../../services/agendamentoService';
import { resumoParcelas } from '../../lib/parcelamento';
import { nomeProcLabel } from '../../lib/procedimentoLabels';
import { tipoAgendamentoLabel } from '../../lib/agendamentoLabels';
import type {
  Agendamento,
  NomeProcedimentoEnum,
  ProcedimentoAprovado,
  StatusAgendamentoEnum,
  TipoAgendamentoEnum,
  TipoPagamentoProcedimentoEnum,
} from '../../types';

const tipoPagamentoOptions: { value: TipoPagamentoProcedimentoEnum; label: string }[] = [
  { value: 'A_VISTA', label: 'À vista' },
  { value: 'PARCELADO', label: 'Parcelado' },
];

const parcelaOptions = Array.from({ length: 23 }, (_, i) => ({
  value: String(i + 2),
  label: `${i + 2}x`,
}));

const nomeProcedimentoOptions = (
  Object.entries(nomeProcLabel) as [NomeProcedimentoEnum, string][]
)
  .map(([value, label]) => ({ value, label }))
  .sort((a, b) => compararNomes(a.label, b.label));

const tipoAgendamentoOptions = (
  Object.entries(tipoAgendamentoLabel) as [TipoAgendamentoEnum, string][]
).map(([value, label]) => ({ value, label }));

interface AgendamentoFormProps {
  initial: Agendamento | null;
  onSubmit: (ag: Agendamento) => Promise<void>;
  onCancel: () => void;
}

const emptyAgendamento: Agendamento = {
  pacienteId: '',
  dentistaId: '',
  dataHoraInicio: '',
  dataHoraFim: '',
  status: 'AGENDADO' as StatusAgendamentoEnum,
  tipoAgendamento: 'AVALIACAO',
  observacoes: '',
};

const statusOptions = [
  { value: 'AGENDADO', label: 'Agendado' },
  { value: 'CONFIRMADO', label: 'Confirmado' },
  { value: 'EM_ATENDIMENTO', label: 'Em atendimento' },
  { value: 'REALIZADO', label: 'Realizado' },
  { value: 'FALTOU', label: 'Faltou' },
  { value: 'CANCELADO', label: 'Cancelado' },
];

// Converte "2026-08-02T10:00" (input datetime-local) para ISO com segundos
const toIso = (v: string) => (v ? `${v}:00` : '');
// Converte ISO para o formato do input
const fromIso = (v?: string) => (v ? v.slice(0, 16) : '');

const Opcao = ({ marcado, onEscolher, titulo, apoio }: { marcado: boolean; onEscolher: () => void; titulo: string; apoio: string }) => (
  <label
    className={cn(
      'flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5',
      marcado ? 'border-bokka-primary bg-bokka-primary-soft' : 'border-bokka-field-edge',
    )}
  >
    <input type="radio" name="procedimentoAprovado" required checked={marcado} onChange={onEscolher} className="mt-0.5 h-4 w-4 accent-bokka-primary" />
    <span className="min-w-0">
      <span className="block text-sm font-semibold text-bokka-ink">{titulo}</span>
      <span className="block text-xs text-bokka-ink-3">{apoio}</span>
    </span>
  </label>
);

export const AgendamentoForm = ({ initial, onSubmit, onCancel }: AgendamentoFormProps) => {
  const [values, setValues] = useState<Agendamento>(() => ({
    ...emptyAgendamento,
    ...(initial ?? {}),
    dataHoraInicio: fromIso(initial?.dataHoraInicio),
    dataHoraFim: fromIso(initial?.dataHoraFim),
  }));
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const dentistasQ = useDentistasAtivos();
  const pacienteSelecionadoQ = usePaciente(values.pacienteId || undefined);

  const isConveniado = pacienteSelecionadoQ.data?.tipoPaciente === 'CONVENIO';

  // Procedimentos já aprovados em orçamento: escolher um agenda sem criar outro lançamento
  const ehProcedimento = values.tipoAgendamento === 'PROCEDIMENTO';
  const aprovadosQ = useProcedimentosAprovados(ehProcedimento ? values.pacienteId || undefined : undefined);
  const aprovados = ehProcedimento ? (aprovadosQ.data ?? []) : [];
  const aprovado = aprovados.find((p) => p.id === values.procedimentoId);
  const [outro, setOutro] = useState(false);
  const editando = !!initial?.id;
  // O procedimento da consulta em edição é um aprovado? Lido pelo paciente original, mesmo que ele seja trocado
  const originalQ = useProcedimentosAprovados(editando && initial.procedimentoId ? initial.pacienteId : undefined);
  const eraAprovado = !!originalQ.data?.some((p) => p.id === initial?.procedimentoId);
  // Numa consulta nova, com aprovados, nada se preenche antes de a pessoa escolher
  const falta = aprovados.length > 0 && !editando && !aprovado && !outro;
  // Na edição o servidor não cria nem altera lançamento: nome, valor e pagamento só se pedem ao criar
  const novoLancamento = ehProcedimento && !editando && !aprovado && !falta;
  const showPagamento = novoLancamento && !!values.pacienteId && !isConveniado;
  const falhouAprovados = ehProcedimento && (aprovadosQ.isError || originalQ.isError);

  const escolherAprovado = (p: ProcedimentoAprovado) => {
    setOutro(false);
    setValues((prev) => ({
      ...prev,
      procedimentoId: p.id,
      nomeProcedimento: p.nomeProcedimento,
      dentistaId: (dentistasQ.data ?? []).some((d) => d.id === p.dentistaId) ? p.dentistaId! : prev.dentistaId,
    }));
  };

  const escolherOutro = () => {
    setOutro(true);
    setValues((prev) => ({ ...prev, procedimentoId: undefined, nomeProcedimento: undefined }));
  };

  const manterAtual = () =>
    setValues((prev) => ({ ...prev, procedimentoId: initial?.procedimentoId, nomeProcedimento: initial?.nomeProcedimento }));

  const trocarPaciente = (id: string) => {
    if (id === values.pacienteId) return;
    setOutro(false);
    // A escolha é do paciente anterior. Na consulta comum em edição, o procedimento atual continua ligado
    const manter = editando && !eraAprovado;
    setValues((prev) => ({
      ...prev,
      pacienteId: id,
      procedimentoId: manter ? initial.procedimentoId : undefined,
      nomeProcedimento: manter ? initial.nomeProcedimento : undefined,
    }));
  };

  const dentistaOptions = [
    { value: '', label: 'Selecione um dentista' },
    ...ordenarPorNome(dentistasQ.data ?? [], (d) => d.nomeCompleto).map((d) => ({
      value: d.id,
      label: d.cro ? `Dr(a). ${d.nomeCompleto} · ${formatCro(d.cro)}` : `Dr(a). ${d.nomeCompleto}`,
    })),
  ];

  const set = <K extends keyof Agendamento>(k: K, v: Agendamento[K]) =>
    setValues((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setGlobalError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        ...values,
        dataHoraInicio: toIso(values.dataHoraInicio),
        dataHoraFim: toIso(values.dataHoraFim),
        // Só envia o nome do procedimento se for tipo PROCEDIMENTO
        nomeProcedimento: ehProcedimento ? (aprovado?.nomeProcedimento ?? values.nomeProcedimento) : undefined,
        // Campos financeiros só quando aplicáveis (paciente particular + procedimento)
        valor: showPagamento ? values.valor : undefined,
        tipoPagamento: showPagamento ? (values.tipoPagamento ?? 'A_VISTA') : undefined,
        numeroParcelas:
          showPagamento && values.tipoPagamento === 'PARCELADO'
            ? (values.numeroParcelas ?? 2)
            : undefined,
        dataPrimeiroPagamento: showPagamento ? values.dataPrimeiroPagamento : undefined,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        const fe = err.fieldErrors();
        if (Object.keys(fe).length) setErrors(fe);
        else setGlobalError(err.friendlyMessage());
      } else {
        setGlobalError('Não foi possível salvar o agendamento.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {globalError && (
        <div className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2">
          {globalError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <PacienteCombobox
          required
          value={values.pacienteId}
          onChange={trocarPaciente}
          error={errors.pacienteId}
          containerClassName="sm:col-span-2"
        />
        <Select
          label="Dentista"
          required
          value={values.dentistaId}
          onChange={(e) => set('dentistaId', e.target.value)}
          options={dentistaOptions}
          error={errors.dentistaId}
          hint={aprovado?.dentistaId && aprovado.dentistaId === values.dentistaId ? 'Preenchido pelo procedimento aprovado. Pode ser alterado.' : undefined}
          containerClassName="sm:col-span-2"
          disabled={dentistasQ.isLoading}
        />

        <Select
          label="Tipo de agendamento"
          required
          value={values.tipoAgendamento ?? 'AVALIACAO'}
          onChange={(e) =>
            set('tipoAgendamento', e.target.value as TipoAgendamentoEnum)
          }
          options={tipoAgendamentoOptions}
          error={errors.tipoAgendamento}
          containerClassName={
            novoLancamento && aprovados.length === 0 ? '' : 'sm:col-span-2'
          }
        />
        {aprovados.length > 0 && (
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm font-semibold text-bokka-ink">
              Procedimento <span className="text-bokka-danger">*</span>
            </legend>
            <div className="space-y-2">
              {aprovados.map((p) => (
                <Opcao
                  key={p.id}
                  marcado={aprovado?.id === p.id}
                  onEscolher={() => escolherAprovado(p)}
                  titulo={`${nomeProcLabel[p.nomeProcedimento]}${p.dente ? ` · Dente ${p.dente}` : ''}`}
                  apoio={`Aprovado${p.dentistaNome ? ` · ${p.dentistaNome}` : ''}`}
                />
              ))}
              {!editando && (
                <Opcao
                  marcado={!aprovado && outro}
                  onEscolher={escolherOutro}
                  titulo="Outro procedimento"
                  apoio="Cria um novo lançamento, com valor e pagamento."
                />
              )}
              {editando && !eraAprovado && (
                <Opcao
                  marcado={!aprovado}
                  onEscolher={manterAtual}
                  titulo="Manter o procedimento atual"
                  apoio="A consulta continua como está."
                />
              )}
            </div>
            {aprovado && (
              <p className="mt-2 rounded-md border border-bokka-primary/15 bg-bokka-primary-soft/50 px-3 py-2 text-xs text-bokka-primary-text">
                Este procedimento já foi aprovado. O agendamento não gera novo lançamento.
              </p>
            )}
          </fieldset>
        )}
        {falhouAprovados && (
          <div role="alert" className="sm:col-span-2 rounded-md border border-bokka-warning/30 bg-bokka-warning-soft px-3 py-2 text-xs text-bokka-warning-ink">
            <p>
              Não foi possível verificar se há procedimento aprovado em orçamento. Tente novamente antes de salvar, para
              não lançar e cobrar o mesmo item duas vezes.
            </p>
            <Button type="button" size="sm" variant="secondary" className="mt-2" onClick={() => void Promise.all([aprovadosQ.refetch(), editando && initial.procedimentoId ? originalQ.refetch() : null])}>
              Tentar novamente
            </Button>
          </div>
        )}
        {editando && ehProcedimento && aprovados.length === 0 && (
          <p className="sm:col-span-2 text-sm text-bokka-ink-2">
            Procedimento: {values.nomeProcedimento ? nomeProcLabel[values.nomeProcedimento] : 'não informado'}. Valor e
            pagamento são alterados na ficha do paciente.
          </p>
        )}
        {novoLancamento && (
          <Select
            label="Procedimento"
            required
            value={values.nomeProcedimento ?? ''}
            onChange={(e) =>
              set(
                'nomeProcedimento',
                (e.target.value || undefined) as NomeProcedimentoEnum | undefined,
              )
            }
            options={[
              { value: '', label: 'Selecione o procedimento' },
              ...nomeProcedimentoOptions,
            ]}
            error={errors.nomeProcedimento}
            hint="Será criado automaticamente na aba Procedimentos do paciente."
            containerClassName={aprovados.length > 0 ? 'sm:col-span-2' : ''}
          />
        )}

        {showPagamento && (
          <>
            <CurrencyInput
              label="Valor do procedimento"
              value={values.valor}
              onChange={(v) => set('valor', v)}
              error={errors.valor}
            />
            <Select
              label="Tipo de pagamento"
              value={values.tipoPagamento ?? 'A_VISTA'}
              onChange={(e) =>
                set('tipoPagamento', e.target.value as TipoPagamentoProcedimentoEnum)
              }
              options={tipoPagamentoOptions}
              error={errors.tipoPagamento}
            />
            <Input
              label="Data do primeiro pagamento"
              type="date"
              value={values.dataPrimeiroPagamento ?? ''}
              onChange={(e) => set('dataPrimeiroPagamento', e.target.value)}
              error={errors.dataPrimeiroPagamento}
              containerClassName={
                values.tipoPagamento === 'PARCELADO' ? '' : 'sm:col-span-2'
              }
            />
            {values.tipoPagamento === 'PARCELADO' && (
              <Select
                label="Número de parcelas"
                required
                value={String(values.numeroParcelas ?? 2)}
                onChange={(e) => set('numeroParcelas', parseInt(e.target.value, 10))}
                options={parcelaOptions}
                hint={
                  values.valor && values.numeroParcelas
                    ? resumoParcelas(values.valor, values.numeroParcelas)
                    : 'Até 24 parcelas'
                }
                error={errors.numeroParcelas}
              />
            )}
          </>
        )}

        {ehProcedimento && isConveniado && !aprovado && (
          <div className="sm:col-span-2 text-xs text-bokka-ink-3 bg-bokka-primary-soft/50 border border-bokka-primary/15 rounded-md px-3 py-2">
            Paciente de convênio: a cobrança é feita pelo convênio.
          </div>
        )}

        <Input
          label="Início"
          type="datetime-local"
          required
          value={values.dataHoraInicio}
          onChange={(e) => set('dataHoraInicio', e.target.value)}
          error={errors.dataHoraInicio}
        />
        <Input
          label="Término"
          type="datetime-local"
          required
          value={values.dataHoraFim}
          onChange={(e) => set('dataHoraFim', e.target.value)}
          error={errors.dataHoraFim}
        />
        <Select
          label="Status"
          required
          value={values.status}
          onChange={(e) => set('status', e.target.value as StatusAgendamentoEnum)}
          options={statusOptions}
          containerClassName="sm:col-span-2"
        />
        <Textarea
          label="Observações"
          hint="Não inclua informações clínicas. Use a Evolução, na ficha do paciente."
          value={values.observacoes ?? ''}
          onChange={(e) => set('observacoes', e.target.value)}
          rows={3}
          containerClassName="sm:col-span-2"
        />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-bokka-border -mx-6 px-6 max-sm:sticky max-sm:bottom-0 max-sm:-mb-6 max-sm:pb-4 max-sm:bg-bokka-surface max-sm:z-10">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancelar
        </Button>
        {/* Espera a lista de aprovados: enviar antes criaria um lançamento repetido */}
        <Button type="submit" loading={submitting} disabled={[aprovadosQ, originalQ].some((q) => q.isPending && q.fetchStatus !== 'idle')}>
          {initial?.id ? 'Salvar alterações' : 'Agendar consulta'}
        </Button>
      </div>
    </form>
  );
};

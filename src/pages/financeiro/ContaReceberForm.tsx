import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { CurrencyInput, Input, Select, Textarea } from '../../components/ui/Field';
import { ApiError } from '../../lib/api';
import { PacienteCombobox } from '../../components/PacienteCombobox';
import { CampoDentista } from '../../components/CampoDentista';
import { useOpcoesDentista } from '../../hooks/useOpcoesDentista';
import { NOME_ORIGEM_PERCENTUAL, percentualComissao } from '../../lib/relatorioComissoes';
import { deCentavos } from '../../lib/dinheiro';
import { formatCurrency } from '../../lib/utils';
import { resumoParcelas } from '../../lib/parcelamento';
import { OPCOES_FORMA_PAGAMENTO } from '../../lib/formaPagamento';
import type {
  ContaReceber,
  FormaPagamentoEnum,
  StatusFinanceiroEnum,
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

interface ContaReceberFormProps {
  initial: ContaReceber | null;
  onSubmit: (c: ContaReceber) => Promise<void>;
  onCancel: () => void;
}

const empty: ContaReceber = {
  pacienteId: '',
  descricao: '',
  valorTotal: 0,
  valorPago: 0,
  formaPagamento: 'DINHEIRO' as FormaPagamentoEnum,
  dataVencimento: '',
  status: 'PENDENTE' as StatusFinanceiroEnum,
};


const statusOptions = [
  { value: 'PENDENTE', label: 'Pendente' },
  { value: 'PAGO', label: 'Paga' },
  { value: 'ATRASADO', label: 'Atrasada' },
  { value: 'CANCELADO', label: 'Cancelada' },
];

export const ContaReceberForm = ({ initial, onSubmit, onCancel }: ContaReceberFormProps) => {
  const [values, setValues] = useState<ContaReceber>(() => ({
    ...empty,
    ...(initial ?? {}),
    dataVencimento: initial?.dataVencimento?.slice(0, 10) ?? '',
  }));
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const dentistas = useOpcoesDentista(initial?.dentistaId);
  const dentistaInicial = initial?.dentistaId ?? '';
  const trocouDentista = (values.dentistaId ?? '') !== dentistaInicial;

  /**
   * Na edição o dentista sempre vai (vazio desvincula); na criação só vai escolhido (sem ele, a conta herda o do
   * procedimento). Sem a lista de dentistas, o campo não aparece e o vínculo atual não muda. O percentual é só leitura.
   */
  const montarEnvio = (): ContaReceber => {
    const {
      percentualComissaoAplicado: _percentual,
      origemPercentualComissao: _origem,
      valorFixoComissaoCentavos: _fixo,
      valorFixoDaParcelaCentavos: _fixoParcela,
      valorGlosado: _glosado,
      dentistaId,
      ...resto
    } = values;
    void _percentual;
    void _origem;
    void _fixo;
    void _fixoParcela;
    void _glosado;
    if (!dentistas.disponivel) return resto;
    if (initial?.id) return { ...resto, dentistaId: dentistaId ?? '' };
    return dentistaId ? { ...resto, dentistaId } : resto;
  };

  const dicaDentista = trocouDentista
    ? initial?.id && values.dentistaId
      ? 'Ao salvar, a comissão desta conta passa a usar as regras do novo dentista.'
      : values.dentistaId
        ? 'Usado nas comissões e no faturamento por dentista.'
        : 'Sem dentista, a conta fica fora das comissões.'
    : initial?.id && initial.dentistaId
      ? initial.valorFixoComissaoCentavos != null
        ? `Comissão registrada nesta conta: ${formatCurrency(deCentavos(initial.valorFixoComissaoCentavos))} (valor fixo${initial.origemPercentualComissao ? `, ${NOME_ORIGEM_PERCENTUAL[initial.origemPercentualComissao].toLowerCase()}` : ''})${initial.valorFixoDaParcelaCentavos != null && (initial.numeroParcelas ?? 1) > 1 ? `; ${formatCurrency(deCentavos(initial.valorFixoDaParcelaCentavos))} nesta parcela` : ''}.`
        : initial.percentualComissaoAplicado == null
        ? 'Esta conta usa o percentual padrão do dentista nas comissões.'
        : `Comissão registrada nesta conta: ${percentualComissao(initial.percentualComissaoAplicado)}${initial.origemPercentualComissao ? ` (${NOME_ORIGEM_PERCENTUAL[initial.origemPercentualComissao].toLowerCase()})` : ''}.`
      : 'Opcional. Usado nas comissões e no faturamento por dentista.';

  const set = <K extends keyof ContaReceber>(k: K, v: ContaReceber[K]) =>
    setValues((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setGlobalError(null);
    setSubmitting(true);
    try {
      await onSubmit(montarEnvio());
    } catch (err) {
      if (err instanceof ApiError) {
        const fe = err.fieldErrors();
        if (Object.keys(fe).length) setErrors(fe);
        else setGlobalError(err.friendlyMessage());
      } else {
        setGlobalError('Não foi possível salvar a receita.');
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
          onChange={(id) => set('pacienteId', id)}
          error={errors.pacienteId}
          containerClassName="sm:col-span-2"
        />
        <Input
          label="Descrição"
          required
          value={values.descricao}
          onChange={(e) => set('descricao', e.target.value)}
          placeholder="Ex.: Restauração dente 26"
          error={errors.descricao}
          containerClassName="sm:col-span-2"
        />
        {dentistas.disponivel && (
          <CampoDentista
            valor={values.dentistaId}
            onChange={(id) => set('dentistaId', id)}
            dentistas={dentistas}
            hint={dicaDentista}
            error={errors.dentistaId}
            containerClassName="sm:col-span-2"
          />
        )}
        <CurrencyInput
          label="Valor total"
          required
          value={values.valorTotal}
          onChange={(v) => set('valorTotal', v ?? 0)}
          error={errors.valorTotal}
        />
        <Input
          label="Primeiro vencimento"
          type="date"
          required
          value={values.dataVencimento}
          onChange={(e) => set('dataVencimento', e.target.value)}
          error={errors.dataVencimento}
        />
        <Select
          label="Forma de pagamento"
          required
          value={values.formaPagamento}
          onChange={(e) => set('formaPagamento', e.target.value as FormaPagamentoEnum)}
          options={OPCOES_FORMA_PAGAMENTO}
        />
        <Select
          label="Tipo de pagamento"
          value={values.tipoPagamento ?? 'A_VISTA'}
          onChange={(e) =>
            set('tipoPagamento', e.target.value as TipoPagamentoProcedimentoEnum)
          }
          options={tipoPagamentoOptions}
        />
        {values.tipoPagamento === 'PARCELADO' && (
          <Select
            label="Número de parcelas"
            required
            value={String(values.numeroParcelas ?? 2)}
            onChange={(e) => set('numeroParcelas', parseInt(e.target.value, 10))}
            options={parcelaOptions}
            hint={
              values.valorTotal && values.numeroParcelas
                ? `${resumoParcelas(values.valorTotal, values.numeroParcelas)} · 1 cobrança por mês`
                : 'Cria uma cobrança por mês a partir do primeiro vencimento'
            }
            containerClassName="sm:col-span-2"
          />
        )}
        <Select
          label="Status inicial"
          required
          value={values.status}
          onChange={(e) => set('status', e.target.value as StatusFinanceiroEnum)}
          options={statusOptions}
          containerClassName={values.tipoPagamento === 'PARCELADO' ? 'sm:col-span-2' : ''}
        />
        <Textarea
          label="Observações"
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
        <Button type="submit" loading={submitting}>
          {initial?.id ? 'Salvar alterações' : 'Salvar receita'}
        </Button>
      </div>
    </form>
  );
};

import { CurrencyInput, Input, Select } from '../../../components/ui/Field';
import { deCentavos, paraCentavos } from '../../../lib/dinheiro';
import { OPCOES_FORMA_PAGAMENTO } from '../../../lib/formaPagamento';
import { dividirSaldo, MAXIMO_DE_PARCELAS } from '../../../lib/orcamento';
import { resumoParcelas } from '../../../lib/parcelamento';
import type { FormaPagamentoEnum } from '../../../types';
import type { EstadoEditor } from './estadoEditor';

export type Condicoes = Pick<
  EstadoEditor,
  'entrada' | 'vencimentoEntrada' | 'numeroParcelas' | 'primeiroVencimento' | 'forma'
>;

interface Props {
  valor: Condicoes;
  onValor: <K extends keyof Condicoes>(campo: K, v: EstadoEditor[K]) => void;
  totalCentavos: number;
  /** Erro pelo nome do campo na API, por exemplo "pagamento.numeroParcelas". */
  erro: (campo: string) => string | undefined;
}

/** Entrada, vencimentos, parcelas e forma. Devolve só os campos: quem usa define a grade em volta. */
export const CondicoesPagamento = ({ valor, onValor, totalCentavos, erro }: Props) => {
  const entrada = paraCentavos(valor.entrada);
  const saldo = Math.max(0, totalCentavos - entrada);
  const opcoesParcelas = Array.from({ length: MAXIMO_DE_PARCELAS }, (_, i) => {
    const n = i + 1;
    let rotulo = `${n}x`;
    if (saldo > 0) {
      try {
        dividirSaldo(saldo, n);
        rotulo = resumoParcelas(deCentavos(saldo), n);
      } catch {
        rotulo = `${n}x (saldo insuficiente)`;
      }
    }
    return { value: String(n), label: rotulo };
  });

  return (
    <>
      <CurrencyInput
        label="Entrada"
        value={valor.entrada}
        onChange={(v) => onValor('entrada', v)}
        error={erro('pagamento.entradaCentavos')}
      />
      <Input
        label="Vencimento da entrada"
        type="date"
        value={entrada ? valor.vencimentoEntrada : ''}
        onChange={(e) => onValor('vencimentoEntrada', e.target.value)}
        disabled={!entrada}
        hint={entrada ? undefined : 'Sem entrada.'}
        error={erro('pagamento.vencimentoEntrada')}
      />
      <Select
        label="Parcelas do saldo"
        value={String(valor.numeroParcelas)}
        onChange={(e) => onValor('numeroParcelas', Number(e.target.value))}
        options={opcoesParcelas}
        error={erro('pagamento.numeroParcelas')}
      />
      <Input
        label="Primeiro vencimento"
        type="date"
        value={valor.primeiroVencimento}
        onChange={(e) => onValor('primeiroVencimento', e.target.value)}
        hint="Demais parcelas a cada mês."
        error={erro('pagamento.primeiroVencimento')}
      />
      <Select
        label="Forma de pagamento"
        value={valor.forma}
        placeholder="Selecione"
        onChange={(e) => onValor('forma', e.target.value as FormaPagamentoEnum)}
        options={OPCOES_FORMA_PAGAMENTO}
        error={erro('pagamento.formaPagamento')}
      />
    </>
  );
};

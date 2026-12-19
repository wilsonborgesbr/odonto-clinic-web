import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Field';
import { ApiError } from '../../lib/api';
import { ehFormaPagamento, OPCOES_FORMA_PAGAMENTO } from '../../lib/formaPagamento';
import { formatCurrency, formatDescricaoFinanceira } from '../../lib/utils';
import { hojeBrasilIso } from '../../lib/fusoBrasil';
import { deCentavos, paraCentavos } from '../../lib/dinheiro';
import type { ContaReceber, RegistrarRecebimentoRequest } from '../../types';

interface PagamentoModalProps {
  conta: ContaReceber | null;
  onClose: () => void;
  /** Erro de campo do backend (valor, formaPagamento, data) deve ser relançado: o modal mostra no campo. */
  onSubmit: (corpo: RegistrarRecebimentoRequest) => Promise<void>;
}

type CampoBaixa = 'valor' | 'formaPagamento' | 'data';

const MSG_DATA_FUTURA = 'A data do recebimento não pode estar no futuro.';

export const PagamentoModal = ({ conta, onClose, onSubmit }: PagamentoModalProps) => {
  // Em centavos: 1.200,30 - 1.000,10 em ponto flutuante dá 200,19999...
  const saldoCentavos = conta ? Math.max(0, paraCentavos(conta.valorTotal) - paraCentavos(conta.valorPago)) : 0;
  const saldoRestante = deCentavos(saldoCentavos);

  const [valor, setValor] = useState<string>('');
  const [forma, setForma] = useState<string>('');
  const [data, setData] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [erros, setErros] = useState<Partial<Record<CampoBaixa, string>>>({});
  // O backend recusa data depois de hoje no horário de Brasília
  const hoje = hojeBrasilIso();

  useEffect(() => {
    if (conta) {
      setValor(saldoRestante.toFixed(2));
      // Vem com a forma combinada na conta; a pessoa troca se o paciente pagou de outro jeito
      setForma(ehFormaPagamento(conta.formaPagamento) ? conta.formaPagamento : '');
      setData(hojeBrasilIso());
      setErros({});
    }
  }, [conta, saldoRestante]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const num = parseFloat(valor);
    const numCentavos = paraCentavos(num);
    const novos: Partial<Record<CampoBaixa, string>> = {};
    if (Number.isNaN(num) || num <= 0) {
      novos.valor = 'Informe um valor positivo.';
    } else if (numCentavos > saldoCentavos) {
      novos.valor = `Valor não pode passar o saldo restante (${formatCurrency(saldoRestante)}).`;
    }
    if (!ehFormaPagamento(forma)) novos.formaPagamento = 'Informe a forma de pagamento usada.';
    if (!data) novos.data = 'Informe a data do recebimento.';
    else if (data > hoje) novos.data = MSG_DATA_FUTURA;
    setErros(novos);
    if (Object.keys(novos).length > 0 || !ehFormaPagamento(forma)) return;

    setSubmitting(true);
    try {
      await onSubmit({ valor: deCentavos(numCentavos), formaPagamento: forma, data });
    } catch (err) {
      // Só chega aqui o erro de campo: os demais a página já avisou
      if (err instanceof ApiError) {
        const campos = err.fieldErrors();
        setErros({ valor: campos.valor, formaPagamento: campos.formaPagamento, data: campos.data });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={!!conta}
      onClose={onClose}
      title="Registrar pagamento"
      subtitle={formatDescricaoFinanceira(conta?.descricao)}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            onClick={(e) => handleSubmit(e as unknown as FormEvent)}
            loading={submitting}
            disabled={!conta}
          >
            Registrar pagamento
          </Button>
        </>
      }
    >
      {conta && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-bokka-surface-3 p-3">
              <div className="text-[11px] uppercase font-semibold text-bokka-ink-3">Total</div>
              <div className="text-base font-bold text-bokka-ink tabular-nums mt-1">
                {formatCurrency(conta.valorTotal)}
              </div>
            </div>
            <div className="rounded-lg bg-bokka-success-soft p-3">
              <div className="text-[11px] uppercase font-semibold text-bokka-success-ink">Pago</div>
              <div className="text-base font-bold text-bokka-success-ink tabular-nums mt-1">
                {formatCurrency(conta.valorPago)}
              </div>
            </div>
            <div className="rounded-lg bg-bokka-warning-soft p-3">
              <div className="text-[11px] uppercase font-semibold text-bokka-warning-ink">
                Restante
              </div>
              <div className="text-base font-bold text-bokka-warning-ink tabular-nums mt-1">
                {formatCurrency(saldoRestante)}
              </div>
            </div>
          </div>

          <Input
            label="Valor a receber agora (R$)"
            type="number"
            step="0.01"
            min="0.01"
            required
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            autoFocus
            error={erros.valor}
            hint="Você pode receber o valor total ou parcelas. O status muda automaticamente."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Forma de pagamento"
              required
              value={forma}
              onChange={(e) => setForma(e.target.value)}
              options={OPCOES_FORMA_PAGAMENTO}
              placeholder="Selecione"
              error={erros.formaPagamento}
              hint="Vem preenchida com a forma da conta. Altere se o pagamento foi feito de outra forma."
            />
            <Input
              label="Data do recebimento"
              type="date"
              required
              max={hoje}
              value={data}
              onChange={(e) => setData(e.target.value)}
              error={erros.data}
              hint="Dia em que o valor foi recebido. Não pode ser depois de hoje."
            />
          </div>
        </form>
      )}
    </Modal>
  );
};

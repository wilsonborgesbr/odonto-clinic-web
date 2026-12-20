import { useMemo, useRef, useState } from 'react';
import { ApiError } from '../../lib/api';
import { somarReais, subtrairReais } from '../../lib/dinheiro';
import { ehFormaPagamento, OPCOES_FORMA_PAGAMENTO } from '../../lib/formaPagamento';
import { formatCurrency, formatDate, formatDescricaoFinanceira, hojeIso } from '../../lib/utils';
import { useBaixaLoteConvenio, useContasReceberPorConvenio } from '../../services/financeiroService';
import { usePacienteNomes } from '../../services/pacienteService';
import type { ContaReceber, FormaPagamentoEnum, ReceberPorConvenio } from '../../types';
import { Button } from '../ui/Button';
import { CurrencyInput, Input, Select } from '../ui/Field';
import { SkeletonTableRows } from '../ui/Skeleton';
import { bokkaToast } from '../ui/Toast';

// Baixa em lote do pagamento da operadora (contrato-tabela-convenio, 7.5): contas do convênio, valor por conta e glosa.

const saldoDa = (c: ContaReceber) => Math.max(0, subtrairReais(c.valorTotal, c.valorPago ?? 0));
const emAberto = (c: ContaReceber) => (c.status === 'PENDENTE' || c.status === 'ATRASADO') && saldoDa(c) > 0;

interface Linha {
  valor: number | undefined;
  glosar: boolean;
}

export const BaixaLoteConvenio = ({ convenio, onConcluir }: { convenio: ReceberPorConvenio; onConcluir: () => void }) => {
  const contasQ = useContasReceberPorConvenio(convenio.convenioId);
  const baixaM = useBaixaLoteConvenio();
  const contas = useMemo(
    () => [...(contasQ.data ?? [])].sort((a, b) => (a.dataVencimento ?? '').localeCompare(b.dataVencimento ?? '')),
    [contasQ.data],
  );
  const { nomes } = usePacienteNomes(contas.map((c) => c.pacienteId));
  const [selecao, setSelecao] = useState<Record<string, Linha>>({});
  const [data, setData] = useState(hojeIso);
  const [forma, setForma] = useState<FormaPagamentoEnum | ''>('TRANSFERENCIA');
  const [valorTotal, setValorTotal] = useState<number | undefined>(undefined);
  const [revisar, setRevisar] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const selecionadas = contas.filter((c) => c.id && selecao[c.id]);
  const soma = somarReais(selecionadas.map((c) => selecao[c.id!].valor ?? 0));
  const diferenca = subtrairReais(valorTotal ?? 0, soma);
  const glosa = somarReais(
    selecionadas.map((c) => (selecao[c.id!].glosar ? subtrairReais(saldoDa(c), selecao[c.id!].valor ?? 0) : 0)),
  );

  const alternar = (c: ContaReceber) => {
    const id = c.id!;
    setSelecao((s) => {
      const { [id]: atual, ...resto } = s;
      return atual ? resto : { ...s, [id]: { valor: saldoDa(c), glosar: false } };
    });
    setRevisar(false);
  };
  const mudar = (id: string, parcial: Partial<Linha>) => {
    setSelecao((s) => ({ ...s, [id]: { ...s[id], ...parcial } }));
    setRevisar(false);
  };

  const validar = (): boolean => {
    const novos: Record<string, string> = {};
    if (!selecionadas.length) novos.itens = 'Selecione ao menos uma conta.';
    if (!ehFormaPagamento(forma)) novos.formaPagamento = 'Informe a forma de pagamento usada.';
    if (data > hojeIso()) novos.data = 'A data do recebimento não pode ser posterior à data atual.';
    if (valorTotal == null) novos.valorTotal = 'Informe o valor total pago pela operadora.';
    else if (diferenca !== 0)
      novos.valorTotal = `O valor total do lote (${formatCurrency(valorTotal)}) não confere com a soma das contas (${formatCurrency(soma)}).`;
    for (const c of selecionadas) {
      const l = selecao[c.id!];
      if (l.valor == null) novos[c.id!] = 'Informe o valor recebido.';
      else if (l.valor > saldoDa(c)) novos[c.id!] = `O valor recebido não pode passar o saldo em aberto (${formatCurrency(saldoDa(c))}).`;
      else if (l.valor === 0 && !l.glosar) novos[c.id!] = 'Informe um valor maior que zero ou marque a glosa da diferença.';
    }
    setErros(novos);
    return Object.keys(novos).length === 0;
  };

  // Trava contra duplo clique: o segundo envio sairia antes de o botão mostrar o carregamento
  const enviando = useRef(false);
  const confirmar = async () => {
    if (enviando.current || !validar() || !ehFormaPagamento(forma)) return;
    enviando.current = true;
    setErroGeral(null);
    try {
      const r = await baixaM.mutateAsync({
        convenioId: convenio.convenioId,
        corpo: {
          data,
          formaPagamento: forma,
          valorTotal: valorTotal ?? 0,
          itens: selecionadas.map((c) => ({
            contaReceberId: c.id!,
            valor: selecao[c.id!].valor ?? 0,
            ...(selecao[c.id!].glosar ? { glosarDiferenca: true } : {}),
          })),
        },
      });
      bokkaToast.success(
        `Baixa registrada: ${formatCurrency(r.valorTotal)} em ${r.contas.length} ${r.contas.length === 1 ? 'conta' : 'contas'}.`,
      );
      onConcluir();
    } catch (err) {
      setRevisar(false);
      if (!(err instanceof ApiError)) {
        setErroGeral('Não foi possível registrar a baixa. Tente novamente.');
        return;
      }
      const fe = err.fieldErrors();
      const porConta: Record<string, string> = {};
      for (const [campo, msg] of Object.entries(fe)) {
        const m = /^itens\[(\d+)\]/.exec(campo);
        const conta = m ? selecionadas[Number(m[1])] : undefined;
        porConta[conta?.id ?? campo] = msg;
      }
      setErros(porConta);
      setErroGeral(Object.keys(fe).length ? 'Confira os campos destacados.' : err.friendlyMessage());
    } finally {
      enviando.current = false;
    }
  };

  if (contasQ.isLoading) return <SkeletonTableRows rows={4} />;
  if (contasQ.isError)
    return (
      <div className="flex items-center justify-between gap-3 text-sm text-bokka-ink-2">
        Não foi possível carregar as contas do convênio.
        <Button size="sm" variant="secondary" onClick={() => void contasQ.refetch()}>
          Tentar novamente
        </Button>
      </div>
    );

  return (
    <div className="space-y-4">
      {erroGeral && (
        <div className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink">{erroGeral}</div>
      )}
      {contas.length === 0 ? (
        <p className="text-sm text-bokka-ink-3">Nenhuma conta a receber deste convênio.</p>
      ) : (
        <div className="max-h-[22rem] overflow-auto rounded-lg border border-bokka-border">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="sticky top-0 bg-bokka-surface-3 text-left text-[11px] uppercase tracking-wider text-bokka-ink-3">
              <tr>
                <th className="w-10 px-3 py-2.5" aria-label="Selecionar" />
                <th className="px-3 py-2.5 font-semibold">Conta</th>
                <th className="px-3 py-2.5 font-semibold">Vencimento</th>
                <th className="px-3 py-2.5 text-right font-semibold">Saldo</th>
                <th className="w-40 px-3 py-2.5 font-semibold">Valor pago</th>
                <th className="w-36 px-3 py-2.5 font-semibold">Glosa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bokka-border">
              {contas.map((c) => {
                const aberta = emAberto(c);
                const l = c.id ? selecao[c.id] : undefined;
                const descricao = formatDescricaoFinanceira(c.descricao);
                const paciente = nomes.get(c.pacienteId) || 'Paciente';
                const aMenor = !!l && (l.valor ?? 0) < saldoDa(c);
                return (
                  <tr key={c.id} className={l ? 'bg-bokka-primary-soft/40' : ''}>
                    <td className="px-3 py-2.5 align-top">
                      {aberta && (
                        <input
                          type="checkbox"
                          checked={!!l}
                          onChange={() => alternar(c)}
                          aria-label={`Selecionar ${descricao}, ${paciente}`}
                          className="mt-1 h-4 w-4 accent-bokka-primary"
                        />
                      )}
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <div className="font-semibold text-bokka-ink">{descricao}</div>
                      <div className="text-[11px] text-bokka-ink-3">{paciente}</div>
                      {!aberta && (
                        <div className="text-[11px] text-bokka-ink-3">
                          {c.status === 'PAGO' ? 'Paga' : c.status === 'CANCELADO' ? 'Cancelada' : 'Sem saldo'}
                          {(c.valorGlosado ?? 0) > 0 && `; ${formatCurrency(c.valorGlosado)} glosado`}
                        </div>
                      )}
                      {c.id && erros[c.id] && <p className="mt-1 text-xs font-medium text-bokka-danger-ink">{erros[c.id]}</p>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 align-top tabular-nums text-bokka-ink-2">{formatDate(c.dataVencimento)}</td>
                    <td className="px-3 py-2.5 text-right align-top tabular-nums">{formatCurrency(saldoDa(c))}</td>
                    <td className="px-3 py-2.5 align-top">
                      {l && c.id && (
                        <CurrencyInput
                          aria-label={`Valor pago de ${descricao}`}
                          value={l.valor}
                          onChange={(v) => mudar(c.id!, { valor: v })}
                        />
                      )}
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      {l && c.id && aMenor && (
                        <label className="mt-2 inline-flex items-center gap-2 text-xs text-bokka-ink-2">
                          <input
                            type="checkbox"
                            checked={l.glosar}
                            onChange={(e) => mudar(c.id!, { glosar: e.target.checked })}
                            className="h-4 w-4 accent-bokka-primary"
                          />
                          Glosar diferença
                        </label>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {erros.itens && <p className="text-xs font-medium text-bokka-danger-ink">{erros.itens}</p>}

      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          label="Data do recebimento"
          type="date"
          value={data}
          max={hojeIso()}
          onChange={(e) => {
            setData(e.target.value);
            setRevisar(false);
          }}
          error={erros.data}
        />
        <Select
          label="Forma de pagamento"
          value={forma}
          onChange={(e) => {
            setForma(ehFormaPagamento(e.target.value) ? e.target.value : '');
            setRevisar(false);
          }}
          placeholder="Selecione"
          options={OPCOES_FORMA_PAGAMENTO}
          error={erros.formaPagamento}
        />
        <CurrencyInput
          label="Valor total pago pela operadora"
          value={valorTotal}
          onChange={(v) => {
            setValorTotal(v);
            setRevisar(false);
          }}
          error={erros.valorTotal}
        />
      </div>

      <dl className="grid grid-cols-3 gap-3 rounded-lg border border-bokka-border bg-bokka-surface-2 px-4 py-3 text-sm">
        <div>
          <dt className="text-xs text-bokka-ink-3">Soma das contas ({selecionadas.length})</dt>
          <dd className="font-semibold tabular-nums text-bokka-ink">{formatCurrency(soma)}</dd>
        </div>
        <div>
          <dt className="text-xs text-bokka-ink-3">Diferença para o valor pago</dt>
          <dd className={`font-semibold tabular-nums ${diferenca === 0 ? 'text-bokka-success-ink' : 'text-bokka-danger-ink'}`}>
            {formatCurrency(diferenca)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-bokka-ink-3">Glosa</dt>
          <dd className="font-semibold tabular-nums text-bokka-ink">{formatCurrency(glosa)}</dd>
        </div>
      </dl>

      {revisar && (
        <p role="status" className="rounded-md border border-bokka-primary/15 bg-bokka-primary-soft/50 px-3 py-2 text-sm text-bokka-primary-text">
          Confirme a baixa de {selecionadas.length} {selecionadas.length === 1 ? 'conta' : 'contas'} do convênio {convenio.convenioNome}:{' '}
          {formatCurrency(soma)} recebido em {formatDate(data)}
          {glosa > 0 ? ` e ${formatCurrency(glosa)} glosado` : ''}. Os valores entram no caixa como recebimento.
        </p>
      )}

      <div className="-mx-6 flex justify-end gap-3 border-t border-bokka-border px-6 pt-4">
        <Button variant="secondary" onClick={revisar ? () => setRevisar(false) : onConcluir} disabled={baixaM.isPending}>
          {revisar ? 'Voltar' : 'Fechar'}
        </Button>
        {revisar ? (
          <Button onClick={() => void confirmar()} loading={baixaM.isPending}>
            Confirmar baixa
          </Button>
        ) : (
          <Button onClick={() => validar() && setRevisar(true)} disabled={contas.length === 0}>
            Revisar baixa
          </Button>
        )}
      </div>
    </div>
  );
};

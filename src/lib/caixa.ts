import type { ContaReceber, RecebimentoSemPaciente } from '../types';

export const TEXTO_PACIENTES_EXCLUIDOS =
  'Os totais podem incluir recebimentos de pacientes excluídos, sem identificação.';

/** A nota dos arquivos exportados, para não divergirem da tela. */
export const notaDeExcluidos = (incluir: boolean | undefined): string | undefined =>
  incluir ? TEXTO_PACIENTES_EXCLUIDOS : undefined;

/** Chave 'AAAA-MM' do mês (mes0 de 0 a 11). */
export const chaveMes = (ano: number, mes0: number): string => `${ano}-${String(mes0 + 1).padStart(2, '0')}`;

const mesDe = (iso: string | null | undefined): string | null => {
  const m = /^([0-9]{4}-[0-9]{2})/.exec(iso ?? '');
  return m ? m[1] : null;
};

const centavos = (valor: number | null | undefined): number => Math.round((valor ?? 0) * 100);

/**
 * Quanto as contas a receber trouxeram em cada mês, em centavos (docs/contrato-caixa-financeiro.md):
 * - cada recebimento não estornado conta no mês da sua `data`, pelo líquido (já sem a taxa do Asaas) ou, sem ele, pelo
 *   valor; assim a baixa parcial entra no dia em que acontece, não só quando a conta fica paga;
 * - o que a conta recebeu antes do histórico (valorPago menos o histórico) conta no mês da dataPagamento, se a conta
 *   estiver paga, como antes. Sem estar paga não há data, e fica de fora (segue no saldo a receber).
 *
 * `semPaciente` são os recebimentos de pacientes excluídos, que já não têm conta (GET /api/contas-receber/sem-paciente).
 */
export const recebidoPorMes = (
  contas: ContaReceber[],
  semPaciente: RecebimentoSemPaciente[] = [],
): Map<string, number> => {
  const porMes = new Map<string, number>();
  const somar = (mes: string | null, valor: number) => {
    if (mes && valor !== 0) porMes.set(mes, (porMes.get(mes) ?? 0) + valor);
  };
  for (const s of semPaciente) somar(s.mes, centavos(s.liquido));
  for (const conta of contas) {
    let comHistorico = 0;
    for (const r of conta.recebimentos ?? []) {
      if (r.estornadoEm) continue;
      comHistorico += centavos(r.valor);
      somar(mesDe(r.data), centavos(r.valorLiquido ?? r.valor));
    }
    const pago = conta.valorPago ?? (conta.status === 'PAGO' ? conta.valorTotal : 0);
    const semHistorico = centavos(pago) - comHistorico;
    if (semHistorico > 0 && conta.status === 'PAGO') somar(mesDe(conta.dataPagamento), semHistorico);
  }
  return porMes;
};

/** Valor recebido no mês, em reais. */
export const recebidoNoMes = (porMes: Map<string, number>, ano: number, mes0: number): number =>
  (porMes.get(chaveMes(ano, mes0)) ?? 0) / 100;

/** Tudo o que já foi recebido, em reais. */
export const recebidoNoTotal = (porMes: Map<string, number>): number => {
  let total = 0;
  for (const valor of porMes.values()) total += valor;
  return total / 100;
};

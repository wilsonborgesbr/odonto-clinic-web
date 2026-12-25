import type { ReactNode } from 'react';
import { Card } from '../../../components/ui/Card';
import { formatDate } from '../../../lib/utils';
import { dinheiro } from './comum';

interface Props {
  subtotalCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  totalConvenioCentavos: number;
  entradaCentavos: number;
  /** "4x de R$ 84,25"; ausente enquanto as condições não fecham. */
  saldo: string | null;
  validade: string;
  /** Ações abaixo dos valores. */
  children?: ReactNode;
}

export const ResumoOrcamento = (p: Props) => (
  <Card>
    <h2 className="mb-3 text-base font-semibold text-bokka-ink">Resumo</h2>
    <dl className="space-y-1.5 text-sm">
      <Linha rotulo="Subtotal" valor={dinheiro(p.subtotalCentavos)} />
      <Linha rotulo="Desconto" valor={`- ${dinheiro(p.descontoCentavos)}`} />
    </dl>
    <div className="mt-3 border-t border-bokka-border pt-3">
      <p className="text-sm text-bokka-ink-3">Total do paciente</p>
      <p className="text-3xl font-bold tabular-nums tracking-tight text-bokka-ink">{dinheiro(p.totalCentavos)}</p>
    </div>
    <dl className="mt-3 space-y-1.5 text-sm">
      {p.totalConvenioCentavos > 0 && <Linha rotulo="Pelo convênio" valor={dinheiro(p.totalConvenioCentavos)} />}
      {p.entradaCentavos > 0 && <Linha rotulo="Entrada" valor={dinheiro(p.entradaCentavos)} />}
      {p.saldo && <Linha rotulo="Saldo" valor={p.saldo} />}
      {p.validade && <Linha rotulo="Válido até" valor={formatDate(p.validade)} />}
    </dl>
    {p.children}
  </Card>
);

const Linha = ({ rotulo, valor }: { rotulo: string; valor: string }) => (
  <div className="flex items-baseline justify-between gap-3">
    <dt className="text-bokka-ink-3">{rotulo}</dt>
    <dd className="m-0 text-right font-medium tabular-nums text-bokka-ink">{valor}</dd>
  </div>
);

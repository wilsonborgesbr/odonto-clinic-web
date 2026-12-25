import { Segmentado } from '../../../components/Segmentado';
import { CurrencyInput, Input } from '../../../components/ui/Field';
import type { TipoDesconto } from '../../../types';
import { dinheiro } from './comum';
import type { EstadoEditor } from './estadoEditor';

interface Props {
  valor: EstadoEditor;
  onValor: <K extends keyof EstadoEditor>(campo: K, v: EstadoEditor[K]) => void;
  /** Desconto calculado sobre os itens atuais. */
  descontoCentavos: number;
  /** Só enquanto o desconto da tela for o gravado. */
  concedidoPor: string | undefined;
  erro: string | null | undefined;
}

export const CampoDesconto = ({ valor, onValor, descontoCentavos, concedidoPor, erro }: Props) => (
  <div className="flex flex-col gap-1.5">
    <div className="flex items-end gap-2">
      <Segmentado<TipoDesconto>
        nome="desconto-tipo"
        legenda="Tipo do desconto"
        legendaOculta
        compacto
        className="w-24 shrink-0"
        opcoes={[
          { valor: 'PERCENTUAL', rotulo: '%' },
          { valor: 'VALOR', rotulo: 'R$' },
        ]}
        valor={valor.descontoTipo}
        onValor={(v) => onValor('descontoTipo', v)}
      />
      {valor.descontoTipo === 'PERCENTUAL' ? (
        <Input
          label="Desconto (%)"
          inputMode="decimal"
          value={valor.percentual}
          onChange={(e) => onValor('percentual', e.target.value)}
          placeholder="0"
          className="text-right tabular-nums"
        />
      ) : (
        <CurrencyInput
          label="Desconto (R$)"
          value={valor.descontoReais}
          onChange={(v) => onValor('descontoReais', v)}
          containerClassName="w-full"
        />
      )}
    </div>
    {erro ? (
      <span className="text-xs font-medium text-bokka-danger-ink">{erro}</span>
    ) : (
      <span className="text-xs text-bokka-ink-3">
        {descontoCentavos > 0
          ? `${dinheiro(descontoCentavos)}.${concedidoPor ? ` Desconto concedido por ${concedidoPor}.` : ''}`
          : 'O desconto vale somente para itens particulares.'}
      </span>
    )}
  </div>
);

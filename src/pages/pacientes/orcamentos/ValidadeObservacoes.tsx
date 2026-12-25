import { Segmentado } from '../../../components/Segmentado';
import { Card } from '../../../components/ui/Card';
import { Input, Textarea } from '../../../components/ui/Field';
import { hojeBrasilIso } from '../../../lib/fusoBrasil';
import { somarDias } from '../../../lib/produtividade';
import { diasEntre } from './comum';
import { IdentificacaoDocumento } from './IdentificacaoDocumento';
import type { EstadoEditor } from './estadoEditor';

type Campos = Pick<EstadoEditor, 'validade' | 'previsaoInicio' | 'previsaoTermino' | 'observacoes' | 'exibirDocumentoClinica'>;

interface Props {
  valor: Campos;
  onValor: <K extends keyof Campos>(campo: K, v: EstadoEditor[K]) => void;
  validadePadrao: number;
  erros: Record<string, string>;
}

export const ValidadeObservacoes = ({ valor, onValor, validadePadrao, erros }: Props) => {
  const hoje = hojeBrasilIso();
  return (
    <Card>
      <h2 className="mb-4 text-base font-semibold text-bokka-ink">Validade e observações</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Input
            label="Válido até"
            type="date"
            value={valor.validade}
            min={hoje}
            onChange={(e) => onValor('validade', e.target.value)}
            error={erros.validade}
          />
          <Segmentado
            nome="validade-rapida"
            legenda="Validade a partir de hoje"
            legendaOculta
            opcoes={['15', '30', '60'].map((d) => ({ valor: d, rotulo: `${d} dias` }))}
            valor={valor.validade ? String(diasEntre(hoje, valor.validade)) : ''}
            onValor={(d) => onValor('validade', somarDias(hoje, Number(d)))}
          />
          <span className="text-xs text-bokka-ink-3">Padrão da clínica: {validadePadrao} dias.</span>
        </div>
        <Input
          label="Previsão de início (opcional)"
          type="date"
          value={valor.previsaoInicio}
          onChange={(e) => onValor('previsaoInicio', e.target.value)}
          error={erros.previsaoInicio}
        />
        <Input
          label="Previsão de término (opcional)"
          type="date"
          value={valor.previsaoTermino}
          min={valor.previsaoInicio || undefined}
          onChange={(e) => onValor('previsaoTermino', e.target.value)}
          error={erros.previsaoTermino}
        />
      </div>
      <Textarea
        label="Observações do orçamento"
        containerClassName="mt-4"
        value={valor.observacoes}
        maxLength={1000}
        onChange={(e) => onValor('observacoes', e.target.value)}
        placeholder="Ex.: alternativas de tratamento apresentadas, materiais previstos e demais condições."
        hint="Este texto aparece no documento entregue ao paciente."
        error={erros.observacoes}
      />
      <div className="mt-4">
        <IdentificacaoDocumento exibir={valor.exibirDocumentoClinica} onExibir={(v) => onValor('exibirDocumentoClinica', v)} />
      </div>
    </Card>
  );
};

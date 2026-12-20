import { CurrencyInput, Input, Select } from '../ui/Field';
import { Skeleton } from '../ui/Skeleton';
import {
  NOME_ESPECIALIDADE,
  NOME_ORIGEM_PERCENTUAL,
  OPCOES_TIPO_CALCULO,
  ajusteManual,
  ajusteParaCampo,
  comissaoPelaRegra,
  comissaoVigente,
  mesmaComissao,
  textoValorComissao,
  type AjusteDigitado,
} from '../../lib/relatorioComissoes';
import type { ComissaoProcedimentoDTO, TipoCalculoComissao } from '../../types';

interface CampoComissaoProcedimentoProps {
  dados: ComissaoProcedimentoDTO | undefined;
  carregando: boolean;
  podeEditar: boolean;
  /** null enquanto o usuário não mexeu no campo (vale o valor do servidor). */
  valor: AjusteDigitado | null;
  onValor: (a: AjusteDigitado) => void;
  error?: string;
}

const DICA_AJUSTE =
  'Em branco, aplica as regras atuais do dentista. A alteração vale também para as contas a receber deste procedimento ainda não fechadas.';

/**
 * Comissão de um procedimento já lançado, só para o financeiro (quem tem só Procedimentos não vê): percentual ou valor
 * fixo (seção 35). Vazio volta a usar as regras ou o padrão do dentista. O proprietário e o sócio editam; os demais só
 * consultam. Mostra a especialidade e o que as regras dariam (seção 33), para deixar claro quando houve ajuste manual.
 */
export const CampoComissaoProcedimento = ({
  dados,
  carregando,
  podeEditar,
  valor,
  onValor,
  error,
}: CampoComissaoProcedimentoProps) => {
  if (carregando) return <Skeleton className="h-16 w-full" rounded="lg" />;
  if (!dados) return null;
  // DIARIA e NENHUM não geram comissão por procedimento: o campo continua, mas o valor não entra na comissão
  const semComissao = dados.modeloRemuneracao === 'DIARIA' || dados.modeloRemuneracao === 'NENHUM';
  const ajuste = ajusteManual(dados);
  const manual = ajuste != null;
  // O que será pago (seção 32): o ajuste manual, senão o retrato congelado, senão o padrão atual do dentista
  const aplicado = comissaoVigente(dados);
  const pelaRegra = comissaoPelaRegra(dados);
  const origemAplicado = manual
    ? 'ajuste manual'
    : NOME_ORIGEM_PERCENTUAL[dados.origemPercentual ?? 'PADRAO'].toLowerCase();
  const vigente = `${textoValorComissao(aplicado)}, ${origemAplicado}`;
  const tipoSemAjuste: TipoCalculoComissao =
    dados.valorFixoPadraoDoDentistaCentavos != null || dados.modeloRemuneracao === 'VALOR_FIXO'
      ? 'VALOR_FIXO'
      : 'PERCENTUAL';
  const campo = valor ?? ajusteParaCampo(ajuste, tipoSemAjuste);

  const detalhes = (
    <div className="mt-1.5 space-y-0.5 text-xs text-bokka-ink-3">
      {dados.especialidade && <p>Especialidade: {NOME_ESPECIALIDADE[dados.especialidade]}.</p>}
      {podeEditar && <p>Comissão vigente: {vigente}.</p>}
      {manual ? (
        <p>Comissão pelas regras atuais do dentista: {textoValorComissao(pelaRegra)}.</p>
      ) : (
        !mesmaComissao(aplicado, pelaRegra) && (
          <p>
            Comissão pelas regras atuais: {textoValorComissao(pelaRegra)}. Este procedimento mantém a comissão vigente no
            lançamento.
          </p>
        )
      )}
      {dados.valorFixoAcimaDoValor && (
        <p className="text-bokka-warning-ink">O valor fixo da comissão é maior que o valor do procedimento.</p>
      )}
      {semComissao && (
        <p>Dentista sem comissão por procedimento: o valor informado não gera comissão.</p>
      )}
    </div>
  );

  if (!podeEditar) {
    return (
      <div className="text-sm">
        <p className="font-medium text-bokka-ink-2">Comissão do dentista</p>
        <p className="mt-1 text-bokka-ink">{vigente}.</p>
        {detalhes}
      </div>
    );
  }
  return (
    <div>
      <div className="grid grid-cols-[5rem_1fr] items-start gap-2">
        <Select
          label="Cálculo"
          value={campo.tipo}
          onChange={(e) => onValor({ ...campo, tipo: e.target.value as TipoCalculoComissao })}
          options={OPCOES_TIPO_CALCULO}
        />
        {campo.tipo === 'VALOR_FIXO' ? (
          <CurrencyInput
            label="Comissão do dentista"
            value={campo.valorFixo}
            onChange={(v) => onValor({ ...campo, valorFixo: v })}
            placeholder="Sem ajuste manual"
            hint={DICA_AJUSTE}
            error={error}
          />
        ) : (
          <Input
            label="Comissão do dentista (%)"
            inputMode="decimal"
            value={campo.texto}
            onChange={(e) => onValor({ ...campo, texto: e.target.value })}
            placeholder="Sem ajuste manual"
            hint={DICA_AJUSTE}
            error={error}
          />
        )}
      </div>
      {detalhes}
    </div>
  );
};

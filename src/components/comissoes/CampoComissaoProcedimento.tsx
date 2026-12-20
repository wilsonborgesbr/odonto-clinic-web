import { Input } from '../ui/Field';
import { Skeleton } from '../ui/Skeleton';
import {
  NOME_ESPECIALIDADE,
  NOME_ORIGEM_PERCENTUAL,
  percentualComissao,
  percentualManual,
  percentualParaCampo,
} from '../../lib/relatorioComissoes';
import type { ComissaoProcedimentoDTO } from '../../types';

interface CampoComissaoProcedimentoProps {
  dados: ComissaoProcedimentoDTO | undefined;
  carregando: boolean;
  podeEditar: boolean;
  /** null enquanto o usuário não mexeu no campo (vale o valor do servidor). */
  texto: string | null;
  onTexto: (t: string) => void;
  error?: string;
}

/**
 * Percentual de comissão de um procedimento já lançado, só para o financeiro (quem tem só Procedimentos não vê). Vazio
 * volta a usar as regras ou o padrão do dentista. O proprietário e o sócio editam; os demais só consultam. Mostra a
 * especialidade e o que as regras dariam (seção 33), para deixar claro quando o valor foi ajustado à mão.
 */
export const CampoComissaoProcedimento = ({
  dados,
  carregando,
  podeEditar,
  texto,
  onTexto,
  error,
}: CampoComissaoProcedimentoProps) => {
  if (carregando) return <Skeleton className="h-16 w-full" rounded="lg" />;
  if (!dados) return null;
  // DIARIA e NENHUM não usam percentual: o campo continua, mas o valor não entra na comissão
  const semPercentual = dados.modeloRemuneracao === 'DIARIA' || dados.modeloRemuneracao === 'NENHUM';
  const ajuste = percentualManual(dados);
  const manual = ajuste != null;
  // O que será pago (seção 32): o ajuste manual, senão o retrato congelado, senão o padrão atual do dentista
  const aplicado = manual ? ajuste : (dados.percentualComissaoAplicado ?? dados.percentualPadraoDoDentista);
  const origemAplicado = manual
    ? 'ajustado à mão'
    : NOME_ORIGEM_PERCENTUAL[dados.origemPercentual ?? 'PADRAO'].toLowerCase();
  // O que as regras dariam hoje; sem o campo (servidor anterior à etapa 2) vale o padrão do dentista
  const pelaRegra =
    dados.percentualPelaRegra !== undefined ? dados.percentualPelaRegra : dados.percentualPadraoDoDentista;
  const vigente = `${percentualComissao(aplicado)}, ${origemAplicado}`;

  const detalhes = (
    <div className="mt-1.5 space-y-0.5 text-xs text-bokka-ink-3">
      {dados.especialidade && <p>Especialidade: {NOME_ESPECIALIDADE[dados.especialidade]}.</p>}
      {podeEditar && <p>Percentual vigente: {vigente}.</p>}
      {manual ? (
        <p>Pelas regras atuais do dentista seria {percentualComissao(pelaRegra)}.</p>
      ) : (
        aplicado !== pelaRegra && (
          <p>
            Pelas regras atuais seria {percentualComissao(pelaRegra)}; este procedimento mantém o percentual da época do
            lançamento.
          </p>
        )
      )}
      {semPercentual && (
        <p>Este dentista não recebe percentual sobre procedimentos. O valor informado aqui não gera comissão.</p>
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
      <Input
        label="Comissão do dentista (%)"
        inputMode="decimal"
        value={texto ?? percentualParaCampo(ajuste)}
        onChange={(e) => onTexto(e.target.value)}
        placeholder="Sem ajuste manual"
        hint="Vazio remove o ajuste manual e aplica as regras atuais do dentista. Vale também para as contas a receber deste procedimento; o que já foi fechado não muda."
        error={error}
      />
      {detalhes}
    </div>
  );
};

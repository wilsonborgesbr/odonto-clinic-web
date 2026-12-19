import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { resumoVariacao, type SentidoVariacao } from '../../lib/relatorios';
import { cn } from '../../lib/utils';

interface SeloVariacaoProps {
  valor: number | null | undefined;
  /** `menor` para despesas, taxas, faltas e cancelamentos: a queda fica verde. */
  sentido: SentidoVariacao;
  /** Diferença em pontos percentuais (margem, comparecimento). */
  pontos?: boolean;
  /** Sem variação calculável, escreve "Sem base para comparar" (só quando há comparação). */
  avisarSemBase?: boolean;
}

/**
 * Selo de variação dos relatórios: mesmo desenho e mesma regra de cor do selo do card Produtividade (lib/produtividade,
 * resumirVariacao). A cor diz se a mudança é boa ou ruim; a seta diz só se subiu ou desceu.
 */
export const SeloVariacao = ({ valor, sentido, pontos = false, avisarSemBase = false }: SeloVariacaoProps) => {
  const resumo = resumoVariacao(valor, sentido, pontos);
  if (!resumo) {
    return avisarSemBase ? <span className="text-xs text-bokka-ink-3">Sem base para comparar</span> : null;
  }
  const Seta = resumo.direcao === 'subiu' ? ArrowUpRight : resumo.direcao === 'desceu' ? ArrowDownRight : Minus;
  const numero = resumo.texto.replace(/^[+−]/, '');
  const falado =
    resumo.direcao === 'igual'
      ? 'sem variação em relação ao período comparado'
      : `${resumo.direcao === 'subiu' ? 'aumento' : 'queda'} de ${numero} em relação ao período comparado${
          resumo.tom === 'ruim' ? ', o que é ruim' : resumo.tom === 'bom' ? ', o que é bom' : ''
        }`;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
        resumo.tom === 'bom' && 'bg-bokka-success-soft text-bokka-success-ink',
        resumo.tom === 'ruim' && 'bg-bokka-danger-soft text-bokka-danger-ink',
        resumo.tom === 'neutro' && 'bg-bokka-neutral-soft text-bokka-neutral-ink',
      )}
    >
      <span aria-hidden="true" className="inline-flex items-center gap-1">
        <Seta className="h-3.5 w-3.5" strokeWidth={2.25} />
        {resumo.texto}
      </span>
      <span className="sr-only">{falado}</span>
    </span>
  );
};

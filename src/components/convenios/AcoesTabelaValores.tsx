import { useState } from 'react';
import { History, Percent } from 'lucide-react';
import type { AlvoTabela, ResultadoReajuste } from '../../services/tabelaValoresService';
import type { ItemTabelaConvenio } from '../../types';
import { Button } from '../ui/Button';
import { ModalHistoricoTabela } from './ModalHistoricoTabela';
import { ModalReajusteTabela } from './ModalReajusteTabela';

interface AcoesTabelaValoresProps {
  /** null: convênio ainda não gravado (sem reajuste nem histórico). */
  alvo: AlvoTabela | null;
  /** Itens gravados no servidor (base do reajuste). */
  itensGravados: ItemTabelaConvenio[];
  vigenciaAtual: string | null;
  alteradaPor?: string | null;
  alteradaEm?: string | null;
  /** Há alterações na tabela ainda não salvas: o reajuste atua sobre o que está gravado. */
  pendente: boolean;
  onReajustado: (r: ResultadoReajuste) => void;
  /** 409 de alteração simultânea: recarregar a tabela do servidor. */
  onConflito: () => void;
  /** Sem TABELA_PRECOS: só o histórico (consulta). */
  podeAlterar?: boolean;
}

/** Botões "Reajustar valores" e "Histórico de vigências" da tabela de um convênio ou da tabela particular. */
export const AcoesTabelaValores = (p: AcoesTabelaValoresProps) => {
  const [aberto, setAberto] = useState<'reajuste' | 'historico' | null>(null);
  const semAlvo = !p.alvo;
  const podeAlterar = p.podeAlterar ?? true;
  // Por que o reajuste está indisponível (sem a permissão, o botão nem aparece)
  const motivo = !podeAlterar
    ? null
    : semAlvo
      ? 'Salve o convênio para reajustar valores ou consultar o histórico.'
      : p.pendente
        ? 'Salve as alterações da tabela antes de reajustar os valores.'
        : p.itensGravados.length === 0
          ? 'A tabela não tem valores gravados para reajustar.'
          : null;
  const aviso = motivo ?? (semAlvo ? 'Salve o convênio para consultar o histórico.' : null);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-2">
        {podeAlterar && (
          <Button
            size="sm"
            variant="secondary"
            icon={<Percent className="h-4 w-4" />}
            disabled={!!motivo}
            onClick={() => setAberto('reajuste')}
          >
            Reajustar valores
          </Button>
        )}
        <Button
          size="sm"
          variant="secondary"
          icon={<History className="h-4 w-4" />}
          disabled={semAlvo}
          onClick={() => setAberto('historico')}
        >
          Histórico de vigências
        </Button>
      </div>
      {aviso && <p className="text-xs text-bokka-ink-3">{aviso}</p>}
      {p.alvo && (
        <>
          <ModalReajusteTabela
            open={podeAlterar && aberto === 'reajuste'}
            onClose={() => setAberto(null)}
            alvo={p.alvo}
            itens={p.itensGravados}
            onReajustado={p.onReajustado}
            onConflito={p.onConflito}
          />
          <ModalHistoricoTabela
            open={aberto === 'historico'}
            onClose={() => setAberto(null)}
            alvo={p.alvo}
            vigenciaAtual={p.vigenciaAtual}
            quantidadeAtual={p.itensGravados.length}
            alteradaPor={p.alteradaPor}
            alteradaEm={p.alteradaEm}
          />
        </>
      )}
    </div>
  );
};

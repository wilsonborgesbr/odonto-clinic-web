import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../../lib/api';
import { nomeProcLabel } from '../../lib/procedimentoLabels';
import { ESPECIALIDADE_DO_PROCEDIMENTO, GRUPOS_TABELA, centavosEmReais } from '../../lib/tabelaConvenio';
import { formatDate } from '../../lib/utils';
import { useReajustarTabela, type AlvoTabela, type ResultadoReajuste } from '../../services/tabelaValoresService';
import type { EspecialidadeEnum, ItemTabelaConvenio, ReajusteTabelaRequest } from '../../types';
import { Button } from '../ui/Button';
import { Input, Select } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { bokkaToast } from '../ui/Toast';

const MSG_PERCENTUAL = 'Informe um percentual diferente de zero, entre -50% e 100%, com até 2 casas decimais.';
const MAX_EXEMPLOS = 6;

/** "7,5" ou "-10" em número; null se não for um percentual válido do contrato. */
const lerPercentual = (texto: string): number | null => {
  const limpo = texto.trim().replace('%', '').replace(',', '.');
  if (!/^-?\d+(\.\d{1,2})?$/.test(limpo)) return null;
  const n = Number(limpo);
  return n !== 0 && n >= -50 && n <= 100 ? n : null;
};

/** Percentual, escopo e nova vigência; prévia (simular) antes de gravar. */
export const ModalReajusteTabela = ({
  open,
  onClose,
  alvo,
  itens,
  onReajustado,
  onConflito,
}: {
  open: boolean;
  onClose: () => void;
  alvo: AlvoTabela;
  itens: ItemTabelaConvenio[];
  onReajustado: (r: ResultadoReajuste) => void;
  /** 409: a tabela mudou em outra sessão; quem usa recarrega os valores. */
  onConflito: () => void;
}) => {
  const reajusteM = useReajustarTabela(alvo);
  // Trava síncrona: dois cliques seguidos em "Aplicar reajuste" não gravam duas vezes
  const enviando = useRef(false);
  const [percentual, setPercentual] = useState('');
  const [especialidade, setEspecialidade] = useState<EspecialidadeEnum | ''>('');
  const [vigencia, setVigencia] = useState('');
  const [previa, setPrevia] = useState<ResultadoReajuste | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  // Só as especialidades que têm valor na tabela
  const opcoes = useMemo(() => {
    const presentes = new Set(itens.map((i) => ESPECIALIDADE_DO_PROCEDIMENTO[i.nomeProcedimento]));
    return GRUPOS_TABELA.filter((g) => presentes.has(g.especialidade));
  }, [itens]);

  const fechar = () => {
    setPercentual('');
    setEspecialidade('');
    setVigencia('');
    setPrevia(null);
    setErros({});
    setErroGeral(null);
    onClose();
  };

  // Qualquer mudança invalida a prévia
  const mudou = (f: () => void) => {
    f();
    setPrevia(null);
    setErros({});
    setErroGeral(null);
  };

  const pedido = (simular: boolean): ReajusteTabelaRequest | null => {
    const n = lerPercentual(percentual);
    if (n === null) {
      setErros({ percentual: MSG_PERCENTUAL });
      return null;
    }
    return {
      percentual: n,
      ...(especialidade ? { especialidade } : {}),
      ...(vigencia ? { tabelaVigenteDesde: vigencia } : {}),
      simular,
    };
  };

  const enviar = async (simular: boolean) => {
    if (enviando.current) return;
    const req = pedido(simular);
    if (!req) return;
    enviando.current = true;
    setErroGeral(null);
    try {
      const r = await reajusteM.mutateAsync(req);
      if (simular) {
        setPrevia(r);
        return;
      }
      onReajustado(r);
      bokkaToast.success(
        r.itensAlterados === 1 ? 'Reajuste aplicado a 1 valor.' : `Reajuste aplicado a ${r.itensAlterados} valores.`,
      );
      fechar();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Alteração simultânea: avisa com a mensagem do servidor e recarrega a tabela
        bokkaToast.error(err.friendlyMessage());
        fechar();
        onConflito();
        return;
      }
      const fe = err instanceof ApiError ? err.fieldErrors() : {};
      if (Object.keys(fe).length) setErros(fe);
      else setErroGeral(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível reajustar os valores. Tente novamente.');
    } finally {
      enviando.current = false;
    }
  };

  const mudancas = useMemo(() => {
    if (!previa) return [];
    const antes = new Map(itens.map((i) => [i.nomeProcedimento, i.valorCentavos]));
    return previa.itens
      .filter((i) => antes.has(i.nomeProcedimento) && antes.get(i.nomeProcedimento) !== i.valorCentavos)
      .map((i) => ({ nome: i.nomeProcedimento, de: antes.get(i.nomeProcedimento) ?? 0, para: i.valorCentavos }));
  }, [previa, itens]);

  const submeter = (e: FormEvent) => {
    e.preventDefault();
    void enviar(!previa);
  };

  return (
    <Modal
      open={open}
      onClose={fechar}
      title="Reajustar valores"
      subtitle="Aplica um percentual aos valores gravados na tabela. Procedimentos já lançados não mudam."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={fechar} disabled={reajusteM.isPending}>
            Cancelar
          </Button>
          {previa ? (
            <Button
              onClick={() => void enviar(false)}
              loading={reajusteM.isPending}
              disabled={previa.itensAlterados === 0}
            >
              Aplicar reajuste
            </Button>
          ) : (
            <Button onClick={() => void enviar(true)} loading={reajusteM.isPending}>
              Ver prévia
            </Button>
          )}
        </>
      }
    >
      <form onSubmit={submeter} className="space-y-4" noValidate>
        {erroGeral && (
          <div role="alert" className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink">
            {erroGeral}
          </div>
        )}
        <Input
          label="Percentual"
          required
          inputMode="decimal"
          placeholder="Ex.: 7,5"
          value={percentual}
          onChange={(e) => mudou(() => setPercentual(e.target.value))}
          error={erros.percentual}
          hint="Use um número negativo para reduzir os valores. De -50% a 100%."
        />
        <Select
          label="Aplicar a"
          value={especialidade}
          onChange={(e) => mudou(() => setEspecialidade(e.target.value as EspecialidadeEnum | ''))}
          error={erros.especialidade}
          options={[
            { value: '', label: 'Todos os procedimentos' },
            ...opcoes.map((g) => ({ value: g.especialidade, label: g.rotulo })),
          ]}
        />
        <Input
          label="Nova vigência a partir de"
          type="date"
          value={vigencia}
          onChange={(e) => mudou(() => setVigencia(e.target.value))}
          error={erros.tabelaVigenteDesde}
          hint="Opcional. Com uma data posterior à atual, a versão anterior fica guardada no histórico."
        />

        {previa && (
          <div role="status" className="rounded-lg border border-bokka-border bg-bokka-surface-2 p-3 text-sm">
            <p className="font-semibold text-bokka-ink">
              {previa.itensAlterados === 0
                ? 'Nenhum valor muda com este percentual.'
                : previa.itensAlterados === 1
                  ? '1 valor será alterado.'
                  : `${previa.itensAlterados} valores serão alterados.`}
            </p>
            {mudancas.length > 0 && (
              <ul className="mt-2 space-y-1 text-bokka-ink-2">
                {mudancas.slice(0, MAX_EXEMPLOS).map((m) => (
                  <li key={m.nome} className="flex justify-between gap-3">
                    <span className="truncate">{nomeProcLabel[m.nome]}</span>
                    <span className="shrink-0 tabular-nums">
                      {centavosEmReais(m.de)} <span aria-hidden="true">→</span>
                      <span className="sr-only">passa para</span> <strong className="text-bokka-ink">{centavosEmReais(m.para)}</strong>
                    </span>
                  </li>
                ))}
                {mudancas.length > MAX_EXEMPLOS && (
                  <li className="text-bokka-ink-3">E mais {mudancas.length - MAX_EXEMPLOS}.</li>
                )}
              </ul>
            )}
            {previa.tabelaVigenteDesde && (
              <p className="mt-2 text-xs text-bokka-ink-3">Vigência da tabela: a partir de {formatDate(previa.tabelaVigenteDesde)}.</p>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
};

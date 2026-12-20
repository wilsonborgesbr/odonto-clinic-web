import { useMemo, useRef } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { nomeProcLabel } from '../../lib/procedimentoLabels';
import {
  NOME_ESPECIALIDADE,
  OPCOES_TIPO_CALCULO,
  PRIORIDADE_REGRAS,
  lerPercentual,
  regrasValem,
  type LinhaRegra,
} from '../../lib/relatorioComissoes';
import { cn } from '../../lib/utils';
import { useCatalogoProcedimentos } from '../../services/comissaoService';
import type { EscopoRegraComissao, ModeloRemuneracao, TipoCalculoComissao } from '../../types';
import { NotaRelatorio } from '../relatorios/NotaRelatorio';
import { Button } from '../ui/Button';
import { CurrencyInput, Input, Select } from '../ui/Field';
import { Skeleton } from '../ui/Skeleton';
import { AlertaAcao } from './PartesComissao';

interface BlocoRegrasComissaoProps {
  aberto: boolean;
  onAberto: (aberto: boolean) => void;
  linhas: LinhaRegra[];
  onLinhas: (linhas: LinhaRegra[]) => void;
  modelo: ModeloRemuneracao;
  /** Erros por posição: regras[i].campo. */
  erros: Record<string, string>;
  desabilitado: boolean;
}

const ESCOPOS: { value: EscopoRegraComissao; label: string }[] = [
  { value: 'ESPECIALIDADE', label: 'Especialidade' },
  { value: 'PROCEDIMENTO', label: 'Procedimento' },
];

/** Regras por especialidade ou procedimento, em percentual ou valor fixo (seções 31 e 35). Recolhido por padrão. */
export const BlocoRegrasComissao = ({
  aberto,
  onAberto,
  linhas,
  onLinhas,
  modelo,
  erros,
  desabilitado,
}: BlocoRegrasComissaoProps) => {
  const catalogo = useCatalogoProcedimentos(aberto);
  const proxima = useRef(linhas.reduce((m, l) => Math.max(m, l.chave), -1) + 1);
  const ativo = regrasValem(modelo);
  // Erros que não cabem num campo de linha (a lista inteira, posição que não existe mais)
  const errosForaDasLinhas = [
    ...new Set(
      Object.entries(erros)
        .filter(([campo]) => {
          const m = /^regras\[(\d+)\]\.(escopo|especialidade|nomeProcedimento|tipoCalculo|percentual|valorFixoCentavos)$/.exec(campo);
          return !m || Number(m[1]) >= linhas.length;
        })
        .map(([, msg]) => msg),
    ),
  ];

  const especialidades = useMemo(
    () => (catalogo.data?.especialidades ?? []).map((e) => ({ value: e, label: NOME_ESPECIALIDADE[e] })),
    [catalogo.data],
  );
  const gruposProcedimentos = useMemo(
    () =>
      (catalogo.data?.especialidades ?? []).map((e) => ({
        rotulo: NOME_ESPECIALIDADE[e],
        options: (catalogo.data?.procedimentos ?? [])
          .filter((p) => p.especialidade === e)
          .map((p) => ({ value: p.nomeProcedimento, label: nomeProcLabel[p.nomeProcedimento] ?? p.nome })),
      })),
    [catalogo.data],
  );

  const mudar = (chave: number, parcial: Partial<LinhaRegra>) =>
    onLinhas(linhas.map((l) => (l.chave === chave ? { ...l, ...parcial } : l)));

  return (
    <div className="rounded-xl border border-bokka-border">
      <button
        type="button"
        onClick={() => onAberto(!aberto)}
        aria-expanded={aberto}
        className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium text-bokka-ink hover:bg-bokka-hover focus-visible:outline-2 focus-visible:outline-bokka-focus"
      >
        <span>
          Regras de comissão por especialidade ou procedimento
          <span className="ml-1.5 font-normal text-bokka-ink-3">
            {linhas.length === 0 ? '(opcional)' : `(${linhas.length})`}
          </span>
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform', aberto && 'rotate-180')} aria-hidden="true" />
      </button>

      {aberto && (
        <div className="space-y-3 border-t border-bokka-border px-3.5 pb-3.5 pt-3">
          {!ativo && (
            <NotaRelatorio>
              As regras não se aplicam a este modelo. Ficam mantidas e voltam a valer nos modelos com comissão por
              procedimento.
            </NotaRelatorio>
          )}
          <p className="text-xs text-bokka-ink-3">{PRIORIDADE_REGRAS}</p>

          {errosForaDasLinhas.length > 0 && (
            <AlertaAcao>{errosForaDasLinhas.join(' ')}</AlertaAcao>
          )}
          {catalogo.isError ? (
            <div className="flex flex-wrap items-center gap-3">
              <AlertaAcao>Não foi possível carregar a lista de procedimentos.</AlertaAcao>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                loading={catalogo.isFetching}
                onClick={() => void catalogo.refetch()}
              >
                Tentar novamente
              </Button>
            </div>
          ) : !catalogo.data ? (
            <Skeleton className="h-16 w-full" rounded="lg" />
          ) : (
            <ul className="space-y-3">
              {linhas.map((l, i) => {
                const erroAlvo = erros[`regras[${i}].especialidade`] ?? erros[`regras[${i}].nomeProcedimento`];
                return (
                  <li
                    key={l.chave}
                    className="grid grid-cols-[5rem_1fr_auto] items-start gap-2 sm:grid-cols-[9.5rem_1fr_5rem_8rem_auto]"
                  >
                    <Select
                      label="Aplicar a"
                      containerClassName="col-span-3 sm:col-span-1"
                      value={l.escopo}
                      onChange={(e) => mudar(l.chave, { escopo: e.target.value as EscopoRegraComissao, alvo: '' })}
                      options={ESCOPOS}
                      error={erros[`regras[${i}].escopo`]}
                      disabled={desabilitado}
                    />
                    <Select
                      label={l.escopo === 'ESPECIALIDADE' ? 'Especialidade' : 'Procedimento'}
                      containerClassName="col-span-3 sm:col-span-1"
                      value={l.alvo}
                      onChange={(e) => mudar(l.chave, { alvo: e.target.value })}
                      placeholder={l.escopo === 'ESPECIALIDADE' ? 'Selecione a especialidade' : 'Selecione o procedimento'}
                      options={l.escopo === 'ESPECIALIDADE' ? especialidades : []}
                      grupos={l.escopo === 'PROCEDIMENTO' ? gruposProcedimentos : undefined}
                      error={erroAlvo}
                      disabled={desabilitado}
                    />
                    <Select
                      label="Cálculo"
                      value={l.tipo}
                      onChange={(e) => mudar(l.chave, { tipo: e.target.value as TipoCalculoComissao })}
                      options={OPCOES_TIPO_CALCULO}
                      error={erros[`regras[${i}].tipoCalculo`]}
                      disabled={desabilitado}
                    />
                    {l.tipo === 'VALOR_FIXO' ? (
                      <CurrencyInput
                        label="Valor fixo"
                        value={l.valorFixo}
                        onChange={(v) => mudar(l.chave, { valorFixo: v })}
                        error={erros[`regras[${i}].valorFixoCentavos`]}
                        disabled={desabilitado}
                      />
                    ) : (
                      <Input
                        label="Percentual (%)"
                        inputMode="decimal"
                        value={l.percentual}
                        onChange={(e) => mudar(l.chave, { percentual: e.target.value })}
                        hint={modelo === 'MISTO' && lerPercentual(l.percentual).valor === 0 ? 'Coberto pela diária' : undefined}
                        error={erros[`regras[${i}].percentual`]}
                        disabled={desabilitado}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => onLinhas(linhas.filter((x) => x.chave !== l.chave))}
                      disabled={desabilitado}
                      className="mt-7 rounded-lg p-2 text-bokka-ink-3 hover:bg-bokka-hover hover:text-bokka-danger-ink focus-visible:outline-2 focus-visible:outline-bokka-focus disabled:opacity-50"
                      aria-label={`Remover a regra ${i + 1}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {modelo === 'MISTO' && (
            <p className="text-xs text-bokka-ink-3">Informe 0% para procedimentos cobertos pela diária.</p>
          )}
          <Button
            type="button"
            size="sm"
            variant="secondary"
            icon={<Plus className="h-4 w-4" strokeWidth={2} />}
            disabled={desabilitado || !catalogo.data}
            onClick={() =>
              onLinhas([
                ...linhas,
                {
                  chave: proxima.current++,
                  escopo: 'ESPECIALIDADE',
                  alvo: '',
                  tipo: modelo === 'VALOR_FIXO' ? 'VALOR_FIXO' : 'PERCENTUAL',
                  percentual: '',
                  valorFixo: undefined,
                },
              ])
            }
          >
            Adicionar regra
          </Button>
        </div>
      )}
    </div>
  );
};

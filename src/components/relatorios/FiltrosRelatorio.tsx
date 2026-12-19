import { useId, type ReactNode } from 'react';
import type { FiltrosRelatorio as Filtros } from '../../hooks/useFiltrosRelatorio';
import { NOME_ATALHO, type AtalhoPeriodo } from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import type { ComparacaoRelatorio } from '../../types';
import { Input, Select } from '../ui/Field';

// ============ GRUPO DE OPÇÕES (radios com cara de pílula) ============

interface GrupoOpcoesProps<T extends string> {
  legenda: string;
  legendaOculta?: boolean;
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  onValor: (v: T) => void;
  desabilitado?: boolean;
}

/** Radios nativos (setas do teclado e leitor de tela funcionam) com cara de pílula; quebram linha no celular. */
export const GrupoOpcoes = <T extends string>({
  legenda,
  legendaOculta = false,
  opcoes,
  valor,
  onValor,
  desabilitado,
}: GrupoOpcoesProps<T>) => {
  const nome = useId();
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0" disabled={desabilitado}>
      <legend className={legendaOculta ? 'sr-only' : 'mb-1.5 p-0 text-sm font-medium text-bokka-ink-2'}>{legenda}</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => {
          const marcado = o.valor === valor;
          return (
            <label
              key={o.valor}
              className={cn(
                'relative inline-flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold transition-colors',
                'has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-bokka-focus',
                'has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-60',
                marcado
                  ? 'border-bokka-primary bg-bokka-primary-soft text-bokka-primary-text'
                  : 'border-bokka-border-strong bg-bokka-surface text-bokka-ink-2 hover:bg-bokka-hover hover:text-bokka-ink',
              )}
            >
              <input
                type="radio"
                name={nome}
                value={o.valor}
                checked={marcado}
                onChange={() => onValor(o.valor)}
                className="absolute inset-0 m-0 h-full w-full cursor-[inherit] opacity-0"
                style={{ outline: 'none' }}
              />
              {o.rotulo}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

// ============ FILTROS DE PERÍODO E COMPARAÇÃO ============

const NOME_COMPARACAO: Record<ComparacaoRelatorio, string> = {
  NENHUM: 'Sem comparação',
  ANTERIOR: 'Período anterior',
  CUSTOM: 'Outro período',
};

interface FiltrosRelatorioProps {
  filtros: Filtros;
  atalhos: AtalhoPeriodo[];
  /** Comparações oferecidas; vazio esconde o controle. */
  comparacoes: ComparacaoRelatorio[];
  /** Mensagens de campo do 400 do backend (`de`, `ate`, `compDe`, `compAte`...). */
  errosServidor?: Record<string, string>;
  /** Filtros próprios do relatório (agrupamento, previsto, forma de pagamento...). */
  children?: ReactNode;
  /** Texto curto sob a comparação (ex.: "No seu plano, a comparação é com o período anterior."). */
  apoioComparacao?: string;
}

/** Barra de filtros dos relatórios: atalhos de período, datas do Personalizado, comparação e filtros extras. */
export const FiltrosRelatorio = ({
  filtros,
  atalhos,
  comparacoes,
  errosServidor = {},
  children,
  apoioComparacao,
}: FiltrosRelatorioProps) => {
  const personalizado = filtros.atalho === 'PERSONALIZADO';
  const erroDe = errosServidor.de ?? (personalizado && !filtros.deCampo ? filtros.erroPeriodo : null);
  const erroAte = errosServidor.ate ?? (personalizado && filtros.deCampo ? filtros.erroPeriodo : null);
  // Erro de período num atalho (ex.: diário acima de 731 dias): aparece abaixo dos atalhos
  const erroAtalho = !personalizado ? (errosServidor.de ?? errosServidor.ate ?? filtros.erroPeriodo) : null;
  const erroCompDe = errosServidor.compDe ?? (!filtros.compDe ? filtros.erroComparacao : null);
  const erroCompAte = errosServidor.compAte ?? (filtros.compDe ? filtros.erroComparacao : null);

  return (
    <section
      aria-label="Filtros do relatório"
      className="min-w-0 rounded-2xl border border-bokka-border bg-bokka-surface p-4 shadow-sm lg:p-5"
    >
      <div className="flex flex-col gap-4">
        <GrupoOpcoes
          legenda="Período"
          opcoes={atalhos.map((a) => ({ valor: a, rotulo: NOME_ATALHO[a] }))}
          valor={filtros.atalho}
          onValor={filtros.trocarAtalho}
        />
        {erroAtalho && (
          <p role="alert" className="-mt-2 text-xs font-medium text-bokka-danger-ink">
            {erroAtalho}
          </p>
        )}

        {personalizado && (
          <div className="grid grid-cols-1 gap-3 sm:max-w-md sm:grid-cols-2">
            <Input
              type="date"
              label="De"
              value={filtros.deCampo}
              onChange={(e) => filtros.trocarData('de', e.target.value)}
              error={erroDe ?? undefined}
            />
            <Input
              type="date"
              label="Até"
              value={filtros.ateCampo}
              onChange={(e) => filtros.trocarData('ate', e.target.value)}
              error={erroAte ?? undefined}
            />
          </div>
        )}

        {(comparacoes.length > 1 || children) && (
          <div className="flex flex-col gap-4 border-t border-bokka-border pt-4 lg:flex-row lg:flex-wrap lg:items-start lg:gap-x-8">
            {comparacoes.length > 1 && (
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
                <Select
                  label="Comparar com"
                  containerClassName="sm:w-52"
                  value={filtros.comparar}
                  onChange={(e) => filtros.trocarComparar(e.target.value as ComparacaoRelatorio)}
                  options={comparacoes.map((c) => ({ value: c, label: NOME_COMPARACAO[c] }))}
                  error={errosServidor.comparar}
                  hint={apoioComparacao}
                />
                {filtros.comparar === 'CUSTOM' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      type="date"
                      label="Comparar de"
                      value={filtros.compDe}
                      onChange={(e) => filtros.trocarDataComparacao('compDe', e.target.value)}
                      error={erroCompDe ?? undefined}
                    />
                    <Input
                      type="date"
                      label="Até"
                      value={filtros.compAte}
                      onChange={(e) => filtros.trocarDataComparacao('compAte', e.target.value)}
                      error={erroCompAte ?? undefined}
                    />
                  </div>
                )}
              </div>
            )}
            {children}
          </div>
        )}
      </div>
    </section>
  );
};

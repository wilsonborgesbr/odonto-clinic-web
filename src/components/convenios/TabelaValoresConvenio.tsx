import { useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, Copy } from 'lucide-react';
import { nomeProcLabel } from '../../lib/procedimentoLabels';
import {
  GRUPOS_TABELA,
  TOTAL_PROCEDIMENTOS,
  copiarTabela,
  preenchidos,
  procedimentoCombina,
  type CamposTabela,
  type ModoCopiaTabela,
} from '../../lib/tabelaConvenio';
import { cn } from '../../lib/utils';
import type { Convenio, NomeProcedimentoEnum } from '../../types';
import { GrupoOpcoes } from '../relatorios/FiltrosRelatorio';
import { Button } from '../ui/Button';
import { CurrencyInput, Input, Select } from '../ui/Field';

interface TabelaValoresConvenioProps {
  campos: CamposTabela;
  onCampos: (c: CamposTabela) => void;
  vigencia: string;
  onVigencia: (v: string) => void;
  /** Erros por procedimento: "NOME.valorCentavos" ou "NOME.codigoTuss"; "tabelaVigenteDesde" para a data. */
  erros: Record<string, string>;
  /** Outros convênios ativos com tabela, para copiar. */
  origens: Convenio[];
  desabilitado: boolean;
  /** Título do bloco; padrão "Tabela de valores". */
  titulo?: string;
  /** Explicação no topo do bloco aberto. */
  ajuda?: string;
  /** Começa aberto (ex.: tela própria da tabela). */
  abertoInicial?: boolean;
  /** Ações sobre a tabela gravada (reajuste e histórico), logo abaixo da orientação. */
  acoes?: ReactNode;
  /** Sem a permissão TABELA_PRECOS: valores só para consulta, sem cópia nem edição. */
  somenteLeitura?: boolean;
}

const MODOS: { valor: ModoCopiaTabela; rotulo: string }[] = [
  { valor: 'PREENCHER_VAZIOS', rotulo: 'Preencher vazios' },
  { valor: 'SOBRESCREVER', rotulo: 'Sobrescrever' },
];

/** Valores por procedimento, em reais, com código TUSS opcional. Só os preenchidos são gravados. */
export const TabelaValoresConvenio = ({
  campos,
  onCampos,
  vigencia,
  onVigencia,
  erros,
  origens,
  desabilitado,
  titulo = 'Tabela de valores',
  ajuda = 'Informe apenas os procedimentos com valor acordado. Os demais terão o valor informado na ficha do paciente.',
  abertoInicial = false,
  acoes,
  somenteLeitura = false,
}: TabelaValoresConvenioProps) => {
  const bloqueado = desabilitado || somenteLeitura;
  const [aberto, setAberto] = useState(() => abertoInicial || Object.keys(erros).length > 0 || preenchidos(campos) > 0);
  // Erro novo (do cliente ou do servidor) reabre o bloco
  const temErro = Object.keys(erros).length > 0;
  const [tinhaErro, setTinhaErro] = useState(temErro);
  if (temErro !== tinhaErro) {
    setTinhaErro(temErro);
    if (temErro) setAberto(true);
  }
  const [busca, setBusca] = useState('');
  const [copia, setCopia] = useState<{ origemId: string; modo: ModoCopiaTabela } | null>(null);
  const total = preenchidos(campos);
  const origem = origens.find((o) => o.id === copia?.origemId);

  const mudar = (p: NomeProcedimentoEnum, parcial: Partial<{ valor: number | undefined; tuss: string }>) => {
    const atual = campos[p] ?? { valor: undefined, tuss: '' };
    onCampos({ ...campos, [p]: { ...atual, ...parcial } });
  };

  const grupos = GRUPOS_TABELA.map((g) => ({
    ...g,
    procedimentos: g.procedimentos.filter((p) => procedimentoCombina(p, busca)),
  })).filter((g) => g.procedimentos.length > 0);

  return (
    <section className="rounded-xl border border-bokka-border">
      <button
        type="button"
        onClick={() => setAberto(!aberto)}
        aria-expanded={aberto}
        className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold text-bokka-ink hover:bg-bokka-hover focus-visible:outline-2 focus-visible:outline-bokka-focus"
      >
        <span>
          {titulo}
          <span className="ml-1.5 font-normal text-bokka-ink-3">
            {total === 0 ? '(opcional)' : `(${total} de ${TOTAL_PROCEDIMENTOS} procedimentos)`}
          </span>
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform', aberto && 'rotate-180')} aria-hidden="true" />
      </button>

      {aberto && (
        <div className="space-y-4 border-t border-bokka-border px-3.5 pb-4 pt-3">
          <p className="text-xs text-bokka-ink-3">{somenteLeitura ? 'Somente consulta. Para alterar os valores, é necessária a permissão “Tabela de preços”.' : ajuda}</p>
          {acoes}
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Vigente desde"
              type="date"
              value={vigencia}
              onChange={(e) => onVigencia(e.target.value)}
              hint={somenteLeitura ? undefined : 'Opcional.'}
              error={erros.tabelaVigenteDesde}
              disabled={bloqueado}
            />
            <Input
              label="Buscar procedimento"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Ex.: Profilaxia"
            />
          </div>

          {!somenteLeitura &&
            origens.length > 0 &&
            (copia ? (
              <div className="space-y-3 rounded-lg border border-bokka-border bg-bokka-surface-2 p-3">
                <Select
                  label="Copiar valores de"
                  value={copia.origemId}
                  onChange={(e) => setCopia({ ...copia, origemId: e.target.value })}
                  placeholder="Selecione o convênio"
                  options={origens.map((o) => ({ value: o.id ?? '', label: o.nome ?? '' }))}
                />
                <GrupoOpcoes
                  legenda="Modo de cópia"
                  opcoes={MODOS}
                  valor={copia.modo}
                  onValor={(modo) => setCopia({ ...copia, modo })}
                />
                {origem && (
                  <p className="text-xs text-bokka-ink-2">
                    {copia.modo === 'PREENCHER_VAZIOS'
                      ? `Os valores de ${origem.nome} serão copiados apenas para os procedimentos sem valor.`
                      : `Os valores de ${origem.nome} substituirão os valores atuais dos mesmos procedimentos; os demais serão mantidos.`}{' '}
                    A tabela é gravada ao salvar o convênio.
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={!origem || desabilitado}
                    onClick={() => {
                      if (!origem) return;
                      onCampos(copiarTabela(campos, origem.tabelaValores ?? [], copia.modo));
                      setCopia(null);
                    }}
                  >
                    Confirmar cópia
                  </Button>
                  <Button type="button" size="sm" variant="secondary" onClick={() => setCopia(null)}>
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                icon={<Copy className="h-4 w-4" />}
                disabled={desabilitado}
                onClick={() => setCopia({ origemId: '', modo: 'PREENCHER_VAZIOS' })}
              >
                Copiar valores de outro convênio
              </Button>
            ))}

          {grupos.length === 0 ? (
            <p className="py-3 text-center text-sm text-bokka-ink-3">Nenhum procedimento encontrado.</p>
          ) : (
            grupos.map((g) => (
              <div key={g.especialidade}>
                {/* Especialidade em destaque (cor principal, negrito); Valor e Código TUSS continuam discretos */}
                <div className="mb-1.5 hidden grid-cols-[1fr_9rem_8rem] items-end gap-2 text-xs font-semibold uppercase tracking-wide text-bokka-ink-3 sm:grid">
                  <span className="text-sm font-bold text-bokka-ink">{g.rotulo}</span>
                  <span>Valor</span>
                  <span>Código TUSS</span>
                </div>
                <p className="mb-1.5 text-sm font-bold uppercase tracking-wide text-bokka-ink sm:hidden">{g.rotulo}</p>
                <ul className="divide-y divide-bokka-border">
                  {g.procedimentos.map((p) => {
                    const c = campos[p];
                    const nome = nomeProcLabel[p] ?? p;
                    const erro = erros[`${p}.valorCentavos`] ?? erros[`${p}.codigoTuss`];
                    return (
                      <li key={p} className="py-1.5">
                        <div className="grid grid-cols-[1fr_7.5rem] items-center gap-2 sm:grid-cols-[1fr_9rem_8rem]">
                          <span className="col-span-2 text-sm text-bokka-ink sm:col-span-1">{nome}</span>
                          <CurrencyInput
                            aria-label={`Valor de ${nome}`}
                            value={c?.valor}
                            onChange={(v) => mudar(p, { valor: v })}
                            disabled={bloqueado}
                          />
                          <Input
                            aria-label={`Código TUSS de ${nome}`}
                            value={c?.tuss ?? ''}
                            onChange={(e) => mudar(p, { tuss: e.target.value })}
                            placeholder="Opcional"
                            maxLength={20}
                            disabled={bloqueado}
                          />
                        </div>
                        {erro && <p className="mt-1 text-xs font-medium text-bokka-danger-ink">{erro}</p>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
};

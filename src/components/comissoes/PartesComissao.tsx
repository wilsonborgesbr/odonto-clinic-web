import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { deCentavos } from '../../lib/dinheiro';
import { dataBr } from '../../lib/produtividade';
import {
  PACIENTE_NAO_INFORMADO,
  NOME_ORIGEM_PERCENTUAL,
  ehAjusteDiaria,
  nomeMotivoAjuste,
  origemDoItem,
  comissaoDoItem,
} from '../../lib/relatorioComissoes';
import { NAO_SE_APLICA, moeda } from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import type { AjusteComissao, ItemComissao } from '../../types';
import { TabelaRelatorio, type ColunaTabela } from '../relatorios/TabelaRelatorio';
import { Button } from '../ui/Button';
import { useTermoClinica } from '../../hooks/useTermoClinica';

// ============ ABAS DA SEÇÃO ============

const ABAS = [
  { para: '/relatorios/comissoes', rotulo: 'Apuração', fim: true },
  { para: '/relatorios/comissoes/diarias', rotulo: 'Diárias', fim: false },
  { para: '/relatorios/comissoes/fechamentos', rotulo: 'Fechamentos', fim: false },
  { para: '/relatorios/comissoes/configuracao', rotulo: 'Configuração', fim: false },
];

/** Navegação entre apuração, diárias, fechamentos e configuração das comissões. */
export const AbasComissoes = () => (
  <nav aria-label="Seções das comissões" className="-mx-1 overflow-x-auto px-1">
    <ul className="flex min-w-max gap-1 border-b border-bokka-border">
      {ABAS.map((a) => (
        <li key={a.para}>
          <NavLink
            to={a.para}
            end={a.fim}
            className={({ isActive }) =>
              cn(
                '-mb-px inline-flex h-10 items-center border-b-2 px-3 text-sm font-semibold transition-colors',
                isActive
                  ? 'border-bokka-primary text-bokka-primary-text'
                  : 'border-transparent text-bokka-ink-3 hover:border-bokka-border-strong hover:text-bokka-ink',
              )
            }
          >
            {a.rotulo}
          </NavLink>
        </li>
      ))}
    </ul>
  </nav>
);

// ============ ERROS DAS AÇÕES ============

export const AlertaAcao = ({ children }: { children: string }) => (
  <div role="alert" className="rounded-lg border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink">
    {children}
  </div>
);

// ============ PACIENTE ============

const NomePaciente = ({ id, nome }: { id: string | null; nome: string | null }) => {
  const { hasPermissao } = useAuth();
  const texto = nome ?? PACIENTE_NAO_INFORMADO;
  if (!id || !nome || !hasPermissao('PACIENTES')) return <>{texto}</>;
  return (
    <Link to={`/pacientes/${id}`} className="font-medium text-bokka-link underline-offset-2 hover:underline">
      {texto}
    </Link>
  );
};

// ============ AJUSTES ============

/**
 * Ajustes de estorno, contestação ou mudança depois de um fechamento: ficam em destaque para o dono revisar antes de
 * fechar o próximo repasse. O fechamento passado nunca é alterado.
 */
export const ListaAjustes = ({
  ajustes,
  mascarado,
  titulo,
}: {
  ajustes: AjusteComissao[];
  mascarado: boolean;
  titulo: string;
}) => (
  <section aria-label={titulo} className="rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft/60 p-4">
    <div className="flex items-start gap-2.5">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-bokka-warning-ink" strokeWidth={2} aria-hidden="true" />
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-bokka-ink">{titulo}</h3>
        <p className="mt-0.5 text-xs text-bokka-ink-2">
          Lançamentos alterados após o fechamento. O fechamento anterior não é modificado; a diferença entra neste
          período.
        </p>
      </div>
    </div>
    <ul className="mt-3 divide-y divide-bokka-warning/20">
      {ajustes.map((a) => (
        <li key={a.chave} className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0 text-sm">
            <p className="font-semibold text-bokka-ink">
              {nomeMotivoAjuste(a)}
            </p>
            <p className="mt-0.5 text-bokka-ink-2">
              {ehAjusteDiaria(a) ? 'Diária de atendimento' : <NomePaciente id={a.pacienteId} nome={a.pacienteNome} />} ·
              registrado em {dataBr(a.criadoEm.slice(0, 10))}
            </p>
            <p className="mt-0.5 text-xs text-bokka-ink-3">
              {ehAjusteDiaria(a) ? (
                <>
                  Diária alterada de {moeda(a.valorBaseAnterior, mascarado)} para {moeda(a.valorBaseAtual, mascarado)}.
                </>
              ) : (
                <>
                  Base alterada de {moeda(a.valorBaseAnterior, mascarado)} para {moeda(a.valorBaseAtual, mascarado)},
                  {a.valorFixoCentavos != null
                    ? ` valor fixo de ${moeda(deCentavos(a.valorFixoCentavos), mascarado)}.`
                    : ` percentual de ${comissaoDoItem(a, mascarado)}.`}
                </>
              )}
            </p>
          </div>
          <p
            className={cn(
              'shrink-0 text-sm font-bold tabular-nums',
              a.valor < 0 ? 'text-bokka-danger-ink' : 'text-bokka-success-ink',
            )}
          >
            <span className="sr-only">{a.valor < 0 ? 'Desconto de ' : 'Acréscimo de '}</span>
            {moeda(a.valor, mascarado)}
          </p>
        </li>
      ))}
    </ul>
  </section>
);

// ============ ITENS ============

const PASSO = 50;

/** Itens da comissão (a fechar ou congelados num fechamento), mostrados aos poucos para listas longas. */
export const TabelaItensComissao = ({
  itens,
  mascarado,
  legenda,
}: {
  itens: ItemComissao[];
  mascarado: boolean;
  legenda: string;
}) => {
  const [limite, setLimite] = useState(PASSO);
  const termo = useTermoClinica();
  const colunas: ColunaTabela<ItemComissao>[] = [
    {
      id: 'paciente',
      titulo: 'Paciente',
      render: (i) => (i.tipo === 'DIARIA' ? NAO_SE_APLICA : <NomePaciente id={i.pacienteId} nome={i.pacienteNome} />),
    },
    { id: 'data', titulo: 'Data', render: (i) => dataBr(i.data) },
    { id: 'origem', titulo: 'Origem', render: (i) => origemDoItem(i, termo) },
    {
      id: 'base',
      titulo: 'Valor base',
      numerica: true,
      render: (i) => (i.valorBase == null ? NAO_SE_APLICA : moeda(i.valorBase, mascarado)),
    },
    {
      id: 'percentual',
      titulo: 'Percentual ou valor fixo',
      numerica: true,
      render: (i) =>
        i.tipo === 'DIARIA' ? (
          NAO_SE_APLICA
        ) : (
          <span className="inline-flex flex-col items-end leading-tight">
            {comissaoDoItem(i, mascarado)}
            {i.origemPercentual && (
              <span className="text-xs font-normal text-bokka-ink-3">{NOME_ORIGEM_PERCENTUAL[i.origemPercentual]}</span>
            )}
          </span>
        ),
    },
    { id: 'comissao', titulo: 'Comissão', numerica: true, render: (i) => moeda(i.valorComissao, mascarado) },
  ];
  return (
    <div>
      <TabelaRelatorio<ItemComissao>
        legenda={legenda}
        colunas={colunas}
        linhas={itens.slice(0, limite)}
        chave={(i) => i.chave}
      />
      {itens.length > limite && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-bokka-ink-3">
          <span>
            Exibindo {limite} de {itens.length} itens.
          </span>
          <Button type="button" size="sm" variant="secondary" onClick={() => setLimite((l) => l + PASSO * 4)}>
            Exibir mais itens
          </Button>
        </div>
      )}
    </div>
  );
};

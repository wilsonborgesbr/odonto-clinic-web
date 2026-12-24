import { Link } from 'react-router-dom';
import {
  CalendarClock,
  ChevronRight,
  ClipboardList,
  HandCoins,
  ImagePlus,
  Megaphone,
  Package,
  Percent,
  Receipt,
  UserRoundCheck,
  Repeat,
  Scale,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { usePlanoRelatorios, usePlanosAssinatura } from '../../services/assinaturaService';
import { useLogoClinica } from '../../services/logoClinicaService';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import type { PermissaoEnum } from '../../types';
import type { FrasesTermo } from '../../lib/termoClinica';

/** O que o plano sem relatórios avançados (Start) vê de cada relatório. */
type AcessoNoPlano = 'completo' | 'resumo' | 'bloqueado' | 'parcial';

interface ItemCatalogo {
  rota: string;
  titulo: string;
  descricao: string;
  icone: LucideIcon;
  /** O perfil precisa de todas (a retenção cruza pacientes e agenda). */
  permissoes: PermissaoEnum[];
  noPlanoBasico: AcessoNoPlano;
  /** Texto do selo no plano básico (resumo ou parte avançada). */
  seloBasico?: string;
}

interface GrupoCatalogo {
  id: string;
  titulo: string;
  itens: ItemCatalogo[];
}

const gruposCatalogo = (t: FrasesTermo): GrupoCatalogo[] => [
  {
    id: 'financeiro',
    titulo: 'Financeiro',
    itens: [
      {
        rota: '/relatorios/dre',
        titulo: 'DRE gerencial',
        descricao: 'Receitas, taxas e despesas por categoria, com o resultado e a margem do período.',
        icone: Scale,
        permissoes: ['AUDITORIA_FINANCEIRA'],
        noPlanoBasico: 'bloqueado',
      },
      {
        rota: '/relatorios/fluxo-caixa',
        titulo: 'Fluxo de caixa',
        descricao: 'Entradas e saídas por mês ou por dia, com o previsto a receber e a pagar.',
        icone: Wallet,
        permissoes: ['AUDITORIA_FINANCEIRA'],
        noPlanoBasico: 'bloqueado',
      },
      {
        rota: '/relatorios/faturamento',
        titulo: 'Faturamento',
        descricao: 'Valor recebido, pacientes que pagaram e valor médio, por forma de pagamento e por origem.',
        icone: Receipt,
        permissoes: ['AUDITORIA_FINANCEIRA'],
        noPlanoBasico: 'resumo',
        seloBasico: 'Resumo no seu plano',
      },
      {
        rota: '/relatorios/inadimplencia',
        titulo: 'Inadimplência',
        descricao: 'Contas vencidas e não pagas, por tempo de atraso, com a lista de pacientes.',
        icone: HandCoins,
        permissoes: ['AUDITORIA_FINANCEIRA'],
        noPlanoBasico: 'resumo',
        seloBasico: 'Resumo no seu plano',
      },
    ],
  },
  {
    id: 'atendimento',
    titulo: 'Pacientes e atendimento',
    itens: [
      {
        rota: '/relatorios/produtividade',
        titulo: 'Produtividade',
        descricao: `Consultas realizadas, faltas, cancelamentos e comparecimento, ${t.doTermo} e de cada dentista.`,
        icone: CalendarClock,
        permissoes: ['AGENDAMENTOS'],
        noPlanoBasico: 'parcial',
      },
      {
        rota: '/relatorios/procedimentos',
        titulo: 'Procedimentos e orçamentos',
        descricao: 'Orçamentos emitidos, conversão em tratamento e procedimentos concluídos por categoria.',
        icone: ClipboardList,
        permissoes: ['PROCEDIMENTOS'],
        noPlanoBasico: 'bloqueado',
      },
      {
        rota: '/relatorios/retencao',
        titulo: 'Retenção de pacientes',
        descricao: 'Taxa de retorno no período e relação de pacientes sem atendimento recente.',
        icone: Repeat,
        permissoes: ['PACIENTES', 'AGENDAMENTOS'],
        noPlanoBasico: 'bloqueado',
      },
      {
        rota: '/relatorios/origem-pacientes',
        titulo: 'Origem de pacientes',
        descricao: `Como os pacientes conheceram ${t.aTermo}: novos pacientes e receita por canal.`,
        icone: Megaphone,
        permissoes: ['PACIENTES'],
        noPlanoBasico: 'bloqueado',
      },
    ],
  },
  {
    id: 'estoque',
    titulo: 'Estoque',
    itens: [
      {
        rota: '/relatorios/estoque',
        titulo: 'Estoque e validade',
        descricao: 'Valor imobilizado por categoria, itens abaixo do estoque mínimo e lotes próximos ao vencimento.',
        icone: Package,
        permissoes: ['ESTOQUE'],
        noPlanoBasico: 'bloqueado',
      },
    ],
  },
  {
    id: 'dentistas',
    titulo: 'Dentistas e comissões',
    itens: [
      {
        rota: '/relatorios/comissoes',
        titulo: 'Comissões de dentistas',
        descricao: 'Percentuais, valores fixos, diárias, fechamentos, pagamentos e ajustes de cada dentista parceiro.',
        icone: Percent,
        permissoes: ['AUDITORIA_FINANCEIRA'],
        noPlanoBasico: 'bloqueado',
      },
      {
        rota: '/relatorios/faturamento-dentistas',
        titulo: 'Faturamento por dentista',
        descricao: 'Receita, produção, comissões e margem de cada dentista.',
        icone: UserRoundCheck,
        permissoes: ['AUDITORIA_FINANCEIRA'],
        noPlanoBasico: 'bloqueado',
      },
    ],
  },
];

/** Página inicial dos relatórios: só os que o perfil pode abrir, com o que o plano inclui de cada um. */
export const RelatoriosPage = () => {
  const { hasPermissao, user } = useAuth();
  // Atalho para o logotipo nos PDFs: só proprietário ou sócio e só enquanto a clínica não tiver logotipo
  const ehDono = user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO';
  const logoQ = useLogoClinica(ehDono);
  const termo = useTermoClinica();
  const plano = usePlanoRelatorios();
  const planos = usePlanosAssinatura().data;
  const basico = !!plano.foraDoPlano;
  const nomeAvancado = planos?.find((p) => p.relatoriosAvancados)?.nome ?? 'Pro';
  const grupos = gruposCatalogo(termo).map((g) => ({ ...g, itens: g.itens.filter((i) => i.permissoes.every(hasPermissao)) })).filter(
    (g) => g.itens.length > 0,
  );

  const selo = (item: ItemCatalogo) => {
    if (!basico || item.noPlanoBasico === 'completo') return null;
    if (item.noPlanoBasico === 'bloqueado') return <Badge tone="primary">Plano {nomeAvancado}</Badge>;
    if (item.noPlanoBasico === 'parcial') return <Badge tone="neutral">Por dentista no {nomeAvancado}</Badge>;
    return <Badge tone="neutral">{item.seloBasico}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-bokka-ink">Relatórios</h1>
        <p className="mt-1 max-w-3xl text-sm text-bokka-ink-3">
          Números {termo.doTermo} para acompanhar o caixa, o faturamento, as contas em atraso, a agenda, os pacientes, o
          estoque e as comissões dos dentistas, com exportação em PDF, Excel e CSV.
        </p>
        {ehDono && logoQ.isSuccess && logoQ.data === null && (
          <Link
            to="/configuracoes?secao=clinica"
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-bokka-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-bokka-focus"
          >
            <ImagePlus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Adicionar o logotipo {termo.doTermo} aos relatórios
          </Link>
        )}
      </div>

      {grupos.map((g) => (
        <section key={g.id} aria-labelledby={`grupo-${g.id}`} className="space-y-2">
          <h2 id={`grupo-${g.id}`} className="text-xs font-semibold uppercase tracking-wider text-bokka-ink-3">
            {g.titulo}
          </h2>
          <ul className="divide-y divide-bokka-border overflow-hidden rounded-2xl border border-bokka-border bg-bokka-surface shadow-sm">
            {g.itens.map((item) => {
              const Icone = item.icone;
              return (
                <li key={item.rota}>
                  <Link
                    to={item.rota}
                    className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-bokka-hover focus-visible:bg-bokka-hover sm:px-5"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bokka-primary-soft text-bokka-primary-text">
                      <Icone className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-sm font-semibold text-bokka-ink">{item.titulo}</span>
                        {selo(item)}
                      </span>
                      <span className="mt-0.5 block text-pretty text-sm text-bokka-ink-3">{item.descricao}</span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-bokka-ink-3 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
};

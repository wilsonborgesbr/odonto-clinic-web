import { useMemo, useState } from 'react';
import {
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import {
  Plus,
  Pencil,
  Trash2,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Scale,
  Clock,
  TrendingUp,
  Check,
  Vault,
  Package,
  QrCode,
  FileText,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { KpiCard, Card, VisibilityToggle } from '../../components/ui/Card';
import { useFinancialVisibility } from '../../context/FinancialVisibilityContext';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { Badge, FinanceiroStatusBadge } from '../../components/ui/Badge';
import { SkeletonTableRows } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { bokkaToast } from '../../components/ui/Toast';
import { FluxoCaixaCard } from '../../components/fluxo/FluxoCaixaCard';
import { SaldoAsaasCard } from '../../components/fluxo/SaldoAsaasCard';
import type { MesFluxo } from '../../lib/fluxoCaixa';
import { ContaReceberForm } from './ContaReceberForm';
import { ContaPagarForm, categoriaPagarLabel } from './ContaPagarForm';
import { PagamentoModal } from './PagamentoModal';
import { CobrancaAsaasModal } from './CobrancaAsaasModal';
import { NotaFiscalModal } from './NotaFiscalModal';
import { usePodeEmitirNotaFiscal } from '../../hooks/usePodeEmitirNotaFiscal';
import { useNotasDasContas } from '../../services/notaFiscalAsaasService';
import { contaElegivelNota, seloNotaDaConta } from '../../lib/notaFiscalAsaas';
import { usePodeCobrarAsaas } from '../../hooks/usePodeCobrarAsaas';
import { useSaldoAsaas } from '../../hooks/useSaldoAsaas';
import { useFinanceiroAoVivo } from '../../hooks/useFinanceiroAoVivo';
import { creditoPrevistoDaConta, devolvidoDaConta } from '../../lib/cobrancaAsaas';
import { recebidoNoMes, recebidoNoTotal, recebidoPorMes } from '../../lib/caixa';
import { NotaPacientesExcluidos } from '../../components/relatorios/NotaPacientesExcluidos';
import { NotaRelatorio } from '../../components/relatorios/NotaRelatorio';
import {
  useAtualizarContaPagar,
  useAtualizarContaReceber,
  useContasPagar,
  useContasReceber,
  useRecebimentosSemPaciente,
  useCriarContaPagar,
  useCriarContaReceber,
  useExcluirContaPagar,
  useExcluirContaReceber,
  useRegistrarPagamento,
} from '../../services/financeiroService';
import { usePacienteNomes } from '../../services/pacienteService';
import { useConvenios } from '../../services/convenioService';
import { useAuth } from '../../context/AuthContext';
import { ReceberPorConvenioCard } from '../../components/financeiro/ReceberPorConvenio';
import { useEstoque } from '../../services/estoqueService';
import { ApiError } from '../../lib/api';
import { ehForaDoPlano } from '../../lib/assinatura';
import { AvisoForaDoPlano } from '../../components/AvisoForaDoPlano';
import {
  cn,
  diasAteData,
  formatCurrency,
  formatDate,
  formatDescricaoFinanceira,
  hojeIso,
  MASKED_CURRENCY,
  mesmoMes,
} from '../../lib/utils';
import type {
  CategoriaContaPagarEnum,
  ContaPagar,
  ContaReceber,
  NotaFiscalDTO,
  RegistrarRecebimentoRequest,
  StatusFinanceiroEnum,
} from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';

// ============ Helpers ============

const monthLabels = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// Datas de vencimento e pagamento são LocalDate ('AAAA-MM-DD'): nunca passar por new Date(string) (UTC).
const isSameMonth = mesmoMes;
const daysUntil = diasAteData;

type StatusFilter = 'todos' | StatusFinanceiroEnum;

const statusFilterOptions: { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos os status' },
  { value: 'PENDENTE', label: 'Pendentes' },
  { value: 'PAGO', label: 'Pagas' },
  { value: 'ATRASADO', label: 'Atrasadas' },
  { value: 'CANCELADO', label: 'Canceladas' },
];

// Cores das categorias: variáveis --cat-* de index.css (uma por categoria, com versão clara e escura).
// Servem ao gráfico (SVG) e às bolinhas da legenda/tabelas (style), por isso são var() e não classes.
const categoriaColors: Record<CategoriaContaPagarEnum, string> = {
  ALUGUEL: 'var(--cat-aluguel)',
  MATERIAL_ODONTOLOGICO: 'var(--cat-material)',
  EQUIPAMENTO: 'var(--cat-equipamento)',
  SALARIO: 'var(--cat-salario)',
  AGUA: 'var(--cat-agua)',
  LUZ: 'var(--cat-luz)',
  INTERNET: 'var(--cat-internet)',
  MANUTENCAO: 'var(--cat-manutencao)',
  IMPOSTO: 'var(--cat-imposto)',
  COMISSAO: 'var(--cat-comissao)',
  OUTRO: 'var(--cat-outro)',
};

// ============ Page ============

/** Selo discreto da NFS-e na linha da conta: autorizada, em processamento, com erro ou com alerta. */
const SeloNota = ({ nota }: { nota: NotaFiscalDTO | undefined }) => {
  const selo = seloNotaDaConta(nota);
  if (!selo) return null;
  return (
    <div className="mt-1">
      {/* Quebra em até duas linhas: a coluna de status é estreita e o selo não pode invadir as ações */}
      <Badge tone={selo.tom} className="text-[10px] leading-tight whitespace-normal text-left rounded-md">
        {selo.texto}
      </Badge>
    </div>
  );
};

export const AuditoriaPage = () => {
  const termo = useTermoClinica();
  const now = useMemo(() => new Date(), []);

  // Queries
  const receberQ = useContasReceber();
  const pagarQ = useContasPagar();
  const estoqueQ = useEstoque();
  // Saldo da conta Asaas (só dono/sócio no plano com Asaas) e recarga sozinha quando o financeiro muda
  const saldoAsaas = useSaldoAsaas();
  useFinanceiroAoVivo();

  // Mutations
  const criarReceberM = useCriarContaReceber();
  const atualizarReceberM = useAtualizarContaReceber();
  const excluirReceberM = useExcluirContaReceber();
  const pagarReceberM = useRegistrarPagamento();

  const criarPagarM = useCriarContaPagar();
  const atualizarPagarM = useAtualizarContaPagar();
  const excluirPagarM = useExcluirContaPagar();

  // UI state
  const [receberFormOpen, setReceberFormOpen] = useState(false);
  const [receberInitial, setReceberInitial] = useState<ContaReceber | null>(null);
  const [pagarFormOpen, setPagarFormOpen] = useState(false);
  const [pagarInitial, setPagarInitial] = useState<ContaPagar | null>(null);
  const [pagamentoConta, setPagamentoConta] = useState<ContaReceber | null>(null);
  // Cobrança pelo Asaas: só aparece com a conta Asaas conectada (dono/sócio, Pro ou Master); senão, só o fluxo manual
  const [cobrancaConta, setCobrancaConta] = useState<ContaReceber | null>(null);
  const podeCobrarAsaas = usePodeCobrarAsaas();
  // NFS-e: emissão manual, por conta paga (Pro e Master, permissão EMITIR_NOTA_FISCAL)
  const [notaConta, setNotaConta] = useState<ContaReceber | null>(null);
  const podeEmitirNota = usePodeEmitirNotaFiscal();
  const [confirmar, setConfirmar] = useState<
    | { tipo: 'receber'; id: string; nome: string }
    | { tipo: 'pagar'; id: string; nome: string }
    | null
  >(null);

  const [receberFilter, setReceberFilter] = useState<StatusFilter>('todos');
  const [pagarFilter, setPagarFilter] = useState<StatusFilter>('todos');
  const [novoOpen, setNovoOpen] = useState(false);

  const receber = receberQ.data ?? [];
  const semPacienteQ = useRecebimentosSemPaciente();
  const semPaciente = semPacienteQ.data;
  const pagar = pagarQ.data ?? [];
  // Só os pacientes das contas a receber exibidas (tabela e próximos vencimentos)
  const { nomes: pacienteMap } = usePacienteNomes(receber.map((c) => c.pacienteId));
  // Conta do convênio: identifica a operadora na lista (o nome vem do cadastro, quando o perfil pode lê-lo)
  const { hasPermissao } = useAuth();
  const conveniosQ = useConvenios(hasPermissao('CONVENIOS') || hasPermissao('PACIENTES'));
  const rotuloConvenio = (id: string) => {
    const nome = conveniosQ.data?.find((c) => c.id === id)?.nome;
    return nome ? `Convênio ${nome}` : 'Convênio';
  };

  // ============ KPIs ============
  // Receita pelo histórico de recebimentos: a baixa parcial conta no dia em que acontece, já sem a taxa do Asaas
  const recebidoMes = useMemo(() => recebidoPorMes(receber, semPaciente), [receber, semPaciente]);
  const receitaMes = recebidoNoMes(recebidoMes, now.getFullYear(), now.getMonth());

  const despesaMes = useMemo(
    () =>
      pagar
        .filter(
          (c) => c.status === 'PAGO' && isSameMonth(c.dataPagamento, now.getFullYear(), now.getMonth()),
        )
        .reduce((s, c) => s + (c.valor ?? 0), 0),
    [pagar, now],
  );

  const lucroLiquido = receitaMes - despesaMes;

  // Caixa disponível: saldo cumulativo em todo o histórico (só o Bokka; o saldo do Asaas fica no card dele)
  const caixaDisponivel = useMemo(() => {
    const totalRecebido = recebidoNoTotal(recebidoMes);
    const totalPago = pagar
      .filter((c) => c.status === 'PAGO')
      .reduce((s, c) => s + (c.valor ?? 0), 0);
    return totalRecebido - totalPago;
  }, [recebidoMes, pagar]);

  // Investimento em estoque — soma valorCompra × quantidadeAtual
  const estoque = estoqueQ.data ?? [];
  const investimentoEstoque = useMemo(
    () =>
      estoque.reduce(
        (s, e) => s + (e.valorCompra ?? 0) * (e.quantidadeAtual ?? 0),
        0,
      ),
    [estoque],
  );
  const estoqueBaixoCount = useMemo(
    () =>
      estoque.filter(
        (e) => (e.quantidadeAtual ?? 0) <= (e.quantidadeMinima ?? 0),
      ).length,
    [estoque],
  );

  const saldoPendente = useMemo(
    () =>
      receber
        .filter((c) => c.status === 'PENDENTE' || (c.status as string) === 'PARCIAL')
        .reduce((s, c) => s + Math.max(0, (c.valorTotal ?? 0) - (c.valorPago ?? 0)), 0),
    [receber],
  );

  // ============ Fluxo de caixa — últimos 6 meses ============
  const fluxo = useMemo(() => {
    const data: MesFluxo[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const rec = recebidoNoMes(recebidoMes, y, m);
      const desp = pagar
        .filter((c) => c.status === 'PAGO' && isSameMonth(c.dataPagamento, y, m))
        .reduce((s, c) => s + (c.valor ?? 0), 0);
      data.push({
        chave: `${y}-${String(m + 1).padStart(2, '0')}`,
        mes: monthLabels[m],
        receita: rec,
        despesa: desp,
        lucro: rec - desp,
      });
    }
    return data;
  }, [recebidoMes, pagar, now]);

  // ============ Categorias de despesa (mês) ============
  const categorias = useMemo(() => {
    const map = new Map<CategoriaContaPagarEnum, number>();
    pagar
      .filter((c) => isSameMonth(c.dataVencimento, now.getFullYear(), now.getMonth()))
      .forEach((c) => {
        const cur = map.get(c.categoria) ?? 0;
        map.set(c.categoria, cur + (c.valor ?? 0));
      });
    return Array.from(map.entries())
      .map(([cat, valor]) => ({ cat, valor, label: categoriaPagarLabel[cat] }))
      .sort((a, b) => b.valor - a.valor);
  }, [pagar, now]);
  const categoriasTotal = categorias.reduce((s, c) => s + c.valor, 0);

  // ============ Próximos vencimentos (7 dias) ============
  const proximosVencimentos = useMemo(() => {
    type Item = {
      id: string;
      tipo: 'receber' | 'pagar';
      titulo: string;
      contexto: string;
      valor: number;
      dias: number;
      atrasado: boolean;
    };
    const arr: Item[] = [];
    receber.forEach((c) => {
      if (c.status === 'PAGO' || c.status === 'CANCELADO') return;
      const restante = Math.max(0, (c.valorTotal ?? 0) - (c.valorPago ?? 0));
      if (restante <= 0) return;
      const dias = daysUntil(c.dataVencimento);
      if (dias === null || dias > 7) return;
      arr.push({
        id: c.id ?? '',
        tipo: 'receber',
        titulo: formatDescricaoFinanceira(c.descricao, 'Receita'),
        contexto: pacienteMap.get(c.pacienteId) || 'Paciente não identificado',
        valor: restante,
        dias,
        atrasado: dias < 0,
      });
    });
    pagar.forEach((c) => {
      if (c.status === 'PAGO' || c.status === 'CANCELADO') return;
      const dias = daysUntil(c.dataVencimento);
      if (dias === null || dias > 7) return;
      arr.push({
        id: c.id ?? '',
        tipo: 'pagar',
        titulo: formatDescricaoFinanceira(c.descricao, 'Despesa'),
        contexto: c.fornecedor || categoriaPagarLabel[c.categoria],
        valor: c.valor ?? 0,
        dias,
        atrasado: dias < 0,
      });
    });
    return arr.sort((a, b) => a.dias - b.dias).slice(0, 8);
  }, [receber, pagar, pacienteMap]);

  // ============ Filtered lists ============
  const receberFiltradas = useMemo(() => {
    if (receberFilter === 'todos') return receber;
    return receber.filter((c) => (c.status as string) === receberFilter);
  }, [receber, receberFilter]);

  // Selo da NFS-e: a nota de cada conta visível (a ativa ou a mais recente), em lotes de até 200 contas
  const idsVisiveis = useMemo(
    () => receberFiltradas.flatMap((c) => (c.id ? [c.id] : [])).sort(),
    [receberFiltradas],
  );
  const notasDasContasQ = useNotasDasContas(idsVisiveis, podeEmitirNota);
  const notaPorConta = useMemo(() => {
    const m = new Map<string, NotaFiscalDTO>();
    for (const n of notasDasContasQ.data ?? []) m.set(n.contaReceberId, n);
    return m;
  }, [notasDasContasQ.data]);

  const pagarFiltradas = useMemo(() => {
    if (pagarFilter === 'todos') return pagar;
    return pagar.filter((c) => (c.status as string) === pagarFilter);
  }, [pagar, pagarFilter]);

  // ============ Handlers ============
  const handleSubmitReceber = async (c: ContaReceber) => {
    if (receberInitial?.id) {
      await atualizarReceberM.mutateAsync({ id: receberInitial.id, conta: c });
      bokkaToast.success('Receita atualizada.');
    } else {
      await criarReceberM.mutateAsync(c);
      bokkaToast.success('Receita registrada.');
    }
    setReceberFormOpen(false);
    setReceberInitial(null);
  };

  const handleSubmitPagar = async (c: ContaPagar) => {
    if (pagarInitial?.id) {
      await atualizarPagarM.mutateAsync({ id: pagarInitial.id, conta: c });
      bokkaToast.success('Despesa atualizada.');
    } else {
      await criarPagarM.mutateAsync(c);
      bokkaToast.success('Despesa registrada.');
    }
    setPagarFormOpen(false);
    setPagarInitial(null);
  };

  const handlePagamentoReceber = async (corpo: RegistrarRecebimentoRequest) => {
    if (!pagamentoConta?.id) return;
    try {
      await pagarReceberM.mutateAsync({ id: pagamentoConta.id, corpo });
      bokkaToast.success(`Pagamento de ${formatCurrency(corpo.valor)} registrado.`);
      setPagamentoConta(null);
    } catch (err) {
      // Erro de um campo (valor, forma ou data) volta para o modal, que o mostra no próprio campo
      if (err instanceof ApiError && Object.keys(err.fieldErrors()).length > 0) throw err;
      bokkaToast.error(
        err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível registrar o pagamento. Tente novamente.',
      );
    }
  };

  const handleQuitarPagar = async (c: ContaPagar) => {
    if (!c.id) return;
    try {
      await atualizarPagarM.mutateAsync({
        id: c.id,
        conta: {
          ...c,
          status: 'PAGO',
          dataPagamento: hojeIso(),
        },
      });
      bokkaToast.success('Pagamento da despesa registrado.');
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível dar baixa na despesa.',
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmar) return;
    try {
      if (confirmar.tipo === 'receber') {
        await excluirReceberM.mutateAsync(confirmar.id);
        bokkaToast.success('Receita excluída.');
      } else {
        await excluirPagarM.mutateAsync(confirmar.id);
        bokkaToast.success('Despesa excluída.');
      }
      setConfirmar(null);
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError ? err.friendlyMessage() : `Não foi possível excluir a ${confirmar.tipo === 'receber' ? 'receita' : 'despesa'}. Tente novamente.`,
      );
    }
  };

  const loading = receberQ.isLoading || pagarQ.isLoading || semPacienteQ.isLoading;

  return (
    <div className="space-y-4">
      {/* ============ Header ============ */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-bokka-ink tracking-tight">Financeiro</h1>
          <p className="text-sm text-bokka-ink-3 mt-1">
            Controle completo do fluxo de caixa {termo.doTermo}: receitas, despesas e lucratividade.
          </p>
        </div>
        <div className="relative">
          <Button icon={<Plus className="w-4 h-4" />} onClick={() => setNovoOpen((v) => !v)}>
            Novo lançamento
          </Button>
          {novoOpen && (
            <>
              <button
                type="button"
                className="fixed inset-0 z-10"
                onClick={() => setNovoOpen(false)}
                aria-label="Fechar menu"
              />
              {/* Responsivo: o header (h1 + parágrafo dentro de flex flex-wrap) só desquebra por
                  volta de ~720px (medido ao vivo), não em sm (640px) — usar sm deixava um buraco
                  entre 640-720px (ex: iPhone SE landscape, 667px) onde o botão ainda está
                  alinhado à esquerda mas a âncora já tinha virado right-0, cortando o menu de
                  novo. md (768px) dá folga suficiente pra cobrir o ponto real de quebra. */}
              <div className="absolute left-0 md:left-auto md:right-0 top-full mt-2 z-20 w-56 bg-bokka-surface border border-bokka-border rounded-xl shadow-md overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setReceberInitial(null);
                    setReceberFormOpen(true);
                    setNovoOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-bokka-surface-3 transition-colors text-left"
                >
                  <span className="w-9 h-9 rounded-lg bg-bokka-success-soft text-bokka-success-ink flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-bokka-ink">Nova receita</p>
                    <p className="text-[11px] text-bokka-ink-3">Cobrança de paciente</p>
                  </div>
                </button>
                <div className="h-px bg-bokka-border" />
                <button
                  type="button"
                  onClick={() => {
                    setPagarInitial(null);
                    setPagarFormOpen(true);
                    setNovoOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-bokka-surface-3 transition-colors text-left"
                >
                  <span className="w-9 h-9 rounded-lg bg-bokka-danger-soft text-bokka-danger-ink flex items-center justify-center shrink-0">
                    <ArrowDownRight className="w-4 h-4" strokeWidth={2} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-bokka-ink">Nova despesa</p>
                    <p className="text-[11px] text-bokka-ink-3">Conta, aluguel, salário</p>
                  </div>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ============ Caixa Disponível (Hero) ============ */}
      {/* Com o saldo do Asaas: o caixa numa linha e os dois cards na de baixo até xl; de xl em diante, os três lado a lado */}
      <div
        className={cn(
          'grid grid-cols-1 gap-4 tv:gap-6',
          saldoAsaas.mostrar ? 'lg:grid-cols-2 xl:grid-cols-4' : 'lg:grid-cols-3',
        )}
      >
        <CaixaHero value={caixaDisponivel} loading={loading} className="lg:col-span-2" />
        <EstoqueIntegracaoCard
          investimento={investimentoEstoque}
          totalItens={estoque.length}
          baixoCount={estoqueBaixoCount}
          loading={estoqueQ.isLoading}
          foraDoPlano={ehForaDoPlano(estoqueQ.error) ? estoqueQ.error.friendlyMessage() : null}
        />
        {saldoAsaas.mostrar && <SaldoAsaasCard consulta={saldoAsaas.consulta} />}
      </div>

      {/* ============ KPIs ============ */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 tv:gap-6">
        <KpiCard
          label="Receita do mês"
          value={formatCurrency(receitaMes)}
          hint={`${monthLabels[now.getMonth()]}/${now.getFullYear()}`}
          icon={<ArrowUpRight className="w-5 h-5" strokeWidth={1.75} />}
          tone="success"
          loading={loading}
          sensitive
        />
        <KpiCard
          label="Despesas do mês"
          value={formatCurrency(despesaMes)}
          hint={`${monthLabels[now.getMonth()]}/${now.getFullYear()}`}
          icon={<ArrowDownRight className="w-5 h-5" strokeWidth={1.75} />}
          tone="danger"
          loading={loading}
          sensitive
        />
        <LucroCard value={lucroLiquido} loading={loading} />
        <KpiCard
          label="Saldo a receber"
          value={formatCurrency(saldoPendente)}
          hint={saldoPendente > 0 ? 'Cobranças em aberto' : 'Nenhuma pendência'}
          icon={<Wallet className="w-5 h-5" strokeWidth={1.75} />}
          tone="warning"
          loading={loading}
          sensitive
        />
      </div>

      {/* Sem a soma dos excluídos, caixa e receita ficam abaixo do real: avisa em vez de mostrar calado */}
      {semPacienteQ.isError && (
        <NotaRelatorio>
          Não foi possível carregar parte dos recebimentos. Os totais podem estar incompletos.{' '}
          <button type="button" className="font-semibold text-bokka-link" onClick={() => void semPacienteQ.refetch()}>
            Tentar novamente
          </button>
        </NotaRelatorio>
      )}
      {!!semPaciente?.length && <NotaPacientesExcluidos />}

      {/* ============ Fluxo de caixa ============ */}
      <FluxoCaixaCard
        incluiExcluidos={!!semPaciente?.length}
        fluxo={fluxo}
        loading={loading}
        erro={receberQ.isError || pagarQ.isError || semPacienteQ.isError}
        onTentarDeNovo={() => {
          void receberQ.refetch();
          void pagarQ.refetch();
          void semPacienteQ.refetch();
        }}
      />

      {/* ============ Receitas + Despesas ============ */}
      {/* Empilhadas, cada uma na largura toda: lado a lado a tabela não cabia e rolava para o lado */}
      <div className="grid grid-cols-1 gap-4">
        <ReceberPorConvenioCard habilitado />

        {/* Receitas */}
        <Card padded={false}>
          <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-bokka-success-soft text-bokka-success-ink flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
                </span>
                <h2 className="text-base font-semibold text-bokka-ink">Contas a Receber</h2>
              </div>
              <p className="text-xs text-bokka-ink-3 mt-1">
                {receberFiltradas.length} {receberFiltradas.length === 1 ? 'lançamento' : 'lançamentos'}
              </p>
            </div>
            <select
              value={receberFilter}
              onChange={(e) => setReceberFilter(e.target.value as StatusFilter)}
              className="text-sm bg-bokka-surface-2 border border-bokka-field-edge rounded-lg px-3 h-9 text-bokka-ink outline-none focus:border-bokka-primary-ring"
            >
              {statusFilterOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <SkeletonTableRows rows={4} />
          ) : receberFiltradas.length === 0 ? (
            <EmptyState
              compact
              icon={<ArrowUpRight className="w-6 h-6" strokeWidth={1.75} />}
              title="Nenhuma receita"
              description={
                receberFilter === 'todos'
                  ? 'Registre a primeira cobrança de paciente.'
                  : 'Nenhuma conta a receber nesta situação.'
              }
              action={
                receberFilter === 'todos' && (
                  <Button
                    size="sm"
                    icon={<Plus className="w-4 h-4" />}
                    onClick={() => {
                      setReceberInitial(null);
                      setReceberFormOpen(true);
                    }}
                  >
                    Nova receita
                  </Button>
                )
              }
            />
          ) : (
            <>
              {/* Abaixo de xl (1280px): lista de cards; a tabela com todas as ações pede cerca de 900px */}
              <div className="xl:hidden divide-y divide-bokka-border">
                {receberFiltradas.map((c) => {
                  const restante = Math.max(0, (c.valorTotal ?? 0) - (c.valorPago ?? 0));
                  const podeReceber = c.status !== 'PAGO' && c.status !== 'CANCELADO' && restante > 0;
                  const credito = creditoPrevistoDaConta(c.recebimentos);
                  const devolvido = devolvidoDaConta(c.recebimentos);
                  return (
                    <div key={c.id} className="px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-bokka-ink truncate">
                            {formatDescricaoFinanceira(c.descricao)}
                          </p>
                          <p className="text-[11px] text-bokka-ink-3 mt-0.5 truncate">
                            {pacienteMap.get(c.pacienteId) || `Paciente #${c.pacienteId?.slice(-6)}`}
                            {c.convenioId && ` · ${rotuloConvenio(c.convenioId)}`}
                            {' · '}
                            {formatDate(c.dataVencimento)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-semibold text-bokka-ink tabular-nums">{formatCurrency(c.valorTotal)}</p>
                          <FinanceiroStatusBadge status={c.status as StatusFinanceiroEnum} />
                          <SeloNota nota={c.id ? notaPorConta.get(c.id) : undefined} />
                          {credito && <p className="text-[11px] text-bokka-ink-3 mt-1 tabular-nums">{credito}</p>}
                          {devolvido > 0 && (
                            <p className="text-[11px] text-bokka-warning-ink mt-0.5 tabular-nums">{formatCurrency(devolvido)} devolvido</p>
                          )}
                          {(c.valorGlosado ?? 0) > 0 && (
                            <p className="text-[11px] text-bokka-warning-ink mt-0.5 tabular-nums">{formatCurrency(c.valorGlosado)} glosado</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1 mt-2">
                        {podeReceber && (
                          <button
                            type="button"
                            onClick={() => setPagamentoConta(c)}
                            className="px-3 h-9 rounded-md bg-bokka-primary text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-bokka-primary-hover transition-colors"
                            title="Registrar pagamento"
                          >
                            <Wallet className="w-3.5 h-3.5" strokeWidth={2} />
                            Receber
                          </button>
                        )}
                        {podeReceber && podeCobrarAsaas && !c.convenioId && (
                          <button
                            type="button"
                            onClick={() => setCobrancaConta(c)}
                            className="px-3 h-9 rounded-md border border-bokka-border-strong bg-bokka-surface text-bokka-ink text-xs font-semibold inline-flex items-center gap-1 hover:bg-bokka-surface-3 transition-colors"
                            title="Cobrar (Pix, boleto ou cartão)"
                          >
                            <QrCode className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                            Cobrar
                          </button>
                        )}
                        {podeEmitirNota && (contaElegivelNota(c) || (!!c.id && notaPorConta.has(c.id))) && (
                          <button
                            type="button"
                            onClick={() => setNotaConta(c)}
                            className="px-3 h-9 rounded-md border border-bokka-border-strong bg-bokka-surface text-bokka-ink text-xs font-semibold inline-flex items-center gap-1 hover:bg-bokka-surface-3 transition-colors"
                            title="Nota fiscal"
                          >
                            <FileText className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                            NFS-e
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setReceberInitial(c);
                            setReceberFormOpen(true);
                          }}
                          className="w-9 h-9 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-primary-soft hover:text-bokka-primary-text transition-colors"
                          title="Editar"
                          aria-label="Editar conta"
                        >
                          <Pencil className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            c.id &&
                            setConfirmar({ tipo: 'receber', id: c.id, nome: formatDescricaoFinanceira(c.descricao, 'Receita') })
                          }
                          className="w-9 h-9 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink transition-colors"
                          title="Excluir"
                          aria-label="Excluir conta"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden xl:block overflow-x-auto">
              <table className="w-full table-fixed text-sm">
                {/* Descrição fica com o que sobrar; as demais colunas têm largura fixa (já contando o px-4) */}
                <colgroup>
                  <col />
                  <col className="w-[112px]" />
                  <col className="w-[128px]" />
                  {/* Status: 152px para o selo da NFS-e quebrar em no máximo duas linhas */}
                  <col className="w-[152px]" />
                  <col className="w-[288px]" />
                </colgroup>
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-bokka-ink-3 bg-bokka-surface-3">
                    <th className="px-4 py-3 font-semibold">Descrição</th>
                    <th className="px-4 py-3 font-semibold">Vencimento</th>
                    <th className="px-4 py-3 font-semibold text-right">Valor</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bokka-border">
                  {receberFiltradas.map((c) => {
                    const restante = Math.max(0, (c.valorTotal ?? 0) - (c.valorPago ?? 0));
                    const podeReceber = c.status !== 'PAGO' && c.status !== 'CANCELADO' && restante > 0;
                    const credito = creditoPrevistoDaConta(c.recebimentos);
                    const devolvido = devolvidoDaConta(c.recebimentos);
                    const descricao = formatDescricaoFinanceira(c.descricao);
                    const paciente = pacienteMap.get(c.pacienteId) || `Paciente #${c.pacienteId?.slice(-6)}`;
                    return (
                      <tr key={c.id} className="hover:bg-bokka-surface-3/60">
                        <td className="px-4 py-3" title={`${descricao} · ${paciente}`}>
                          <div className="font-semibold text-bokka-ink truncate">{descricao}</div>
                          <div className="text-[11px] text-bokka-ink-3 mt-0.5 truncate">
                            {paciente}
                            {c.convenioId && ` · ${rotuloConvenio(c.convenioId)}`}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-bokka-ink-2 tabular-nums whitespace-nowrap">
                          {formatDate(c.dataVencimento)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          <div className="font-semibold text-bokka-ink whitespace-nowrap">{formatCurrency(c.valorTotal)}</div>
                          {(c.valorPago ?? 0) > 0 && (c.valorPago ?? 0) < (c.valorTotal ?? 0) && (
                            <div className="text-[11px] text-bokka-success-ink mt-0.5">
                              +{formatCurrency(c.valorPago)} recebido
                            </div>
                          )}
                          {devolvido > 0 && (
                            <div className="text-[11px] text-bokka-warning-ink mt-0.5">{formatCurrency(devolvido)} devolvido</div>
                          )}
                          {(c.valorGlosado ?? 0) > 0 && (
                            <div className="text-[11px] text-bokka-warning-ink mt-0.5">{formatCurrency(c.valorGlosado)} glosado</div>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <FinanceiroStatusBadge status={c.status as StatusFinanceiroEnum} />
                          <SeloNota nota={c.id ? notaPorConta.get(c.id) : undefined} />
                          {credito && (
                            <div className="text-[11px] text-bokka-ink-3 mt-1 leading-tight whitespace-normal tabular-nums">{credito}</div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                            {podeReceber && (
                              <button
                                type="button"
                                onClick={() => setPagamentoConta(c)}
                                className="px-2.5 h-8 rounded-md bg-bokka-primary text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-bokka-primary-hover transition-colors"
                                title="Registrar pagamento"
                              >
                                <Wallet className="w-3.5 h-3.5" strokeWidth={2} />
                                Receber
                              </button>
                            )}
                            {podeReceber && podeCobrarAsaas && !c.convenioId && (
                              <button
                                type="button"
                                onClick={() => setCobrancaConta(c)}
                                className="px-2.5 h-8 rounded-md border border-bokka-border-strong bg-bokka-surface text-bokka-ink text-xs font-semibold inline-flex items-center gap-1 hover:bg-bokka-surface-3 transition-colors"
                                title="Cobrar (Pix, boleto ou cartão)"
                              >
                                <QrCode className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                                Cobrar
                              </button>
                            )}
                            {podeEmitirNota && (contaElegivelNota(c) || (!!c.id && notaPorConta.has(c.id))) && (
                              <button
                                type="button"
                                onClick={() => setNotaConta(c)}
                                className={
                                  podeReceber
                                    ? 'w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-primary-soft hover:text-bokka-primary-text transition-colors'
                                    : 'px-2.5 h-8 rounded-md border border-bokka-border-strong bg-bokka-surface text-bokka-ink text-xs font-semibold inline-flex items-center gap-1 hover:bg-bokka-surface-3 transition-colors'
                                }
                                title="Nota fiscal"
                                aria-label="Nota fiscal"
                              >
                                <FileText className="w-3.5 h-3.5" strokeWidth={podeReceber ? 1.75 : 2} aria-hidden="true" />
                                {!podeReceber && 'NFS-e'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setReceberInitial(c);
                                setReceberFormOpen(true);
                              }}
                              className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-primary-soft hover:text-bokka-primary-text transition-colors"
                              title="Editar"
                              aria-label="Editar conta"
                            >
                              <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                c.id &&
                                setConfirmar({ tipo: 'receber', id: c.id, nome: formatDescricaoFinanceira(c.descricao, 'Receita') })
                              }
                              className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink transition-colors"
                              title="Excluir"
                              aria-label="Excluir conta"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </>
          )}
        </Card>

        {/* Despesas */}
        <Card padded={false}>
          <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-bokka-danger-soft text-bokka-danger-ink flex items-center justify-center">
                  <ArrowDownRight className="w-4 h-4" strokeWidth={2} />
                </span>
                <h2 className="text-base font-semibold text-bokka-ink">Contas a Pagar</h2>
              </div>
              <p className="text-xs text-bokka-ink-3 mt-1">
                {pagarFiltradas.length} {pagarFiltradas.length === 1 ? 'lançamento' : 'lançamentos'}
              </p>
            </div>
            <select
              value={pagarFilter}
              onChange={(e) => setPagarFilter(e.target.value as StatusFilter)}
              className="text-sm bg-bokka-surface-2 border border-bokka-field-edge rounded-lg px-3 h-9 text-bokka-ink outline-none focus:border-bokka-primary-ring"
            >
              {statusFilterOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <SkeletonTableRows rows={4} />
          ) : pagarFiltradas.length === 0 ? (
            <EmptyState
              compact
              icon={<ArrowDownRight className="w-6 h-6" strokeWidth={1.75} />}
              title="Nenhuma despesa"
              description={
                pagarFilter === 'todos'
                  ? 'Registre despesas como aluguel, energia, materiais ou fornecedores.'
                  : 'Nenhuma conta a pagar nesta situação.'
              }
              action={
                pagarFilter === 'todos' && (
                  <Button
                    size="sm"
                    icon={<Plus className="w-4 h-4" />}
                    onClick={() => {
                      setPagarInitial(null);
                      setPagarFormOpen(true);
                    }}
                  >
                    Nova despesa
                  </Button>
                )
              }
            />
          ) : (
            <>
              {/* Abaixo de xl (1280px): lista de cards; a tabela com todas as ações pede cerca de 900px */}
              <div className="xl:hidden divide-y divide-bokka-border">
                {pagarFiltradas.map((c) => {
                  const podeQuitar = c.status !== 'PAGO' && c.status !== 'CANCELADO';
                  return (
                    <div key={c.id} className="px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-bokka-ink truncate">
                            {formatDescricaoFinanceira(c.descricao)}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ background: categoriaColors[c.categoria] }}
                            />
                            <span className="text-[11px] text-bokka-ink-3 truncate">
                              {categoriaPagarLabel[c.categoria]}
                              {c.fornecedor && ` · ${c.fornecedor}`}
                              {' · '}
                              {formatDate(c.dataVencimento)}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-semibold text-bokka-ink tabular-nums">{formatCurrency(c.valor)}</p>
                          <FinanceiroStatusBadge status={c.status as StatusFinanceiroEnum} />
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1 mt-2">
                        {podeQuitar && (
                          <button
                            type="button"
                            onClick={() => handleQuitarPagar(c)}
                            className="px-3 h-9 rounded-md bg-bokka-primary text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-bokka-primary-hover transition-colors"
                            title="Marcar como paga"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={2} />
                            Quitar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setPagarInitial(c);
                            setPagarFormOpen(true);
                          }}
                          className="w-9 h-9 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-primary-soft hover:text-bokka-primary-text transition-colors"
                          title="Editar"
                          aria-label="Editar conta"
                        >
                          <Pencil className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            c.id &&
                            setConfirmar({ tipo: 'pagar', id: c.id, nome: formatDescricaoFinanceira(c.descricao, 'Despesa') })
                          }
                          className="w-9 h-9 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink transition-colors"
                          title="Excluir"
                          aria-label="Excluir conta"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden xl:block overflow-x-auto">
              <table className="w-full table-fixed text-sm">
                {/* Mesmas colunas de Contas a Receber; Ações menor (Quitar, Editar e Excluir) */}
                <colgroup>
                  <col />
                  <col className="w-[112px]" />
                  <col className="w-[128px]" />
                  <col className="w-[120px]" />
                  <col className="w-[192px]" />
                </colgroup>
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-bokka-ink-3 bg-bokka-surface-3">
                    <th className="px-4 py-3 font-semibold">Descrição</th>
                    <th className="px-4 py-3 font-semibold">Vencimento</th>
                    <th className="px-4 py-3 font-semibold text-right">Valor</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bokka-border">
                  {pagarFiltradas.map((c) => {
                    const podeQuitar = c.status !== 'PAGO' && c.status !== 'CANCELADO';
                    const descricao = formatDescricaoFinanceira(c.descricao);
                    const detalhe = `${categoriaPagarLabel[c.categoria]}${c.fornecedor ? ` · ${c.fornecedor}` : ''}`;
                    return (
                      <tr key={c.id} className="hover:bg-bokka-surface-3/60">
                        <td className="px-4 py-3" title={`${descricao} · ${detalhe}`}>
                          <div className="font-semibold text-bokka-ink truncate">{descricao}</div>
                          <div className="flex items-center gap-1.5 mt-1 min-w-0">
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ background: categoriaColors[c.categoria] }}
                            />
                            <span className="text-[11px] text-bokka-ink-3 truncate">{detalhe}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-bokka-ink-2 tabular-nums whitespace-nowrap">
                          {formatDate(c.dataVencimento)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-semibold text-bokka-ink whitespace-nowrap">
                          {formatCurrency(c.valor)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <FinanceiroStatusBadge status={c.status as StatusFinanceiroEnum} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                            {podeQuitar && (
                              <button
                                type="button"
                                onClick={() => handleQuitarPagar(c)}
                                className="px-2.5 h-8 rounded-md bg-bokka-primary text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-bokka-primary-hover transition-colors"
                                title="Marcar como paga"
                              >
                                <Check className="w-3.5 h-3.5" strokeWidth={2} />
                                Quitar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setPagarInitial(c);
                                setPagarFormOpen(true);
                              }}
                              className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-primary-soft hover:text-bokka-primary-text transition-colors"
                              title="Editar"
                              aria-label="Editar conta"
                            >
                              <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                c.id &&
                                setConfirmar({ tipo: 'pagar', id: c.id, nome: formatDescricaoFinanceira(c.descricao, 'Despesa') })
                              }
                              className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink transition-colors"
                              title="Excluir"
                              aria-label="Excluir conta"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* ============ Distribuição + Vencimentos ============ */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Distribuição */}
        <Card padded={false} className="xl:col-span-1">
          <div className="px-5 pt-5 pb-3">
            <div className="flex items-center gap-2">
              <Scale className="w-4.5 h-4.5 text-bokka-ink-3" strokeWidth={1.75} />
              <h2 className="text-base font-semibold text-bokka-ink">Distribuição de despesas</h2>
            </div>
            <p className="text-xs text-bokka-ink-3 mt-1">
              {monthLabels[now.getMonth()]}/{now.getFullYear()} · {formatCurrency(categoriasTotal)} previsto
            </p>
          </div>
          {categorias.length === 0 ? (
            <EmptyState
              compact
              icon={<Scale className="w-6 h-6" strokeWidth={1.75} />}
              title="Sem despesas no mês"
              description="Cadastre despesas para ver a distribuição por categoria."
            />
          ) : (
            <div className="px-5 pb-5 flex flex-col sm:flex-row xl:flex-col items-center gap-5">
              <div className="w-40 h-40 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categorias}
                      dataKey="valor"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={72}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categorias.map((c) => (
                        <Cell key={c.cat} fill={categoriaColors[c.cat]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v) => [formatCurrency(v as number), 'Valor']}
                      contentStyle={{
                        background: 'var(--tip-bg)',
                        border: '1px solid var(--tip-border)',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="flex-1 w-full space-y-2 max-h-52 overflow-y-auto">
                {categorias.map((c) => {
                  const pct = categoriasTotal > 0 ? Math.round((c.valor / categoriasTotal) * 100) : 0;
                  return (
                    <li key={c.cat} className="flex items-center gap-3">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ background: categoriaColors[c.cat] }}
                      />
                      <span className="text-xs font-medium text-bokka-ink-2 truncate flex-1">
                        {c.label}
                      </span>
                      <span className="text-xs font-semibold text-bokka-ink tabular-nums">
                        {formatCurrency(c.valor)}
                      </span>
                      <span className="text-[11px] text-bokka-ink-3 tabular-nums w-8 text-right">
                        {pct}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Card>

        {/* Próximos vencimentos */}
        <Card padded={false} className="xl:col-span-2">
          <div className="px-5 pt-5 pb-3 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Clock className="w-4.5 h-4.5 text-bokka-ink-3" strokeWidth={1.75} />
                <h2 className="text-base font-semibold text-bokka-ink">Próximos 7 dias</h2>
              </div>
              <p className="text-xs text-bokka-ink-3 mt-1">
                Vencimentos e cobranças a vigiar
              </p>
            </div>
            <span className="text-xs text-bokka-ink-3 tabular-nums">
              {proximosVencimentos.length} {proximosVencimentos.length === 1 ? 'alerta' : 'alertas'}
            </span>
          </div>
          {proximosVencimentos.length === 0 ? (
            <EmptyState
              compact
              icon={<TrendingUp className="w-6 h-6" strokeWidth={1.75} />}
              title="Nada urgente"
              description="Nenhuma conta com vencimento nos próximos 7 dias."
            />
          ) : (
            <ul className="divide-y divide-bokka-border">
              {proximosVencimentos.map((v) => (
                <li
                  key={`${v.tipo}-${v.id}`}
                  className="px-5 py-3 flex items-center gap-3 hover:bg-bokka-surface-3/60 transition-colors"
                >
                  <span
                    className={cn(
                      'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                      v.tipo === 'receber'
                        ? 'bg-bokka-success-soft text-bokka-success-ink'
                        : 'bg-bokka-danger-soft text-bokka-danger-ink',
                    )}
                  >
                    {v.tipo === 'receber' ? (
                      <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
                    ) : (
                      <ArrowDownRight className="w-4 h-4" strokeWidth={2} />
                    )}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-bokka-ink truncate">{v.titulo}</p>
                    <p className="text-[11px] text-bokka-ink-3 truncate">{v.contexto}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={cn(
                        'text-sm font-bold tabular-nums',
                        v.tipo === 'receber' ? 'text-bokka-success-ink' : 'text-bokka-danger-ink',
                      )}
                    >
                      {v.tipo === 'receber' ? '+' : '−'}
                      {formatCurrency(v.valor)}
                    </p>
                    <p
                      className={cn(
                        'text-[11px] mt-0.5',
                        v.atrasado
                          ? 'text-bokka-danger-ink font-semibold'
                          : v.dias <= 2
                            ? 'text-bokka-warning-ink font-semibold'
                            : 'text-bokka-ink-3',
                      )}
                    >
                      {v.atrasado
                        ? `${Math.abs(v.dias)} ${Math.abs(v.dias) === 1 ? 'dia atrasado' : 'dias atrasados'}`
                        : v.dias === 0
                          ? 'Vence hoje'
                          : v.dias === 1
                            ? 'Vence amanhã'
                            : `Em ${v.dias} dias`}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* ============ Modals ============ */}
      <Modal
        open={receberFormOpen}
        onClose={() => {
          setReceberFormOpen(false);
          setReceberInitial(null);
        }}
        title={receberInitial?.id ? 'Editar receita' : 'Nova receita'}
        subtitle={
          receberInitial?.id
            ? 'Atualize os dados da cobrança.'
            : 'Registre uma nova cobrança de paciente.'
        }
        size="lg"
      >
        <ContaReceberForm
          initial={receberInitial}
          onCancel={() => {
            setReceberFormOpen(false);
            setReceberInitial(null);
          }}
          onSubmit={handleSubmitReceber}
        />
      </Modal>

      <Modal
        open={pagarFormOpen}
        onClose={() => {
          setPagarFormOpen(false);
          setPagarInitial(null);
        }}
        title={pagarInitial?.id ? 'Editar despesa' : 'Nova despesa'}
        subtitle={
          pagarInitial?.id
            ? 'Atualize os dados da despesa.'
            : 'Registre aluguel, salário, fornecedor ou outra saída.'
        }
        size="lg"
      >
        <ContaPagarForm
          initial={pagarInitial}
          onCancel={() => {
            setPagarFormOpen(false);
            setPagarInitial(null);
          }}
          onSubmit={handleSubmitPagar}
        />
      </Modal>

      <PagamentoModal
        conta={pagamentoConta}
        onClose={() => setPagamentoConta(null)}
        onSubmit={handlePagamentoReceber}
      />

      <CobrancaAsaasModal
        // A versão atual da lista: um pagamento ou estorno com a janela aberta muda o saldo a cobrar
        conta={cobrancaConta && (receber.find((c) => c.id === cobrancaConta.id) ?? cobrancaConta)}
        nomePaciente={
          (cobrancaConta && pacienteMap.get(cobrancaConta.pacienteId)) || `Paciente #${cobrancaConta?.pacienteId?.slice(-6) ?? ''}`
        }
        onClose={() => setCobrancaConta(null)}
      />

      <NotaFiscalModal
        conta={notaConta}
        nomePaciente={
          (notaConta && pacienteMap.get(notaConta.pacienteId)) || `Paciente #${notaConta?.pacienteId?.slice(-6) ?? ''}`
        }
        onClose={() => setNotaConta(null)}
      />

      <ConfirmModal
        open={!!confirmar}
        onClose={() => setConfirmar(null)}
        onConfirm={handleConfirmDelete}
        title={confirmar?.tipo === 'receber' ? 'Excluir receita?' : 'Excluir despesa?'}
        message={`Esta ação não pode ser desfeita. "${confirmar?.nome}" será removido do sistema.`}
        confirmLabel="Excluir"
        danger
      />
    </div>
  );
};

// ============ Sub-components ============

const LucroCard = ({ value, loading }: { value: number; loading: boolean }) => {
  const positive = value >= 0;
  const { visible } = useFinancialVisibility();
  const masked = !visible;
  return (
    <div
      className={cn(
        '@container rounded-2xl p-5 tv:p-7 shadow-sm flex flex-col gap-4 tv:gap-5 border transition-colors min-w-0',
        'bg-bokka-surface text-bokka-ink',
        positive ? 'border-bokka-border' : 'border-bokka-danger/30',
      )}
    >
      <div className="flex items-start justify-between gap-2 min-h-9 @max-[9rem]:gap-1">
        <span className="flex items-start gap-1 min-w-0">
          <span
            className={cn(
              'text-sm tv:text-base leading-tight line-clamp-2',
              positive ? 'font-medium text-bokka-ink-3' : 'font-semibold text-bokka-danger-ink',
            )}
          >
            Lucro líquido
          </span>
          <VisibilityToggle />
        </span>
        <span
          className={cn(
            'w-9 h-9 tv:w-11 tv:h-11 @max-[9rem]:w-7 @max-[9rem]:h-7 rounded-lg flex items-center justify-center shrink-0',
            positive ? 'bg-bokka-primary-soft text-bokka-primary-text' : 'bg-bokka-danger-soft text-bokka-danger-ink',
          )}
        >
          <TrendingUp className="w-5 h-5" strokeWidth={2} />
        </span>
      </div>
      <div className="min-w-0">
        {loading ? (
          <span className="inline-block w-24 h-9 rounded-md animate-pulse bg-bokka-surface-3" />
        ) : (
          <span
            key={masked ? 'masked' : 'visible'}
            className={cn(
              'block text-[clamp(1.125rem,9cqw,1.875rem)] tv:text-[clamp(1.75rem,4.5cqw,3rem)] font-bold tabular-nums leading-tight tracking-tight break-words animate-[bokka-eye-pop_200ms_ease-out]',
              !positive && 'text-bokka-danger-ink',
            )}
          >
            {masked ? MASKED_CURRENCY : formatCurrency(value)}
          </span>
        )}
        <p className="text-xs tv:text-sm mt-2 text-bokka-ink-3">
          {positive ? 'Receita − despesa do mês' : 'Despesas superaram receita'}
        </p>
      </div>
    </div>
  );
};

const CaixaHero = ({
  value,
  loading,
  className,
}: {
  value: number;
  loading: boolean;
  className?: string;
}) => {
  const positive = value >= 0;
  const { visible } = useFinancialVisibility();
  const masked = !visible;
  return (
    <div
      className={cn(
        '@container relative rounded-2xl overflow-hidden p-6 lg:p-7 tv:p-9 flex flex-col justify-between min-h-[180px] tv:min-h-[220px] shadow-sm min-w-0',
        'bg-bokka-strong text-white',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -right-8 w-56 h-56 rounded-full bg-white/[0.03] pointer-events-none"
      />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-white/70 text-xs font-semibold uppercase tracking-wider">
            <Vault className="w-4 h-4" strokeWidth={2} />
            Saldo em caixa
            <VisibilityToggle className="text-white/70 hover:text-white hover:bg-white/15 normal-case tracking-normal" />
          </div>
          <p className="text-white/70 text-sm mt-2 max-w-md">
            Tudo o que já foi recebido menos tudo o que já foi pago.
          </p>
        </div>
        {/* Com os valores ocultos a pílula também some: ela revelaria o sinal do saldo que o número mascarado esconde. */}
        {!masked && (
          <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-white/10 text-white/80 text-[11px] font-semibold uppercase tracking-wider">
            {positive ? 'Positivo' : 'Negativo'}
          </span>
        )}
      </div>
      <div className="relative mt-4 min-w-0">
        {loading ? (
          <span className="inline-block w-56 h-12 rounded-md bg-white/10 animate-pulse" />
        ) : (
          <span
            key={masked ? 'masked' : 'visible'}
            className="block text-[clamp(1.5rem,7cqw,3.25rem)] tv:text-[clamp(2.5rem,5cqw,4.5rem)] font-bold leading-tight tracking-tight tabular-nums break-words animate-[bokka-eye-pop_200ms_ease-out]"
          >
            {masked ? MASKED_CURRENCY : formatCurrency(value)}
          </span>
        )}
      </div>
    </div>
  );
};

const EstoqueIntegracaoCard = ({
  investimento,
  totalItens,
  baixoCount,
  loading,
  foraDoPlano,
}: {
  investimento: number;
  totalItens: number;
  baixoCount: number;
  loading: boolean;
  /** Mensagem do backend quando o plano não inclui estoque: o aviso de upgrade entra no lugar do valor. */
  foraDoPlano: string | null;
}) => {
  const { visible } = useFinancialVisibility();
  const masked = !visible;
  return (
  <div className="@container bg-bokka-surface border border-bokka-border rounded-2xl p-5 lg:p-6 tv:p-9 flex flex-col justify-between min-h-[180px] tv:min-h-[220px] shadow-sm min-w-0">
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="inline-flex items-center gap-2 text-bokka-ink-3 text-xs tv:text-sm font-semibold uppercase tracking-wider">
          <Package className="w-4 h-4" strokeWidth={2} />
          Investimento em estoque
          <VisibilityToggle className="normal-case tracking-normal" />
        </div>
        <p className="text-bokka-ink-3 text-xs tv:text-sm mt-2">
          Valor total imobilizado em materiais no depósito.
        </p>
      </div>
      <span className="w-10 h-10 tv:w-12 tv:h-12 rounded-xl bg-bokka-primary-soft text-bokka-primary-text flex items-center justify-center shrink-0">
        <Package className="w-5 h-5" strokeWidth={1.75} />
      </span>
    </div>
    {foraDoPlano ? (
      <AvisoForaDoPlano compacto mensagem={foraDoPlano} className="mt-4" />
    ) : (
    <div className="min-w-0">
      {loading ? (
        <span className="inline-block w-40 h-9 rounded-md bg-bokka-surface-3 animate-pulse" />
      ) : (
        <span
          key={masked ? 'masked' : 'visible'}
          className="block text-[clamp(1.375rem,8cqw,1.875rem)] tv:text-[clamp(1.75rem,4.5cqw,3rem)] font-bold text-bokka-ink tabular-nums leading-tight tracking-tight break-words animate-[bokka-eye-pop_200ms_ease-out]"
        >
          {masked ? MASKED_CURRENCY : formatCurrency(investimento)}
        </span>
      )}
      <div className="flex items-center gap-3 mt-3 text-xs tv:text-sm text-bokka-ink-3">
        <span className="tabular-nums font-semibold text-bokka-ink-2">
          {totalItens} {totalItens === 1 ? 'item' : 'itens'}
        </span>
        {baixoCount > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-bokka-danger-soft text-bokka-danger-ink font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-bokka-danger" />
            {baixoCount} com estoque baixo
          </span>
        )}
      </div>
    </div>
    )}
  </div>
  );
};

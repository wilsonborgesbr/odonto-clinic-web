import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Syringe,
  Link2,
  ExternalLink,
  Grid3X3,
  QrCode,
  ReceiptText,
  FileText,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import type { BadgeTone } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { CurrencyInput, Input, Select, Textarea } from '../../components/ui/Field';
import { bokkaToast } from '../../components/ui/Toast';
import {
  useProcedimentosPorPaciente,
  useCriarProcedimento,
  useAtualizarProcedimento,
  useExcluirProcedimento,
} from '../../services/procedimentoService';
import { useAuth } from '../../context/AuthContext';
import { usePaciente } from '../../services/pacienteService';
import { useOdontogramaRecente, useOdontogramasPorPaciente } from '../../services/odontogramaService';
import { SeletorDenteFace } from '../../components/odontograma/SeletorDenteFace';
import type { SelecaoDentes } from '../../components/odontograma/SeletorDenteFace';
import { MarcarNoOdontogramaConteudo } from '../../components/odontograma/MarcarNoOdontogramaModal';
import { denteValido, dentesDoTexto, mapaDentes, separarDentes } from '../../lib/dentes';
import { useMarcarDenteAposSalvar } from '../../hooks/useMarcarDenteAposSalvar';
import { useOpcoesDentista } from '../../hooks/useOpcoesDentista';
import { CampoDentista } from '../../components/CampoDentista';
import { CampoComissaoProcedimento } from '../../components/comissoes/CampoComissaoProcedimento';
import { GrupoOpcoes } from '../../components/relatorios/FiltrosRelatorio';
import { useValorConvenio, type FormaCobranca } from '../../hooks/useValorConvenio';
import { ajusteManual, lerAjusteDigitado, mesmaComissao, textoDoErro, type AjusteDigitado } from '../../lib/relatorioComissoes';
import { usePlanoRelatorios } from '../../services/assinaturaService';
import { useComissaoProcedimento, useSalvarAjusteProcedimento } from '../../services/comissaoService';
import { usePodeCobrarAsaas } from '../../hooks/usePodeCobrarAsaas';
import { usePodeEmitirNotaFiscal } from '../../hooks/usePodeEmitirNotaFiscal';
import { contaElegivelNota } from '../../lib/notaFiscalAsaas';
import { useContasReceberPorPaciente } from '../../services/financeiroService';
import { numeroOrcamento } from './orcamentos/comum';
import { CobrancaProcedimentoModal } from './CobrancaProcedimentoModal';
import type { AlvoCobrancaProcedimento, EtapaCobrancaProcedimento } from './CobrancaProcedimentoModal';
import type { MarcaNoSeletor } from '../../hooks/useMarcarDenteAposSalvar';
import { ApiError } from '../../lib/api';
import { formatDate, formatCurrency, cn } from '../../lib/utils';
import { resumoParcelas } from '../../lib/parcelamento';
import { nomeProcLabel, statusLabel, nomeProcOptions,
  regiaoLabel,
} from '../../lib/procedimentoLabels';
import type {
  Procedimento,
  NomeProcedimentoEnum,
  StatusProcedimentoEnum,
  RegiaoEnum,
  TipoPagamentoProcedimentoEnum,
  FaceDenteEnum,
  CondicaoDenteEnum,
} from '../../types';

const parcelaOptions = Array.from({ length: 23 }, (_, i) => ({
  value: String(i + 2),
  label: `${i + 2}x`,
}));

const tipoPagamentoOptions: { value: TipoPagamentoProcedimentoEnum; label: string }[] = [
  { value: 'A_VISTA', label: 'À vista' },
  { value: 'PARCELADO', label: 'Parcelado' },
];

const statusTone: Record<StatusProcedimentoEnum, BadgeTone> = {
  ORCADO: 'neutral',
  AGENDADO: 'info',
  EM_ANDAMENTO: 'warning',
  CONCLUIDO: 'success',
  CANCELADO: 'danger',
};


const allRegioes: RegiaoEnum[] = ['SUPERIOR', 'INFERIOR', 'ANTERIOR', 'POSTERIOR'];
const allStatus: StatusProcedimentoEnum[] = ['ORCADO', 'AGENDADO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO'];

const regiaoOptions = [
  { value: '', label: 'Todas' },
  ...allRegioes.map((r) => ({ value: r, label: regiaoLabel[r] })),
];

const statusOptions = allStatus.map((s) => ({ value: s, label: statusLabel[s] }));

const emptyProcedimento: Procedimento = {
  pacienteId: '',
  nomeProcedimento: 'PROFILAXIA',
  descricao: '',
  dente: '',
  regiao: undefined,
  status: 'ORCADO',
  dataRealizacao: '',
  valor: 0,
  numeroDeSessoes: 1,
  sessaoAtual: 1,
  observacoesTecnicas: '',
};

interface PacienteProcedimentosProps {
  pacienteId: string;
  /**
   * Só na página da ficha: "Lançar no Financeiro" e "Cobrar" em cada procedimento (com AUDITORIA_FINANCEIRA).
   * `onEditarPaciente` abre a edição do cadastro, para corrigir o CPF que o Asaas recusou.
   */
  financeiro?: { onEditarPaciente: () => void };
}

export const PacienteProcedimentos = ({ pacienteId, financeiro }: PacienteProcedimentosProps) => {
  const { hasPermissao } = useAuth();
  const canOdontograma = hasPermissao('ODONTOGRAMA');
  const comFinanceiro = !!financeiro && hasPermissao('AUDITORIA_FINANCEIRA');
  const pacienteQ = usePaciente(comFinanceiro ? pacienteId : undefined);
  // Consulta de apoio: se falhar, a ficha continua, só sem as ações do financeiro
  const contasQ = useContasReceberPorPaciente(comFinanceiro ? pacienteId : undefined, { auxiliar: true });
  const podeCobrar = usePodeCobrarAsaas(comFinanceiro);
  const podeEmitirNota = usePodeEmitirNotaFiscal(comFinanceiro);
  const [cobranca, setCobranca] = useState<AlvoCobrancaProcedimento | null>(null);
  // "Corrigir o cadastro": a edição do paciente só abre quando a cobrança termina de sair, sem dois Dialogs juntos
  const editarAoFechar = useRef(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<Procedimento | null>(null);
  // Um Dialog só, que troca de conteúdo: empilhar dois Dialogs do Headless UI na mesma leva de estado
  // deixa o primeiro sem desmontar (mesmo cuidado da OdontogramaPacientePage).
  const [modo, setModo] = useState<'form' | 'marcar'>('form');
  const [confirmar, setConfirmar] = useState<{ id: string; nome: string } | null>(null);

  const procedimentosQ = useProcedimentosPorPaciente(pacienteId);
  const criarM = useCriarProcedimento();
  const atualizarM = useAtualizarProcedimento();
  const excluirM = useExcluirProcedimento();
  const marcarDente = useMarcarDenteAposSalvar();

  const procedimentos = useMemo(() => {
    const list = procedimentosQ.data ?? [];
    return [...list].sort((a, b) => {
      const da = a.dataRealizacao ?? '';
      const db = b.dataRealizacao ?? '';
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      return db.localeCompare(da);
    });
  }, [procedimentosQ.data]);

  // Gerar: o procedimento ainda não tem conta a receber (vale em qualquer plano, é o fluxo manual). Cobrar: tem conta
  // em aberto e a clínica cobra pelo Asaas. Paciente de convênio, cancelado, sem valor ou tudo pago: nenhuma das duas.
  const acaoFinanceira = (item: Procedimento): EtapaCobrancaProcedimento | null => {
    const paciente = pacienteQ.data;
    const contas = contasQ.data;
    if (!comFinanceiro || !item.id || !paciente || !contas) return null;
    if (paciente.tipoPaciente === 'CONVENIO' || item.convenioId || item.status === 'CANCELADO' || !(item.valor && item.valor > 0)) return null;
    const doProcedimento = contas.filter((c) => c.procedimentoId === item.id);
    // Aprovado por orçamento: as contas vêm da aprovação, nunca do lançamento avulso
    if (doProcedimento.length === 0) return item.aprovadoEm ? null : 'gerar';
    const temAberta = doProcedimento.some(
      (c) => c.status !== 'PAGO' && c.status !== 'CANCELADO' && c.valorTotal - (c.valorPago ?? 0) > 0.004,
    );
    return podeCobrar && temAberta ? 'cobrar' : null;
  };

  // Nota fiscal: alguma conta do procedimento recebeu valor (paga pelo Asaas ou registrada à mão)
  const temNotaPossivel = (item: Procedimento): boolean =>
    podeEmitirNota && !!item.id && (contasQ.data ?? []).some((c) => c.procedimentoId === item.id && contaElegivelNota(c));

  const fecharModal = () => {
    setFormOpen(false);
    setFormInitial(null);
    setModo('form');
  };

  const abrirMarcar = (item: Procedimento) => {
    setFormInitial(item);
    setModo('marcar');
    setFormOpen(true);
  };

  const handleSubmit = async (values: Procedimento, marca?: MarcaNoSeletor) => {
    let salvo: Procedimento;
    if (formInitial?.id) {
      salvo = await atualizarM.mutateAsync({ id: formInitial.id, procedimento: values });
      bokkaToast.success('Procedimento atualizado.');
    } else {
      salvo = await criarM.mutateAsync(values);
      bokkaToast.success('Procedimento lançado.');
    }
    await marcarDente(salvo.id, marca);
    fecharModal();
  };

  const handleExcluir = async () => {
    if (!confirmar) return;
    try {
      await excluirM.mutateAsync(confirmar.id);
      bokkaToast.success('Procedimento excluído.');
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível excluir o procedimento. Tente novamente.',
      );
    } finally {
      setConfirmar(null);
    }
  };

  return (
    <>
      <div className="bg-bokka-surface-2 border border-bokka-border rounded-2xl overflow-hidden">
        <div className="p-5 pb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-bokka-ink">Procedimentos</h3>
            <p className="text-xs text-bokka-ink-3 mt-0.5">
              {procedimentos.length} procedimento{procedimentos.length !== 1 ? 's' : ''}
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              setFormInitial(null);
              setModo('form');
              setFormOpen(true);
            }}
          >
            Lançar procedimento
          </Button>
        </div>

        {procedimentosQ.isLoading ? (
          <div className="px-5 pb-5 space-y-2">
            <Skeleton className="h-12 w-full" rounded="lg" />
            <Skeleton className="h-12 w-full" rounded="lg" />
          </div>
        ) : procedimentos.length === 0 ? (
          <div className="px-5 pb-5">
            <EmptyState
              compact
              icon={<Syringe className="w-6 h-6" strokeWidth={1.75} />}
              title="Nenhum procedimento"
              description="Lance os procedimentos planejados ou realizados."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-bokka-ink-3 bg-bokka-surface-3">
                  <th className="px-5 py-2.5 font-semibold">Procedimento</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Valor</th>
                  <th className="px-3 py-2.5 font-semibold text-center">Sessão</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bokka-border">
                {procedimentos.map((item) => (
                  <tr key={item.id} className="hover:bg-bokka-surface-3/50 transition-colors">
                    <td className="px-5 py-2.5">
                      <span className="font-semibold text-bokka-ink text-sm">
                        {item.nomeProcedimento ? nomeProcLabel[item.nomeProcedimento] : 'Procedimento não informado'}
                      </span>
                      {(item.regiao || item.dente) && (
                        <p className="text-[11px] text-bokka-ink-3 mt-0.5">
                          {item.regiao ? regiaoLabel[item.regiao] : ''}
                          {item.regiao && item.dente ? ' · ' : ''}
                          {item.dente ? `Dente ${item.dente}` : ''}
                        </p>
                      )}
                      {item.aprovadoEm && item.orcamentoId && (
                        <Link
                          to={`/pacientes/${pacienteId}/orcamentos/${item.orcamentoId}`}
                          className="mt-0.5 block w-fit text-[11px] font-semibold text-bokka-primary-text hover:underline"
                        >
                          Orçamento nº {numeroOrcamento(item.orcamentoNumero ?? 0)} aprovado
                        </Link>
                      )}
                      <div className="mt-1 flex items-center gap-2 flex-wrap">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
                            item.odontogramaId
                              ? 'border-bokka-primary text-bokka-ink bg-bokka-surface'
                              : 'border-bokka-field-edge text-bokka-ink-2 bg-bokka-surface',
                          )}
                        >
                          <Link2 className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                          {item.odontogramaId ? 'No odontograma' : 'Fora do odontograma'}
                        </span>
                        {canOdontograma && item.id && (
                          <button
                            type="button"
                            onClick={() => abrirMarcar(item)}
                            className="alvo-toque inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-bokka-primary-text hover:bg-bokka-primary-soft transition-colors"
                          >
                            <Grid3X3 className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                            {item.odontogramaId ? 'Alterar odontograma' : 'Marcar no odontograma'}
                          </button>
                        )}
                        {(() => {
                          const acao = acaoFinanceira(item);
                          if (!acao) return null;
                          const Icone = acao === 'gerar' ? ReceiptText : QrCode;
                          return (
                            <button
                              type="button"
                              onClick={() => setCobranca({ procedimento: item, etapa: acao })}
                              className="alvo-toque inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-bokka-primary-text hover:bg-bokka-primary-soft transition-colors"
                            >
                              <Icone className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                              {acao === 'gerar' ? 'Lançar no Financeiro' : 'Cobrar'}
                            </button>
                          );
                        })()}
                        {temNotaPossivel(item) && (
                          <button
                            type="button"
                            onClick={() => setCobranca({ procedimento: item, etapa: 'nota' })}
                            className="alvo-toque inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-bokka-primary-text hover:bg-bokka-primary-soft transition-colors"
                          >
                            <FileText className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                            Nota fiscal
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {item.status && (
                        <Badge tone={statusTone[item.status]} dot>
                          {statusLabel[item.status]}
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-bokka-ink">
                      {formatCurrency(item.valor)}
                      {item.convenioId && (
                        <div className="text-[11px] font-normal text-bokka-ink-3" title="Pago pelo convênio, sem cobrança ao paciente.">
                          {item.status === 'CONCLUIDO' ? 'Conta do convênio' : 'Pelo convênio'}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center tabular-nums text-bokka-ink-2">
                      {item.numeroDeSessoes
                        ? `${item.sessaoAtual ?? 1}/${item.numeroDeSessoes}`
                        : 'Não informado'}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setFormInitial(item);
                            setModo('form');
                            setFormOpen(true);
                          }}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-primary-soft hover:text-bokka-primary-text transition-colors"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                        {!item.aprovadoEm && <button
                          type="button"
                          onClick={() =>
                            setConfirmar({
                              id: item.id!,
                              nome: item.nomeProcedimento
                                ? nomeProcLabel[item.nomeProcedimento]
                                : 'Procedimento',
                            })
                          }
                          className="w-7 h-7 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink transition-colors"
                          title="Excluir"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={formOpen}
        onClose={fecharModal}
        title={
          modo === 'marcar'
            ? formInitial?.odontogramaId
              ? 'Alterar odontograma'
              : 'Marcar no odontograma'
            : formInitial?.id
              ? 'Editar procedimento'
              : 'Novo procedimento'
        }
        subtitle={
          modo === 'marcar'
            ? formInitial?.odontogramaId
              ? 'Troque o odontograma do procedimento ou ajuste o dente e as faces.'
              : 'Escolha o odontograma, o dente e as faces.'
            : formInitial?.id
              ? 'Atualize os dados do procedimento.'
              : 'Preencha os dados para registrar um procedimento.'
        }
        size="xl"
      >
        {modo === 'marcar' && formInitial?.id ? (
          <MarcarNoOdontogramaConteudo
            procedimento={formInitial}
            onCancel={fecharModal}
            onConcluido={fecharModal}
          />
        ) : (
          <ProcedimentoFormInline
            initial={formInitial}
            pacienteId={pacienteId}
            onCancel={fecharModal}
            onSubmit={handleSubmit}
            onMarcarNoOdontograma={canOdontograma ? () => setModo('marcar') : undefined}
          />
        )}
      </Modal>

      {comFinanceiro && financeiro && (
        <CobrancaProcedimentoModal
          alvo={cobranca}
          pacienteId={pacienteId}
          nomePaciente={pacienteQ.data?.nomeCompleto ?? ''}
          podeCobrar={podeCobrar}
          onClose={() => setCobranca(null)}
          onCorrigirCadastro={() => {
            editarAoFechar.current = true;
            setCobranca(null);
          }}
          afterLeave={() => {
            if (!editarAoFechar.current) return;
            editarAoFechar.current = false;
            financeiro.onEditarPaciente();
          }}
        />
      )}

      <ConfirmModal
        open={!!confirmar}
        onClose={() => setConfirmar(null)}
        title="Excluir procedimento"
        message={`Tem certeza que deseja excluir "${confirmar?.nome}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        danger
        onConfirm={handleExcluir}
      />
    </>
  );
};

interface ProcFormProps {
  initial: Procedimento | null;
  pacienteId: string;
  /** `marca` só vem quando o usuário clicou no seletor de dentes; aí quem salva chama vincular-odontograma com o id devolvido. */
  onSubmit: (values: Procedimento, marca?: MarcaNoSeletor) => Promise<void>;
  onCancel: () => void;
  /** Esconde o link "Abrir odontograma completo" — redundante quando o form já foi aberto a partir do próprio odontograma. */
  showOdontogramaLink?: boolean;
  /** Troca o conteúdo do modal para "Marcar no odontograma" (sem vínculo) ou "Alterar odontograma" (já vinculado). Só ao editar. */
  onMarcarNoOdontograma?: () => void;
}

export const ProcedimentoFormInline = ({
  initial,
  pacienteId,
  onSubmit,
  onCancel,
  showOdontogramaLink = true,
  onMarcarNoOdontograma,
}: ProcFormProps) => {
  const [values, setValues] = useState<Procedimento>(
    () => initial ?? { ...emptyProcedimento, pacienteId },
  );
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const { hasPermissao, user } = useAuth();
  const dentistas = useOpcoesDentista(initial?.dentistaId);
  const dentistaInicial = initial?.dentistaId ?? '';
  const trocouDentista = (values.dentistaId ?? '') !== dentistaInicial;
  // Comissão do procedimento: só o financeiro do plano com relatórios avançados vê; proprietário e sócio editam
  const plano = usePlanoRelatorios();
  const comComissao =
    hasPermissao('AUDITORIA_FINANCEIRA') && plano.conhecido && !plano.foraDoPlano && !!initial?.id && !!dentistaInicial;
  const comissaoQ = useComissaoProcedimento(initial?.id, comComissao);
  const salvarComissao = useSalvarAjusteProcedimento();
  const podeEditarComissao = user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO';
  const [ajusteComissao, setAjusteComissao] = useState<AjusteDigitado | null>(null);
  // Vincular ao odontograma exige esta permissão além da de procedimentos; sem ela o dente e as faces
  // continuam valendo no procedimento, mas nada é marcado no odontograma.
  const canOdontograma = hasPermissao('ODONTOGRAMA');

  const pacienteQ = usePaciente(pacienteId);
  const odontogramasQ = useOdontogramasPorPaciente(pacienteId);
  const recenteQ = useOdontogramaRecente(pacienteId);
  // true quando o usuário clicou no seletor (e não só digitou o número): só então o dente é marcado no odontograma ao salvar.
  const [marcouNoSeletor, setMarcouNoSeletor] = useState(false);
  // Condição escolhida no painel do dente; vale só para o dente em que foi escolhida.
  const [condicaoEscolhida, setCondicaoEscolhida] = useState<{ dente: string; condicao?: CondicaoDenteEnum }>({ dente: '' });
  const [faces, setFaces] = useState<Record<string, FaceDenteEnum[] | undefined>>(() => {
    const unico = dentesDoTexto(initial?.dente);
    return unico.length === 1 && initial?.faces ? { [unico[0]]: initial.faces } : {};
  });
  const set = <K extends keyof Procedimento>(k: K, v: Procedimento[K]) =>
    setValues((prev) => ({ ...prev, [k]: v }));

  // Procedimento de convênio: o valor vem da tabela do convênio (editável) e não gera conta a receber do paciente.
  const convenio = useValorConvenio({
    paciente: pacienteQ.data,
    initial,
    pacienteId,
    nomeProcedimento: values.nomeProcedimento ?? 'PROFILAXIA',
    valor: values.valor,
    setValor: (v) => set('valor', v),
  });
  const peloConvenio = convenio.forma === 'CONVENIO';

  // Seleção do mini-arco: o texto do campo "Dente" é a fonte da verdade (continua editável à mão).
  const selecao: SelecaoDentes = useMemo(() => {
    const dentes = dentesDoTexto(values.dente);
    return {
      dentes,
      faces: Object.fromEntries(dentes.map((d) => [d, faces[d]])),
      condicao: dentes.length === 1 && condicaoEscolhida.dente === dentes[0] ? condicaoEscolhida.condicao : undefined,
    };
  }, [values.dente, faces, condicaoEscolhida]);

  const aoSelecionar = (nova: SelecaoDentes) => {
    set('dente', nova.dentes.join(', '));
    setFaces(nova.faces);
    setCondicaoEscolhida({ dente: nova.dentes.length === 1 ? nova.dentes[0] : '', condicao: nova.condicao });
    setMarcouNoSeletor(canOdontograma);
  };

  const unicoDente = selecao.dentes.length === 1 ? selecao.dentes[0] : undefined;
  const facesDoDente = unicoDente ? (selecao.faces[unicoDente] ?? []) : [];

  const vinculado = odontogramasQ.data?.find((o) => o.id === values.odontogramaId);
  // Sem vínculo o backend escreve no mais recente (GET /recente); o front não adivinha por ordem de lista nem manda id.
  const destino = vinculado ?? recenteQ.data ?? undefined;
  const condicoes = useMemo(() => mapaDentes(destino), [destino]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    // A API só aceita um código FDI válido (permanente ou decíduo) em "dente", ou vazio.
    const tokens = separarDentes(values.dente);
    if (tokens.length > 1 || (tokens.length === 1 && !denteValido(tokens[0]))) {
      setErrors({ dente: 'Informe o número de um dente válido (ex.: 36).' });
      return;
    }
    // Percentual ou valor fixo digitado na comissão (só quando o dentista não mudou: trocar o dentista refaz o retrato)
    const comissaoLida = ajusteComissao == null ? null : lerAjusteDigitado(ajusteComissao);
    if (comissaoLida?.erro) {
      setErrors({ percentualComissaoAplicado: comissaoLida.erro });
      return;
    }
    const mudarComissao =
      !!initial?.id &&
      !trocouDentista &&
      !!comissaoLida &&
      !!comissaoQ.data &&
      !mesmaComissao(comissaoLida.ajuste, ajusteManual(comissaoQ.data));
    setSubmitting(true);
    setErrors({});
    setGlobalError(null);
    if (mudarComissao && initial?.id && comissaoLida) {
      try {
        await salvarComissao.mutateAsync({ id: initial.id, corpo: comissaoLida.corpo });
      } catch (err) {
        setErrors({ percentualComissaoAplicado: textoDoErro(err, 'Não foi possível salvar a comissão.') });
        setSubmitting(false);
        return;
      }
    }
    try {
      // Pelo convênio: guarda o valor, sem dados de pagamento do paciente. Convênio: na edição, texto vazio remove.
      // Dentista: na edição sempre vai (vazio desvincula); na criação só escolhido; sem a lista, o vínculo não muda
      const { dentistaId, ...semDentista } = values;
      const dentista = !dentistas.disponivel
        ? {}
        : initial?.id
          ? { dentistaId: dentistaId ?? '' }
          : dentistaId
            ? { dentistaId }
            : {};
      const digitado: Procedimento = {
        ...semDentista,
        ...dentista,
        dente: unicoDente ?? '',
        faces: facesDoDente,
        pacienteId,
        ...(peloConvenio
          ? {
              convenioId: convenio.convenioId ?? undefined,
              // 0 digitado (cortesia) vai como 0; sem valor, o servidor aplica o da tabela
              valor: values.valor,
              tipoPagamento: undefined,
              numeroParcelas: undefined,
              dataPrimeiroPagamento: undefined,
            }
          : {
              ...(convenio.temConvenio ? { convenioId: initial?.id ? '' : undefined } : {}),
              numeroParcelas: values.tipoPagamento === 'PARCELADO' ? (values.numeroParcelas ?? 2) : undefined,
            }),
      };
      // Aprovado por orçamento: o que veio dele volta exatamente como estava (o servidor recusa a troca)
      const payload: Procedimento = initial?.aprovadoEm
        ? {
            ...digitado,
            nomeProcedimento: initial.nomeProcedimento,
            convenioId: undefined,
            valor: initial.valor,
            tipoPagamento: initial.tipoPagamento,
            numeroParcelas: initial.numeroParcelas,
            dataPrimeiroPagamento: initial.dataPrimeiroPagamento,
          }
        : digitado;
      await onSubmit(payload, marcouNoSeletor && unicoDente ? { dente: unicoDente, faces: facesDoDente, condicao: selecao.condicao } : undefined);
    } catch (err) {
      if (err instanceof ApiError) {
        const fe = err.fieldErrors();
        if (Object.keys(fe).length) setErrors(fe);
        else setGlobalError(err.friendlyMessage());
      } else {
        setGlobalError('Não foi possível salvar. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {globalError && (
        <div className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2">
          {globalError}
        </div>
      )}

      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">Identificação</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Procedimento"
            required
            value={values.nomeProcedimento ?? 'PROFILAXIA'}
            onChange={(e) => set('nomeProcedimento', e.target.value as NomeProcedimentoEnum)}
            options={nomeProcOptions}
            error={errors.nomeProcedimento}
            disabled={!!initial?.aprovadoEm}
            hint={initial?.aprovadoEm ? 'Definido pelo orçamento aprovado.' : undefined}
            containerClassName="sm:col-span-2"
          />
          <Input
            label="Dente"
            value={values.dente ?? ''}
            onChange={(e) => set('dente', e.target.value)}
            placeholder="Ex.: 36"
            hint="Informe o número do dente (FDI) ou selecione no diagrama abaixo."
            error={errors.dente}
          />
          <Select
            label="Região"
            value={values.regiao ?? ''}
            onChange={(e) => set('regiao', (e.target.value || undefined) as RegiaoEnum | undefined)}
            options={regiaoOptions}
            error={errors.regiao}
          />
          {dentistas.disponivel && (
            <CampoDentista
              valor={values.dentistaId}
              onChange={(id) => set('dentistaId', id)}
              dentistas={dentistas}
              hint={
                trocouDentista && initial?.id && comComissao
                  ? 'Ao salvar, a comissão passa a usar as regras do novo dentista.'
                  : hasPermissao('AUDITORIA_FINANCEIRA')
                    ? 'Usado nas comissões e no faturamento por dentista.'
                    : 'Dentista responsável pelo procedimento.'
              }
              error={errors.dentistaId}
              containerClassName={comComissao && !trocouDentista ? '' : 'sm:col-span-2'}
            />
          )}
          {comComissao && !trocouDentista && (
            <CampoComissaoProcedimento
              dados={comissaoQ.data}
              carregando={comissaoQ.isLoading}
              podeEditar={podeEditarComissao}
              valor={ajusteComissao}
              onValor={setAjusteComissao}
              error={errors.percentualComissaoAplicado}
            />
          )}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-bokka-ink">Odontograma</h3>
            <p className="text-xs text-bokka-ink-3 mt-0.5">
              {values.odontogramaId
                ? `Vinculado ao odontograma${vinculado?.dataAvaliacao ? ` de ${formatDate(vinculado.dataAvaliacao)}` : ' do paciente'}.`
                : 'Ainda não está no odontograma.'}
            </p>
          </div>
          {showOdontogramaLink && canOdontograma && (
            <Link
              to={`/pacientes/${pacienteId}/odontograma`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover"
            >
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} />
              Abrir odontograma completo
            </Link>
          )}
        </div>
        <div className="bg-bokka-surface-2 border border-bokka-border rounded-xl p-4 flex items-start gap-4 flex-wrap">
          <SeletorDenteFace
            value={selecao}
            onChange={aoSelecionar}
            modo="unico"
            condicoes={condicoes}
            comCondicao={canOdontograma}
            className="w-full"
          />
          <div className="flex-1 min-w-[180px] space-y-2">
            <span
              className={cn(
                'inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border font-semibold bg-bokka-surface',
                values.odontogramaId
                  ? 'border-bokka-primary text-bokka-ink'
                  : 'border-bokka-field-edge text-bokka-ink-2',
              )}
            >
              <Link2 className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
              {values.odontogramaId ? 'Vinculado' : 'Sem vínculo'}
            </span>
            {marcouNoSeletor && unicoDente && (
              <p className="text-[11px] text-bokka-ink-2 leading-relaxed">
                {values.odontogramaId
                  ? `Ao salvar, o dente ${unicoDente} também será marcado no odontograma já vinculado.`
                  : odontogramasQ.isLoading
                    ? `Ao salvar, o dente ${unicoDente} também será marcado no odontograma.`
                    : recenteQ.data
                      ? `Ao salvar, o dente ${unicoDente} também será marcado no odontograma mais recente (${formatDate(recenteQ.data.dataAvaliacao)}).`
                      : `Ao salvar, um odontograma será criado com o dente ${unicoDente} marcado.`}
              </p>
            )}
            {initial?.id && onMarcarNoOdontograma && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                icon={<Grid3X3 className="w-3.5 h-3.5" />}
                onClick={onMarcarNoOdontograma}
              >
                {values.odontogramaId ? 'Alterar odontograma' : 'Marcar no odontograma'}
              </Button>
            )}
            {canOdontograma && !values.odontogramaId && !initial?.id && !marcouNoSeletor && (
              <p className="text-[11px] text-bokka-ink-3 leading-relaxed">
                Salve o procedimento para marcá-lo no odontograma do paciente.
              </p>
            )}
            {canOdontograma && !odontogramasQ.isLoading && (odontogramasQ.data?.length ?? 0) === 0 && (
              <p className="text-[11px] text-bokka-ink-3 leading-relaxed">
                O paciente ainda não tem odontograma; você poderá criar um ao marcar.
              </p>
            )}
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">Detalhes</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Status"
            required
            value={values.status ?? 'ORCADO'}
            onChange={(e) => set('status', e.target.value as StatusProcedimentoEnum)}
            options={statusOptions}
            error={errors.status}
          />
          <Input
            label="Data de realização"
            type="date"
            value={values.dataRealizacao ?? ''}
            onChange={(e) => set('dataRealizacao', e.target.value)}
            error={errors.dataRealizacao}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Número de sessões"
              type="number"
              min="1"
              value={String(values.numeroDeSessoes ?? 1)}
              onChange={(e) => set('numeroDeSessoes', parseInt(e.target.value) || 1)}
              error={errors.numeroDeSessoes}
            />
            <Input
              label="Sessão atual"
              type="number"
              min="1"
              value={String(values.sessaoAtual ?? 1)}
              onChange={(e) => set('sessaoAtual', parseInt(e.target.value) || 1)}
              error={errors.sessaoAtual}
            />
          </div>
        </div>
      </section>

      {initial?.aprovadoEm && (
        <section>
          <h3 className="text-sm font-semibold text-bokka-ink mb-3">Pagamento</h3>
          <div className="text-sm text-bokka-primary-text bg-bokka-primary-soft/50 border border-bokka-primary/15 rounded-md px-3 py-2">
            Valor e parcelas vêm do orçamento nº {numeroOrcamento(initial.orcamentoNumero ?? 0)}, já aprovado. Valor do
            procedimento: {formatCurrency(initial.valor)}.
          </div>
        </section>
      )}

      {!pacienteQ.isLoading && !initial?.aprovadoEm && (
        <section>
          <h3 className="text-sm font-semibold text-bokka-ink mb-3">Pagamento</h3>
          {convenio.podeEscolher && (
            <div className="mb-4">
              <GrupoOpcoes<FormaCobranca>
                legenda="Forma de pagamento"
                opcoes={[
                  { valor: 'CONVENIO', rotulo: 'Convênio' },
                  { valor: 'PARTICULAR', rotulo: 'Particular' },
                ]}
                valor={convenio.forma}
                onValor={convenio.setForma}
                desabilitado={submitting}
              />
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput
              label="Valor"
              value={values.valor}
              onChange={(v) => set('valor', v ?? 0)}
              hint={convenio.aviso ?? undefined}
              error={errors.valor}
            />
            {!peloConvenio && (
              <>
                <Select
                  label="Tipo de pagamento"
                  value={values.tipoPagamento ?? 'A_VISTA'}
                  onChange={(e) =>
                    set('tipoPagamento', e.target.value as TipoPagamentoProcedimentoEnum)
                  }
                  options={tipoPagamentoOptions}
                  error={errors.tipoPagamento}
                />
                <Input
                  label="Data do primeiro pagamento"
                  type="date"
                  value={values.dataPrimeiroPagamento ?? ''}
                  onChange={(e) => set('dataPrimeiroPagamento', e.target.value)}
                  hint={
                    values.tipoPagamento === 'PARCELADO'
                      ? 'As próximas parcelas vencem uma por mês.'
                      : 'Data em que o pagamento vence.'
                  }
                  error={errors.dataPrimeiroPagamento}
                  containerClassName={
                    values.tipoPagamento === 'PARCELADO' ? '' : 'sm:col-span-2'
                  }
                />
                {values.tipoPagamento === 'PARCELADO' && (
                  <Select
                    label="Número de parcelas"
                    required
                    value={String(values.numeroParcelas ?? 2)}
                    onChange={(e) => set('numeroParcelas', parseInt(e.target.value, 10))}
                    options={parcelaOptions}
                    hint={
                      values.valor && values.numeroParcelas
                        ? resumoParcelas(values.valor, values.numeroParcelas)
                        : 'Até 24 parcelas'
                    }
                    error={errors.numeroParcelas}
                  />
                )}
              </>
            )}
          </div>
          {!peloConvenio && values.valor && values.valor > 0 && values.dataPrimeiroPagamento && (
            <p className="text-xs text-bokka-primary-text bg-bokka-primary-soft/50 border border-bokka-primary/15 rounded-md px-3 py-2 mt-3">
              Ao salvar, {values.tipoPagamento === 'PARCELADO' && (values.numeroParcelas ?? 0) > 1
                ? `${values.numeroParcelas} cobranças serão criadas`
                : '1 cobrança será criada'}{' '}
              no Financeiro, a partir de{' '}
              {new Date(`${values.dataPrimeiroPagamento}T00:00:00`).toLocaleDateString('pt-BR')}.
            </p>
          )}
        </section>
      )}

      {peloConvenio && !pacienteQ.isLoading && (
        <div className="text-xs text-bokka-ink-3 bg-bokka-primary-soft/50 border border-bokka-primary/15 rounded-md px-3 py-2">
          Procedimento de convênio: o pagamento é feito pelo convênio, sem conta a receber para o paciente.
        </div>
      )}

      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">Observações</h3>
        <div className="grid grid-cols-1 gap-4">
          <Textarea
            label="Descrição"
            value={values.descricao ?? ''}
            onChange={(e) => set('descricao', e.target.value)}
            rows={2}
            error={errors.descricao}
          />
          <Textarea
            label="Observações técnicas"
            value={values.observacoesTecnicas ?? ''}
            onChange={(e) => set('observacoesTecnicas', e.target.value)}
            rows={2}
            error={errors.observacoesTecnicas}
          />
        </div>
      </section>

      <div className="flex justify-end gap-3 pt-2 border-t border-bokka-border -mx-6 px-6 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={submitting}>
          {initial?.id ? 'Salvar alterações' : 'Lançar procedimento'}
        </Button>
      </div>
    </form>
  );
};

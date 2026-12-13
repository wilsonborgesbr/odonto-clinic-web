import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Loader2, ReceiptText, RefreshCw } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import type { BadgeTone } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { bokkaToast } from '../../components/ui/Toast';
import { ApiError } from '../../lib/api';
import { cn, formatCurrency, formatDate, formatDescricaoFinanceira, hojeIso } from '../../lib/utils';
import { creditoPrevistoDaConta, seloAguardando, seloVencida } from '../../lib/cobrancaAsaas';
import { dividirParcelas, resumoParcelas } from '../../lib/parcelamento';
import { nomeProcLabel } from '../../lib/procedimentoLabels';
import { useCobrancasPaciente } from '../../services/asaasFinanceiroService';
import { useGerarContasReceberDoProcedimento } from '../../services/procedimentoService';
import { CobrancaAsaasConteudo } from '../financeiro/CobrancaAsaasModal';
import { NotaFiscalConteudo } from '../financeiro/NotaFiscalModal';
import type { ContaParaCobrar } from '../financeiro/CobrancaAsaasModal';
import type { ContaCobrancaPacienteDTO, Procedimento } from '../../types';

export type EtapaCobrancaProcedimento = 'gerar' | 'cobrar' | 'nota';

export interface AlvoCobrancaProcedimento {
  procedimento: Procedimento;
  etapa: EtapaCobrancaProcedimento;
}

const emAberto = (p: ContaCobrancaPacienteDTO) => p.status !== 'PAGO' && p.status !== 'CANCELADO' && p.saldo > 0;
const pagaNoAsaas = (p: ContaCobrancaPacienteDTO) => p.cobranca?.status === 'RECEBIDA' || p.cobranca?.status === 'CONFIRMADA';
/** Paga no Asaas continua abrindo, para ver o recibo; paga por outro meio ou cancelada, não há o que cobrar. */
const podeAbrir = (p: ContaCobrancaPacienteDTO) => emAberto(p) || pagaNoAsaas(p);
/** Nota fiscal: a parcela precisa ter algum valor recebido e não estar cancelada. */
const temRecebido = (p: ContaCobrancaPacienteDTO) => p.status !== 'CANCELADO' && (p.valorPago ?? 0) > 0.004;

const situacao = (p: ContaCobrancaPacienteDTO): { texto: string; tom: BadgeTone } => {
  if (p.status === 'CANCELADO') return { texto: 'Cancelada', tom: 'neutral' };
  // Estorno parcial: a cobrança segue paga, mas a conta voltou a ter saldo
  if (pagaNoAsaas(p) && emAberto(p) && (p.cobranca?.valorDevolvido ?? 0) > 0) return { texto: 'Estorno parcial', tom: 'warning' };
  if (pagaNoAsaas(p)) return { texto: 'Paga', tom: 'success' };
  if (p.status === 'PAGO' || p.saldo <= 0) return { texto: 'Paga', tom: 'success' };
  switch (p.cobranca?.status) {
    case 'PENDENTE':
      return { texto: seloAguardando(p.cobranca.tipo), tom: 'warning' };
    case 'VENCIDA':
      return { texto: seloVencida(p.cobranca.tipo), tom: 'danger' };
    case 'CRIANDO':
    case 'INCERTA':
      return { texto: 'Gerando', tom: 'info' };
    case 'CONTESTADA':
      return { texto: 'Contestada no cartão', tom: 'danger' };
    default:
      return p.status === 'ATRASADO' ? { texto: 'Atrasada, sem cobrança', tom: 'danger' } : { texto: 'Sem cobrança', tom: 'neutral' };
  }
};

const paraCobrar = (p: ContaCobrancaPacienteDTO, pacienteId: string): ContaParaCobrar => ({
  id: p.contaReceberId,
  pacienteId,
  descricao: p.descricao,
  valorTotal: p.valorTotal,
  valorPago: p.valorPago,
  dataVencimento: p.dataVencimento,
});

const nomeDoProcedimento = (p: Procedimento) => (p.nomeProcedimento ? nomeProcLabel[p.nomeProcedimento] : 'Procedimento');

interface CobrancaProcedimentoModalProps {
  alvo: AlvoCobrancaProcedimento | null;
  pacienteId: string;
  nomePaciente: string;
  /** Pode cobrar pelo Asaas: depois de gerar a conta a receber, segue direto para a cobrança. */
  podeCobrar: boolean;
  onClose: () => void;
  onCorrigirCadastro: () => void;
  /** Repassado ao Modal: roda quando a janela termina de sair. */
  afterLeave?: () => void;
}

/**
 * Janela única da ficha do paciente: "Lançar no Financeiro" (procedimento sem conta), "Emissão de cobrança" e "Nota
 * fiscal" (as duas com a escolha da parcela, quando parcelado). Trocar de etapa troca o conteúdo, sem empilhar janelas.
 */
export const CobrancaProcedimentoModal = ({
  alvo,
  pacienteId,
  nomePaciente,
  podeCobrar,
  onClose,
  onCorrigirCadastro,
  afterLeave,
}: CobrancaProcedimentoModalProps) => {
  // O último alvo fica guardado para o conteúdo não sumir durante a animação de fechar
  const [atual, setAtual] = useState(alvo);
  const [etapa, setEtapa] = useState<EtapaCobrancaProcedimento>(alvo?.etapa ?? 'gerar');
  const [parcelaId, setParcelaId] = useState<string | null>(null);
  if (alvo && alvo !== atual) {
    setAtual(alvo);
    setEtapa(alvo.etapa);
    setParcelaId(null);
  }

  const proc = atual?.procedimento;
  const gerarM = useGerarContasReceberDoProcedimento();
  const parcelasQ = useCobrancasPaciente(pacienteId, proc?.id, !!alvo && etapa !== 'gerar' && !!proc?.id);
  const parcelas = parcelasQ.data ?? [];
  const nota = etapa === 'nota';
  const habilitada = nota ? temRecebido : podeAbrir;
  const escolhida = nota
    ? (parcelas.find((p) => p.contaReceberId === parcelaId && temRecebido(p)) ?? parcelas.find(temRecebido))
    : (parcelas.find((p) => p.contaReceberId === parcelaId) ?? parcelas.find(emAberto) ?? parcelas.find(podeAbrir));

  const titulo = etapa === 'gerar' ? 'Lançar no Financeiro' : nota ? 'Nota fiscal' : 'Emissão de cobrança';
  const subtitulo =
    etapa !== 'gerar' && escolhida ? formatDescricaoFinanceira(escolhida.descricao) : proc ? nomeDoProcedimento(proc) : undefined;

  const cobrar = () => {
    if (parcelasQ.isPending) {
      return (
        <p role="status" className="flex items-center gap-2 py-6 justify-center text-sm text-bokka-ink-2">
          <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          Carregando as contas a receber…
        </p>
      );
    }
    if (parcelasQ.isError) {
      return (
        <div role="alert" className="rounded-xl border border-bokka-danger/30 bg-bokka-danger-soft p-4 text-sm text-bokka-danger-ink">
          <p>
            {parcelasQ.error instanceof ApiError
              ? parcelasQ.error.friendlyMessage()
              : 'Não foi possível carregar as contas a receber.'}
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3"
            icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
            loading={parcelasQ.isFetching}
            onClick={() => void parcelasQ.refetch()}
          >
            Tentar novamente
          </Button>
        </div>
      );
    }
    if (!escolhida) {
      return (
        <p className="py-4 text-sm text-bokka-ink-2 text-pretty">
          {parcelas.length === 0
            ? 'Este procedimento ainda não tem conta a receber.'
            : nota
              ? 'Nenhuma conta a receber deste procedimento tem valor recebido. A nota fiscal só pode ser emitida depois do pagamento.'
              : 'As contas a receber deste procedimento já foram pagas ou canceladas.'}
        </p>
      );
    }
    return (
      <div className="space-y-4">
        {parcelas.length > 1 && (
          <fieldset>
            <legend className="text-sm font-medium text-bokka-ink mb-2">Parcela</legend>
            <div className="space-y-1.5 max-h-64 overflow-y-auto -mx-1 px-1">
              {parcelas.map((p) => {
                const s = situacao(p);
                const podeEscolher = habilitada(p);
                const marcada = p.contaReceberId === escolhida.contaReceberId;
                const credito = creditoPrevistoDaConta(p.recebimentos);
                return (
                  <label
                    key={p.contaReceberId}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-colors',
                      marcada ? 'border-bokka-primary bg-bokka-primary-soft/40' : 'border-bokka-border',
                      podeEscolher ? 'cursor-pointer hover:bg-bokka-surface-2' : 'opacity-60 cursor-not-allowed',
                    )}
                  >
                    <input
                      type="radio"
                      name="parcela-cobranca"
                      className="accent-bokka-primary"
                      checked={marcada}
                      disabled={!podeEscolher}
                      onChange={() => setParcelaId(p.contaReceberId)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-bokka-ink">
                        {p.parcelaAtual && p.numeroParcelas ? `Parcela ${p.parcelaAtual}/${p.numeroParcelas}` : formatDescricaoFinanceira(p.descricao)}
                      </span>
                      <span className="block text-xs text-bokka-ink-3 tabular-nums">vence {formatDate(p.dataVencimento)}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <span className="font-semibold text-bokka-ink tabular-nums">
                        {nota ? `${formatCurrency(p.valorPago)} recebido` : formatCurrency(emAberto(p) ? p.saldo : p.valorTotal)}
                      </span>
                      <Badge tone={s.tom}>{s.texto}</Badge>
                      {!nota && credito && <span className="text-xs text-bokka-ink-3 tabular-nums">{credito}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
        <div className={cn(parcelas.length > 1 && 'border-t border-bokka-border pt-4')}>
          {nota ? (
            <NotaFiscalConteudo
              // Cada parcela é outra conta: remonta a prévia e a nota, sem herdar valor, descrição ou confirmação
              key={escolhida.contaReceberId}
              conta={{ id: escolhida.contaReceberId, pacienteId, descricao: escolhida.descricao }}
              nomePaciente={nomePaciente}
              onCorrigirCadastro={onCorrigirCadastro}
            />
          ) : (
            <CobrancaAsaasConteudo
              conta={paraCobrar(escolhida, pacienteId)}
              nomePaciente={nomePaciente}
              onCorrigirCadastro={onCorrigirCadastro}
            />
          )}
        </div>
      </div>
    );
  };

  return (
    <Modal
      open={!!alvo}
      onClose={onClose}
      afterLeave={afterLeave}
      title={titulo}
      subtitle={subtitulo}
      size="md"
      footer={
        etapa === 'gerar' ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" form="gerar-conta-receber" loading={gerarM.isPending} icon={<ReceiptText className="w-4 h-4" aria-hidden="true" />}>
              Lançar no Financeiro
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={onClose}>
            Fechar
          </Button>
        )
      }
    >
      {proc && etapa === 'gerar' && (
        <GerarContaReceber
          key={proc.id}
          procedimento={proc}
          gerarM={gerarM}
          onGerada={() => (podeCobrar ? setEtapa('cobrar') : onClose())}
        />
      )}
      {proc && etapa !== 'gerar' && cobrar()}
    </Modal>
  );
};

/** Resumo do que vai ser criado e o primeiro vencimento (editável). O botão fica no rodapé da janela (form="..."). */
interface GerarContaReceberProps {
  procedimento: Procedimento;
  gerarM: ReturnType<typeof useGerarContasReceberDoProcedimento>;
  onGerada: () => void;
}

const GerarContaReceber = ({ procedimento, gerarM, onGerada }: GerarContaReceberProps) => {
  const [data, setData] = useState(procedimento.dataPrimeiroPagamento || hojeIso());
  const [erroCampo, setErroCampo] = useState<string | undefined>();
  const [erro, setErro] = useState<string | null>(null);
  const enviandoRef = useRef(false);

  const parcelas =
    procedimento.tipoPagamento === 'PARCELADO' && (procedimento.numeroParcelas ?? 0) > 1 ? procedimento.numeroParcelas! : 1;
  // Mesma divisão do backend: a última parcela absorve os centavos, então a soma bate exato com o valor
  const valores = dividirParcelas(procedimento.valor ?? 0, parcelas);
  const valor = Math.round(valores.reduce((soma, v) => soma + v, 0) * 100) / 100;
  const textoPagamento =
    parcelas === 1
      ? 'À vista'
      : valores[0] === valores[parcelas - 1]
        ? `${parcelas} parcelas de ${formatCurrency(valores[0])}`
        : resumoParcelas(valor, parcelas);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!procedimento.id || gerarM.isPending || enviandoRef.current) return;
    if (!data) {
      setErroCampo('Informe a data do primeiro vencimento.');
      return;
    }
    enviandoRef.current = true;
    setErro(null);
    setErroCampo(undefined);
    try {
      const contas = await gerarM.mutateAsync({ id: procedimento.id, dataPrimeiroVencimento: data });
      bokkaToast.success(contas.length > 1 ? `${contas.length} parcelas lançadas no Financeiro.` : 'Lançado no Financeiro.');
      onGerada();
    } catch (err) {
      if (err instanceof ApiError) {
        const campo = err.fieldErrors().dataPrimeiroVencimento;
        if (campo) setErroCampo(campo);
        else setErro(Object.values(err.fieldErrors())[0] ?? err.friendlyMessage());
      } else {
        setErro('Não foi possível gerar a conta a receber. Tente novamente.');
      }
    } finally {
      enviandoRef.current = false;
    }
  };

  return (
    <form id="gerar-conta-receber" onSubmit={(e) => void enviar(e)} className="space-y-4" aria-busy={gerarM.isPending}>
      {erro && (
        <p role="alert" className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink text-pretty">
          {erro}
        </p>
      )}
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-xl bg-bokka-surface-2 px-4 py-3 text-sm">
        <dt className="text-bokka-ink-3">Valor</dt>
        <dd className="font-semibold text-bokka-ink tabular-nums">{formatCurrency(valor)}</dd>
        <dt className="text-bokka-ink-3">Pagamento</dt>
        <dd className="text-bokka-ink tabular-nums">{textoPagamento}</dd>
      </dl>
      <Input
        label={parcelas > 1 ? 'Primeiro vencimento' : 'Vencimento'}
        type="date"
        required
        value={data}
        onChange={(e) => {
          setData(e.target.value);
          setErroCampo(undefined);
        }}
        hint={parcelas > 1 ? 'As próximas parcelas vencem uma por mês.' : undefined}
        error={erroCampo}
      />
      <p className="text-xs text-bokka-ink-3 text-pretty">
        {parcelas > 1
          ? `Serão lançadas ${parcelas} parcelas no Financeiro.`
          : 'Será criado 1 lançamento no Financeiro.'}
      </p>
      <p aria-live="polite" className="sr-only">
        {gerarM.isPending ? 'Lançando no Financeiro.' : ''}
      </p>
    </form>
  );
};

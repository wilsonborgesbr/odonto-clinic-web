import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, QrCode, RefreshCw, UserPen } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Segmentado } from '../../components/Segmentado';
import { ApiError } from '../../lib/api';
import { ehForaDoPlano } from '../../lib/assinatura';
import { formatCurrency, formatDate, formatDescricaoFinanceira, hojeIso } from '../../lib/utils';
import {
  asaasFinanceiroKeys,
  cobrancaPaga,
  useCobrancaAsaas,
  useGerarCobrancaAsaas,
} from '../../services/asaasFinanceiroService';
import { assinaturaKeys } from '../../services/assinaturaService';
import { contaReceberKeys } from '../../services/financeiroService';
import type { ContaReceber, TipoCobrancaAsaas } from '../../types';
import { CobrancaAsaasDetalhe } from './CobrancaAsaasDetalhe';

const SEM_NOVA = new Set(['CRIANDO', 'INCERTA', 'PENDENTE', 'VENCIDA', 'CONFIRMADA', 'RECEBIDA']);

/** O texto do backend, sem reescrever: a mensagem geral ou, na validação, a do campo. */
const textoDoErro = (err: unknown): string => {
  if (!(err instanceof ApiError)) return 'Não foi possível gerar a cobrança. Tente novamente.';
  if (err.tempoEsgotado) return 'O Asaas está demorando para responder. Atualize a situação em instantes antes de gerar de novo.';
  return Object.values(err.fieldErrors())[0] ?? err.friendlyMessage();
};

/** O que a cobrança usa da conta a receber (na ficha, montada a partir da lista do paciente). */
export type ContaParaCobrar = Pick<ContaReceber, 'id' | 'pacienteId' | 'descricao' | 'valorTotal' | 'valorPago' | 'dataVencimento'>;

interface CobrancaAsaasConteudoProps {
  conta: ContaParaCobrar | null;
  nomePaciente: string;
  /** Na ficha do paciente: abre a edição do cadastro ali mesmo, em vez do link para a ficha. */
  onCorrigirCadastro?: () => void;
}

/**
 * Cobrança de uma conta a receber: mostra a que já existe (GET ao abrir) ou gera uma nova, Pix ou boleto. Não mexe na
 * conta: a baixa vem do webhook quando o Asaas confirma o pagamento.
 */
export const CobrancaAsaasConteudo = ({ conta, nomePaciente, onCorrigirCadastro }: CobrancaAsaasConteudoProps) => {
  const qc = useQueryClient();
  const contaId = conta?.id ?? null;
  const cobrancaQ = useCobrancaAsaas(contaId);
  const gerarM = useGerarCobrancaAsaas();
  const [tipo, setTipo] = useState<TipoCobrancaAsaas>('PIX');
  const [erro, setErro] = useState<{ texto: string; cadastro: boolean } | null>(null);
  const enviandoRef = useRef(false);
  const c = cobrancaQ.data;

  useEffect(() => {
    setErro(null);
    setTipo('PIX');
  }, [contaId]);

  // Paga no Asaas: a lista ainda pode mostrar a conta em aberto
  const paga = cobrancaPaga(c);
  useEffect(() => {
    if (!paga) return;
    void qc.invalidateQueries({ queryKey: contaReceberKeys.all });
    void qc.invalidateQueries({ queryKey: asaasFinanceiroKeys.pacientes() });
  }, [paga, qc]);

  const gerar = async () => {
    if (!contaId || gerarM.isPending || enviandoRef.current) return;
    enviandoRef.current = true;
    setErro(null);
    try {
      await gerarM.mutateAsync({ contaReceberId: contaId, tipo });
    } catch (err) {
      const texto = textoDoErro(err);
      setErro({ texto, cadastro: err instanceof ApiError && err.status === 400 && /cadastro do paciente/i.test(texto) });
      if (err instanceof ApiError && (err.status === 409 || err.status === 0)) {
        // Já existe cobrança (outro tipo ou gerando agora) ou a conexão caiu: relê a cobrança e o status da conexão
        void cobrancaQ.refetch();
        void qc.invalidateQueries({ queryKey: asaasFinanceiroKeys.status() });
      }
      if (ehForaDoPlano(err)) void qc.invalidateQueries({ queryKey: assinaturaKeys.resumo() });
    } finally {
      enviandoRef.current = false;
    }
  };

  const restante = conta ? Math.max(0, (conta.valorTotal ?? 0) - (conta.valorPago ?? 0)) : 0;
  const hoje = hojeIso();
  const vencimento = conta && conta.dataVencimento >= hoje ? conta.dataVencimento : hoje;

  const corpo = () => {
    if (cobrancaQ.isPending) {
      return (
        <p role="status" className="flex items-center gap-2 py-6 justify-center text-sm text-bokka-ink-2">
          <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          Consultando a cobrança no Asaas…
        </p>
      );
    }
    if (cobrancaQ.isError) {
      return (
        <div role="alert" className="rounded-xl border border-bokka-danger/30 bg-bokka-danger-soft p-4 text-sm text-bokka-danger-ink">
          <p>{cobrancaQ.error instanceof ApiError ? cobrancaQ.error.friendlyMessage() : 'Não foi possível consultar a cobrança.'}</p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3"
            icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
            loading={cobrancaQ.isFetching}
            onClick={() => void cobrancaQ.refetch()}
          >
            Tentar novamente
          </Button>
        </div>
      );
    }
    if (c && SEM_NOVA.has(c.status)) {
      return <CobrancaAsaasDetalhe cobranca={c} atualizando={cobrancaQ.isFetching} onAtualizar={() => void cobrancaQ.refetch()} />;
    }
    return (
      <div className="flex flex-col gap-4">
        {c && (
          <p className="text-sm text-bokka-ink-2">
            A última cobrança desta conta foi {c.status === 'ESTORNADA' ? 'estornada' : 'removida no Asaas'}. Você pode gerar
            outra.
          </p>
        )}
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-xl bg-bokka-surface-2 px-4 py-3 text-sm">
          <dt className="text-bokka-ink-3">Paciente</dt>
          <dd className="font-medium text-bokka-ink truncate">{nomePaciente}</dd>
          <dt className="text-bokka-ink-3">Valor</dt>
          <dd className="text-bokka-ink tabular-nums">
            <span className="font-semibold">{formatCurrency(restante)}</span>
            <span className="text-bokka-ink-3"> (saldo em aberto)</span>
          </dd>
          <dt className="text-bokka-ink-3">Vencimento</dt>
          <dd className="text-bokka-ink tabular-nums">{formatDate(vencimento)}</dd>
        </dl>
        <Segmentado
          nome="tipo-cobranca"
          legenda="Forma de cobrança"
          valor={tipo}
          onValor={setTipo}
          opcoes={[
            { valor: 'PIX', rotulo: 'Pix' },
            { valor: 'BOLETO', rotulo: 'Boleto' },
          ]}
        />
        <p className="text-xs text-bokka-ink-3 text-pretty">
          {tipo === 'PIX'
            ? 'O paciente paga na hora pelo app do banco, com o QR Code ou o copia e cola.'
            : 'O boleto pode levar até 3 dias úteis para compensar depois do pagamento.'}{' '}
          A conta a receber recebe a baixa automática quando o Asaas confirmar o pagamento.
        </p>
        <Button fullWidth loading={gerarM.isPending} icon={<QrCode className="w-4 h-4" aria-hidden="true" />} onClick={() => void gerar()}>
          {tipo === 'PIX' ? 'Gerar cobrança Pix' : 'Gerar boleto'}
        </Button>
        <p aria-live="polite" className="-mt-2 min-h-4 text-xs text-bokka-ink-3 text-center">
          {gerarM.isPending && 'Gerando a cobrança no Asaas. Pode levar alguns segundos.'}
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {erro && (
        <div role="alert" className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink">
          <p className="text-pretty">{erro.texto}</p>
          {erro.cadastro &&
            (onCorrigirCadastro ? (
              <button
                type="button"
                onClick={onCorrigirCadastro}
                className="mt-1 inline-flex items-center gap-1 font-semibold underline underline-offset-2"
              >
                <UserPen className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                Corrigir o cadastro
              </button>
            ) : (
              conta?.pacienteId && (
                <Link to={`/pacientes/${conta.pacienteId}`} className="mt-1 inline-block font-semibold underline underline-offset-2">
                  Abrir cadastro do paciente
                </Link>
              )
            ))}
        </div>
      )}
      {corpo()}
    </div>
  );
};

interface CobrancaAsaasModalProps {
  conta: ContaReceber | null;
  nomePaciente: string;
  onClose: () => void;
}

/** Modal "Emissão de cobrança" da lista de Contas a Receber. */
export const CobrancaAsaasModal = ({ conta, nomePaciente, onClose }: CobrancaAsaasModalProps) => (
  <Modal
    open={!!conta}
    onClose={onClose}
    title="Emissão de cobrança"
    subtitle={formatDescricaoFinanceira(conta?.descricao)}
    size="md"
    footer={
      <Button variant="secondary" onClick={onClose}>
        Fechar
      </Button>
    }
  >
    <CobrancaAsaasConteudo conta={conta} nomePaciente={nomePaciente} />
  </Modal>
);

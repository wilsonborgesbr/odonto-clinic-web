import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardCheck, Copy, FileDown, FilePlus2, History, MessageCircle, RotateCcw, Undo2 } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { bokkaToast } from '../../../components/ui/Toast';
import { deCentavos } from '../../../lib/dinheiro';
import { NOME_FORMA_PAGAMENTO } from '../../../lib/formaPagamento';
import { resumoParcelas } from '../../../lib/parcelamento';
import { cn, formatDate } from '../../../lib/utils';
import { useAuth } from '../../../context/AuthContext';
import {
  useDuplicarNaoAprovados,
  useDuplicarOrcamento,
  useNovaVersaoOrcamento,
  useReabrirOrcamento,
} from '../../../services/orcamentoService';
import type { Orcamento } from '../../../types';
import { dinheiro, localDoItem, mensagemDeErro, MOTIVO_RECUSA, nomeDoItem, quantidadeDeContas, rotaOrcamento } from './comum';
import { AvisoPendencia } from './AvisoPendencia';
import { ContasDoOrcamento } from './ContasDoOrcamento';
import { DesfazerModal } from './DesfazerModal';
import { RespostaModal } from './RespostaModal';
import { pendencia, useConcluirOperacao } from './useConcluirOperacao';
import { LinhaDocumento } from './LinhaDocumento';
import { useBaixarPdf } from './useBaixarPdf';
import { useTrava } from './useTrava';
import { VersoesModal } from './VersoesModal';

/** Consulta de um orçamento que não é mais rascunho (ou de paciente inativo). */
interface Props {
  orcamento: Orcamento;
  pacienteNome: string;
  onWhatsapp: () => void;
}

export const OrcamentoDetalhe = ({ orcamento: o, pacienteNome, onWhatsapp }: Props) => {
  const pdf = useBaixarPdf();
  const navigate = useNavigate();
  const novaM = useNovaVersaoOrcamento();
  const duplicarM = useDuplicarOrcamento();
  const [versoes, setVersoes] = useState(false);
  const naoAprovadosM = useDuplicarNaoAprovados();
  const reabrirM = useReabrirOrcamento();
  const travar = useTrava();
  const [respondendo, setRespondendo] = useState(false);
  const [desfazendo, setDesfazendo] = useState(false);
  const { concluir, concluindo } = useConcluirOperacao();
  const { hasPermissao } = useAuth();
  const ocupado = novaM.isPending || duplicarM.isPending || naoAprovadosM.isPending || reabrirM.isPending;
  const pendente = pendencia(o.acoes);
  const aprovado = o.status === 'APROVADO' || o.status === 'APROVADO_PARCIAL';
  const vencimentos = o.vencimentos ?? [];
  const pago = o.pagamentoAprovado ?? o.pagamento;
  const totalAprovado = vencimentos.reduce((s, v) => s + v.valorCentavos, 0);

  const reabrir = async () => {
    try {
      await reabrirM.mutateAsync(o.id);
      bokkaToast.success('Orçamento reaberto.');
    } catch (err) {
      bokkaToast.error(mensagemDeErro(err, 'Não foi possível reabrir. Tente novamente.'));
    }
  };

  const criar = async (acao: typeof novaM, aviso: string) => {
    try {
      const novo = await acao.mutateAsync(o.id);
      bokkaToast.success(aviso);
      navigate(rotaOrcamento(o.pacienteId, novo.id));
    } catch (err) {
      bokkaToast.error(mensagemDeErro(err, 'Não foi possível concluir. Tente novamente.'));
    }
  };

  const p = pago;
  return (
    <div className="space-y-6">
      {o.sucessorId && (
        <p className="rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft p-4 text-sm text-bokka-warning-ink">
          {o.status === 'SUBSTITUIDO' ? 'Uma versão nova substituiu esta.' : 'Outro orçamento substituiu este.'}{' '}
          <Link to={rotaOrcamento(o.pacienteId, o.sucessorId)} className="font-semibold underline">
            Abrir o orçamento atual
          </Link>
        </p>
      )}
      {pendente && (
        <AvisoPendencia numero={o.numero} tipo={pendente} concluindo={concluindo} onConcluir={() => void concluir(o.id, pendente)} />
      )}
      <div className="flex flex-wrap gap-2">
        {(o.acoes.includes('APROVAR') || o.acoes.includes('RECUSAR')) && (
          <Button type="button" icon={<ClipboardCheck />} onClick={() => setRespondendo(true)}>
            {o.situacao === 'VENCIDO' ? 'Registrar resposta recebida no prazo' : 'Registrar resposta'}
          </Button>
        )}
        {o.acoes.includes('REABRIR') && (
          <Button type="button" icon={<RotateCcw />} disabled={ocupado} loading={reabrirM.isPending} onClick={() => void travar(reabrir)}>
            Reabrir
          </Button>
        )}
        {o.acoes.includes('ENVIAR_WHATSAPP') && (
          <Button type="button" variant="secondary" icon={<MessageCircle />} onClick={onWhatsapp}>
            Enviar pelo WhatsApp
          </Button>
        )}
        <Button type="button" variant="secondary" icon={<FileDown />} loading={pdf.gerando !== null} onClick={() => void pdf.baixar(o.id)}>
          Baixar PDF
        </Button>
        {o.acoes.includes('NOVA_VERSAO') && (
          <Button type="button" variant="secondary" icon={<FilePlus2 />} disabled={ocupado} loading={novaM.isPending} onClick={() => void travar(() => criar(novaM, 'Nova versão criada como rascunho.'))}>
            Nova versão
          </Button>
        )}
        {o.acoes.includes('DUPLICAR') && (
          <Button type="button" variant="secondary" icon={<Copy />} disabled={ocupado} loading={duplicarM.isPending} onClick={() => void travar(() => criar(duplicarM, 'Orçamento duplicado como rascunho.'))}>
            Duplicar
          </Button>
        )}
        {o.status === 'APROVADO_PARCIAL' && o.acoes.includes('DUPLICAR') && !o.sucessorId && (
          <Button type="button" variant="secondary" icon={<Copy />} disabled={ocupado} loading={naoAprovadosM.isPending} onClick={() => void travar(() => criar(naoAprovadosM, 'Rascunho criado com os itens não aprovados.'))}>
            Duplicar só os não aprovados
          </Button>
        )}
        {o.acoes.includes('DESFAZER') && (
          <Button type="button" variant="ghost" icon={<Undo2 />} onClick={() => setDesfazendo(true)}>
            Desfazer aprovação
          </Button>
        )}
        {(o.versao > 1 || o.sucessorId) && (
          <Button type="button" variant="ghost" icon={<History />} onClick={() => setVersoes(true)}>
            Versões
          </Button>
        )}
      </div>

      <Card padded={false}>
        <h2 className="p-5 pb-3 text-base font-semibold text-bokka-ink">Itens</h2>
        <ul className="divide-y divide-bokka-border border-t border-bokka-border">
          {o.itens.map((i) => (
            <li key={i.id} className="flex items-start justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-bokka-ink">{nomeDoItem(i)}</p>
                {aprovado && (
                  <Badge tone={i.aprovado ? 'success' : 'neutral'} className="my-0.5">
                    {i.aprovado ? 'Aprovado' : 'Não aprovado'}
                  </Badge>
                )}
                {localDoItem(i) && <p className="text-xs text-bokka-ink-3">{localDoItem(i)}</p>}
                {i.dentistaNome && <p className="text-xs text-bokka-ink-3">{i.dentistaNome}</p>}
                {i.convenioId && (
                  <Badge tone="info" className="mt-1">
                    {i.convenioNome ?? 'Convênio'}
                  </Badge>
                )}
              </div>
              <span className="shrink-0 text-right">
                <span className={cn('block text-sm font-semibold tabular-nums', aprovado && !i.aprovado ? 'text-bokka-ink-3 line-through' : 'text-bokka-ink')}>
                  {dinheiro(i.convenioId ? i.valorCentavos : i.liquidoCentavos)}
                </span>
                {!i.convenioId && i.liquidoCentavos !== i.valorCentavos && (
                  <span className="block text-xs tabular-nums text-bokka-ink-3 line-through">{dinheiro(i.valorCentavos)}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {aprovado && (
        <Card>
          <h2 className="text-base font-semibold text-bokka-ink">Contas geradas na aprovação</h2>
          <p className="mt-0.5 mb-3 text-xs text-bokka-ink-3">
            {vencimentos.length > 0
              ? `${quantidadeDeContas(vencimentos)} ${quantidadeDeContas(vencimentos) === 1 ? 'conta' : 'contas'} em ${vencimentos.length} ${vencimentos.length === 1 ? 'vencimento' : 'vencimentos'}`
              : 'Nenhuma conta a receber: o total do paciente é zero.'}
          </p>
          {vencimentos.length > 0 && <ContasDoOrcamento vencimentos={vencimentos} itens={o.itens} />}
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
            <Link to={`/pacientes/${o.pacienteId}`} className="text-bokka-primary-text hover:underline">
              Ver os procedimentos do paciente
            </Link>
            {hasPermissao('AUDITORIA_FINANCEIRA') && (
              <Link to="/financeiro/auditoria" className="text-bokka-primary-text hover:underline">
                Abrir o Financeiro
              </Link>
            )}
          </p>
        </Card>
      )}

      <Card>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Campo rotulo="Subtotal" valor={dinheiro(o.subtotalCentavos)} />
          <Campo
            rotulo="Desconto"
            valor={dinheiro(o.descontoCentavos)}
            nota={o.descontoPor ? `Desconto concedido por ${o.descontoPor.nome} em ${formatDate(o.descontoPor.em)}.` : undefined}
          />
          <Campo rotulo={o.status === 'APROVADO_PARCIAL' ? 'Total orçado' : 'Total do paciente'} valor={dinheiro(o.totalCentavos)} />
          {o.status === 'APROVADO_PARCIAL' && <Campo rotulo="Total aprovado" valor={dinheiro(totalAprovado)} />}
          {aprovado && o.resposta && <Campo rotulo="Aprovado em" valor={formatDate(o.resposta.data)} nota={o.resposta.por ? `Registrado por ${o.resposta.por.nome}.` : undefined} />}
          {o.status === 'RECUSADO' && o.resposta && <Campo rotulo="Recusado em" valor={formatDate(o.resposta.data)} nota={o.resposta.por ? `Registrado por ${o.resposta.por.nome}.` : undefined} />}
          {o.status === 'RECUSADO' && o.resposta && (
            <>
              <Campo rotulo="Motivo da recusa" valor={o.resposta.motivo ? MOTIVO_RECUSA[o.resposta.motivo] : 'Não informado'} />
              <Campo rotulo="Anotação interna" valor={o.resposta.anotacao || 'Sem anotação'} />
            </>
          )}
          {o.totalConvenioCentavos > 0 && <Campo rotulo="Pelo convênio" valor={dinheiro(o.totalConvenioCentavos)} />}
          {p && (
            <>
              <Campo
                rotulo="Entrada"
                valor={p.entradaCentavos ? dinheiro(p.entradaCentavos) : 'Sem entrada'}
                nota={p.entradaCentavos && p.vencimentoEntrada ? `Vencimento em ${formatDate(p.vencimentoEntrada)}.` : undefined}
              />
              <Campo
                rotulo="Parcelas do saldo"
                valor={
                  p.numeroParcelas
                    ? resumoParcelas(deCentavos((aprovado ? totalAprovado : o.totalCentavos) - (p.entradaCentavos ?? 0)), p.numeroParcelas)
                    : 'Não informado'
                }
                nota={p.primeiroVencimento ? `Primeiro vencimento em ${formatDate(p.primeiroVencimento)}.` : undefined}
              />
              <Campo rotulo="Forma de pagamento" valor={p.formaPagamento ? NOME_FORMA_PAGAMENTO[p.formaPagamento] : 'Não informada'} />
            </>
          )}
          <Campo rotulo="Válido até" valor={formatDate(o.validade)} />
          {o.enviadoEm && <Campo rotulo="Enviado em" valor={formatDate(o.enviadoEm)} />}
          {o.previsaoInicio && <Campo rotulo="Previsão de início" valor={formatDate(o.previsaoInicio)} />}
          {o.previsaoTermino && <Campo rotulo="Previsão de término" valor={formatDate(o.previsaoTermino)} />}
        </dl>
        {o.observacoes && (
          <div className="mt-4 border-t border-bokka-border pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-bokka-ink-3">Observações</p>
            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-bokka-ink">{o.observacoes}</p>
          </div>
        )}
        <LinhaDocumento orcamento={o} className="mt-4 text-sm text-bokka-ink-2" />
      </Card>

      {respondendo && <RespostaModal orcamento={o} pacienteNome={pacienteNome} onClose={() => setRespondendo(false)} />}
      {desfazendo && <DesfazerModal orcamento={o} open onClose={() => setDesfazendo(false)} />}
      <VersoesModal open={versoes} onClose={() => setVersoes(false)} pacienteId={o.pacienteId} numero={o.numero} />
    </div>
  );
};

const Campo = ({ rotulo, valor, nota }: { rotulo: string; valor: string; nota?: string }) => (
  <div>
    <dt className="text-xs font-semibold uppercase tracking-wider text-bokka-ink-3">{rotulo}</dt>
    <dd className="m-0 mt-0.5 text-sm font-semibold tabular-nums text-bokka-ink">{valor}</dd>
    {nota && <dd className="m-0 text-xs text-bokka-ink-3">{nota}</dd>}
  </div>
);

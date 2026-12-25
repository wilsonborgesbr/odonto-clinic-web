import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { ClipboardCheck, Copy, Eye, FileDown, FilePlus2, FileText, History, MessageCircle, MoreHorizontal, Pencil, Plus, RotateCcw, RotateCw, Trash2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ConfirmModal } from '../../../components/ui/Modal';
import { Skeleton } from '../../../components/ui/Skeleton';
import { bokkaToast } from '../../../components/ui/Toast';
import { hojeBrasilIso } from '../../../lib/fusoBrasil';
import { cn, formatDate } from '../../../lib/utils';
import {
  useDuplicarOrcamento,
  useExcluirOrcamento,
  useNovaVersaoOrcamento,
  useOrcamento,
  useOrcamentos,
  useReabrirOrcamento,
} from '../../../services/orcamentoService';
import { usePaciente } from '../../../services/pacienteService';
import type { Orcamento, OrcamentoResumo } from '../../../types';
import { diasEntre, dinheiro, mensagemDeErro, numeroOrcamento, rotaOrcamento, SITUACAO } from './comum';
import { useBaixarPdf } from './useBaixarPdf';
import { useTrava } from './useTrava';
import { useAuth } from '../../../context/AuthContext';
import { RespostaModal } from './RespostaModal';
import { useConcluirOperacao } from './useConcluirOperacao';
import { AvisoPendencia } from './AvisoPendencia';
import { VersoesModal } from './VersoesModal';
import { WhatsappModal } from './WhatsappModal';

const botaoIcone =
  'alvo-toque flex h-8 w-8 items-center justify-center rounded-md text-bokka-ink-2 hover:bg-bokka-surface-3 disabled:opacity-50';

const prazo = (o: OrcamentoResumo): string => {
  if (o.status === 'RASCUNHO') return 'Ainda não enviado';
  if (o.situacao === 'VENCIDO') {
    const d = diasEntre(o.validade, hojeBrasilIso());
    return `Venceu há ${d} ${d === 1 ? 'dia' : 'dias'}`;
  }
  if (o.situacao === 'ENVIADO') {
    const d = diasEntre(hojeBrasilIso(), o.validade);
    return d === 0 ? 'Vence hoje' : `Vence em ${d} ${d === 1 ? 'dia' : 'dias'}`;
  }
  return o.enviadoEm ? `Enviado em ${formatDate(o.enviadoEm)}` : '';
};

interface Exclusao {
  id: string;
  revisao: number;
  numero: number;
}

export const OrcamentosAba = ({ pacienteId, pacienteAtivo }: { pacienteId: string; pacienteAtivo: boolean }) => {
  const navigate = useNavigate();
  const q = useOrcamentos(pacienteId);
  const novaM = useNovaVersaoOrcamento();
  const duplicarM = useDuplicarOrcamento();
  const excluirM = useExcluirOrcamento();
  const [versoes, setVersoes] = useState<number | null>(null);
  const [exclusao, setExclusao] = useState<Exclusao | null>(null);
  const [envio, setEnvio] = useState<string | null>(null);
  const pdf = useBaixarPdf();
  const reabrirM = useReabrirOrcamento();
  const travar = useTrava();
  const { hasPermissao } = useAuth();
  // Concluir a correção é a mesma operação de desfazer, que o servidor só aceita com o financeiro
  const pendenciaDe = (o: OrcamentoResumo) =>
    o.status === 'APROVANDO' ? 'aprovacao' : o.status === 'DESFAZENDO' && hasPermissao('AUDITORIA_FINANCEIRA') ? 'correcao' : null;
  const pacienteQ = usePaciente(pacienteId);
  const [respondendo, setRespondendo] = useState<string | null>(null);
  const respostaQ = useOrcamento(respondendo ?? undefined, true);
  const { concluir, concluindo } = useConcluirOperacao();

  const reabrir = async (id: string) => {
    try {
      await reabrirM.mutateAsync(id);
      bokkaToast.success('Orçamento reaberto.');
    } catch (err) {
      bokkaToast.error(mensagemDeErro(err, 'Não foi possível reabrir. Tente novamente.'));
      void q.refetch();
    }
  };

  const todos = q.data ?? [];
  // Uma linha por versão em vigor: a anterior sai da lista quando a seguinte deixa de ser rascunho
  const linhas = todos.filter(
    (o) => !todos.some((x) => x.numero === o.numero && x.versao > o.versao && x.status !== 'RASCUNHO'),
  );
  const aguardando = linhas.filter((o) => o.situacao === 'ENVIADO' && !o.sucessorId).length;
  const abrir = (id: string) => navigate(rotaOrcamento(pacienteId, id));

  const criar = async (acao: typeof novaM, id: string, aviso: string) => {
    try {
      const novo = await acao.mutateAsync(id);
      bokkaToast.success(aviso);
      abrir(novo.id);
    } catch (err) {
      bokkaToast.error(mensagemDeErro(err, 'Não foi possível concluir. Tente novamente.'));
      void q.refetch();
    }
  };

  const excluir = async () => {
    if (!exclusao) return;
    try {
      await excluirM.mutateAsync(exclusao);
      bokkaToast.success('Rascunho excluído.');
    } catch (err) {
      bokkaToast.error(mensagemDeErro(err, 'Não foi possível excluir o rascunho. Tente novamente.'));
      void q.refetch();
    } finally {
      setExclusao(null);
    }
  };

  const botaoNovo = pacienteAtivo && (
    <Button type="button" size="sm" icon={<Plus />} onClick={() => abrir('novo')}>
      Novo orçamento
    </Button>
  );

  return (
    <Card padded={false}>
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-3">
        <div>
          <h2 className="text-base font-semibold text-bokka-ink">Orçamentos</h2>
          {q.data && (
            <p className="mt-0.5 text-xs text-bokka-ink-3">
              {linhas.length} {linhas.length === 1 ? 'orçamento' : 'orçamentos'}
              {aguardando > 0 && ` · ${aguardando} aguardando resposta`}
              {!pacienteAtivo && ' · Paciente inativo: somente consulta'}
            </p>
          )}
        </div>
        {linhas.length > 0 && botaoNovo}
      </div>

      {linhas.map((o) => {
        const tipo = pendenciaDe(o);
        return (
          tipo && (
            <div key={o.id} className="px-5 pb-3">
              <AvisoPendencia numero={o.numero} tipo={tipo} concluindo={concluindo} onConcluir={() => void concluir(o.id, tipo)} />
            </div>
          )
        );
      })}

      {q.isLoading ? (
        <div className="space-y-2 px-5 pb-5" role="status" aria-label="Carregando os orçamentos">
          <Skeleton className="h-14 w-full" rounded="lg" />
          <Skeleton className="h-14 w-full" rounded="lg" />
        </div>
      ) : q.isError ? (
        <EmptyState
          compact
          icon={<FileText className="h-6 w-6" strokeWidth={1.75} />}
          title="Não foi possível carregar os orçamentos"
          description={mensagemDeErro(q.error, 'Tente novamente.')}
          action={
            <Button type="button" variant="secondary" onClick={() => void q.refetch()}>
              Tentar novamente
            </Button>
          }
        />
      ) : linhas.length === 0 ? (
        <EmptyState
          compact
          icon={<FileText className="h-6 w-6" strokeWidth={1.75} />}
          title="Nenhum orçamento registrado"
          description="Reúna os procedimentos, o desconto, as parcelas e a validade em um orçamento."
          action={botaoNovo || undefined}
        />
      ) : (
        <>
          <div aria-hidden="true" className="hidden gap-3 bg-bokka-surface-3 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-bokka-ink-3 md:grid md:grid-cols-[1.1fr_1.2fr_1fr_1.2fr_13rem]">
            <span>Orçamento</span>
            <span>Situação</span>
            <span className="pr-6 text-right">Valor</span>
            <span>Validade</span>
            <span className="text-right">Ações</span>
          </div>
          <ul className="divide-y divide-bokka-border">
            {linhas.map((o) => {
              const rascunho = o.status === 'RASCUNHO' && pacienteAtivo;
              const tipoPendente = pendenciaDe(o);
              return (
                <li key={o.id} className="grid grid-cols-2 items-center gap-3 px-5 py-3 md:grid-cols-[1.1fr_1.2fr_1fr_1.2fr_13rem]">
                  <div>
                    <p className="text-sm font-semibold text-bokka-ink">Nº {numeroOrcamento(o.numero)}</p>
                    <p className="text-xs text-bokka-ink-3">
                      {formatDate(o.createdAt)} · {o.quantidadeItens} {o.quantidadeItens === 1 ? 'item' : 'itens'}
                      {o.versao > 1 && ` · versão ${o.versao}`}
                    </p>
                  </div>
                  <div className="max-md:justify-self-end">
                    <Badge tone={SITUACAO[o.situacao].tom} dot>
                      {SITUACAO[o.situacao].rotulo}
                    </Badge>
                  </div>
                  <div className="md:pr-6 md:text-right">
                    <p className="text-sm font-semibold tabular-nums text-bokka-ink">{dinheiro(o.totalCentavos)}</p>
                    {o.totalConvenioCentavos > 0 && (
                      <p className="text-xs text-bokka-ink-3">+ {dinheiro(o.totalConvenioCentavos)} pelo convênio</p>
                    )}
                  </div>
                  <div className="max-md:text-right">
                    <p className="text-sm tabular-nums text-bokka-ink">{formatDate(o.validade)}</p>
                    <p className="text-xs text-bokka-ink-3">{prazo(o)}</p>
                  </div>
                  <div className="col-span-2 flex flex-wrap items-center justify-end gap-1 md:col-span-1">
                    {tipoPendente && (
                      <Button type="button" size="sm" variant="secondary" icon={<RotateCw />} loading={concluindo} onClick={() => void concluir(o.id, tipoPendente)}>
                        {tipoPendente === 'aprovacao' ? 'Concluir aprovação' : 'Concluir correção'}
                      </Button>
                    )}
                    <Button type="button" size="sm" variant={rascunho ? 'secondary' : 'ghost'} icon={rascunho ? <Pencil /> : <Eye />} onClick={() => abrir(o.id)}>
                      {rascunho ? 'Continuar' : 'Ver'}
                    </Button>
                    <button
                      type="button"
                      className={botaoIcone}
                      aria-label={`Baixar o PDF do orçamento ${numeroOrcamento(o.numero)}`}
                      title="Baixar PDF"
                      disabled={pdf.gerando !== null}
                      onClick={() => void pdf.baixar(o.id)}
                    >
                      <FileDown className="h-4 w-4" />
                    </button>
                    {pacienteAtivo && o.situacao === 'ENVIADO' && !o.sucessorId && (
                      <button
                        type="button"
                        className={botaoIcone}
                        aria-label={`Enviar o orçamento ${numeroOrcamento(o.numero)} pelo WhatsApp`}
                        title="Enviar pelo WhatsApp"
                        onClick={() => setEnvio(o.id)}
                      >
                        <MessageCircle className="h-4 w-4" />
                      </button>
                    )}
                    {(pacienteAtivo || o.versao > 1) && (
                      <Menu>
                        <MenuButton
                          aria-label={`Mais ações do orçamento ${numeroOrcamento(o.numero)}`}
                          className="alvo-toque flex h-8 w-8 items-center justify-center rounded-md text-bokka-ink-2 hover:bg-bokka-surface-3"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </MenuButton>
                        <MenuItems anchor="bottom end" className="z-30 w-56 rounded-xl border border-bokka-border bg-bokka-surface p-1.5 shadow-md focus:outline-none">
                          <Acoes
                            resumo={o}
                            onResponder={(d) => setRespondendo(d.id)}
                            onReabrir={(d) => void travar(() => reabrir(d.id))}
                            onNovaVersao={(d) => void travar(() => criar(novaM, d.id, 'Nova versão criada como rascunho.'))}
                            onDuplicar={(d) => void travar(() => criar(duplicarM, d.id, 'Orçamento duplicado como rascunho.'))}
                            onExcluir={(d) => setExclusao({ id: d.id, revisao: d.revisao, numero: d.numero })}
                            onVersoes={() => setVersoes(o.numero)}
                          />
                        </MenuItems>
                      </Menu>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {respondendo && respostaQ.data && respostaQ.isFetchedAfterMount && (
        <RespostaModal
          key={respondendo}
          orcamento={respostaQ.data}
          pacienteNome={pacienteQ.data?.nomeCompleto ?? 'Paciente'}
          onClose={() => setRespondendo(null)}
        />
      )}
      <WhatsappModal orcamentoId={envio} onClose={() => setEnvio(null)} />
      <VersoesModal open={versoes !== null} onClose={() => setVersoes(null)} pacienteId={pacienteId} numero={versoes} />
      <ConfirmModal
        open={!!exclusao}
        onClose={() => setExclusao(null)}
        onConfirm={() => void excluir()}
        loading={excluirM.isPending}
        title="Excluir rascunho"
        message={`Confirma a exclusão do rascunho nº ${exclusao ? numeroOrcamento(exclusao.numero) : ''}? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        danger
      />
    </Card>
  );
};

interface AcoesProps {
  resumo: OrcamentoResumo;
  onResponder: (o: Orcamento) => void;
  onReabrir: (o: Orcamento) => void;
  onNovaVersao: (o: Orcamento) => void;
  onDuplicar: (o: Orcamento) => void;
  onExcluir: (o: Orcamento) => void;
  onVersoes: () => void;
}

/** A lista não traz as ações: elas são lidas do orçamento quando o menu abre. */
const Acoes = ({ resumo, onResponder, onReabrir, onNovaVersao, onDuplicar, onExcluir, onVersoes }: AcoesProps) => {
  const q = useOrcamento(resumo.id);
  if (q.isLoading) return <p className="px-3 py-2 text-sm text-bokka-ink-3">Carregando...</p>;
  if (q.isError || !q.data) return <p className="px-3 py-2 text-sm text-bokka-danger-ink">Não foi possível carregar as ações.</p>;
  const o = q.data;
  const opcao = (Icone: LucideIcon, rotulo: string, aoClicar: () => void, perigo = false) => (
    <MenuItem key={rotulo}>
      <button
        type="button"
        onClick={aoClicar}
        className={cn(
          'flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium data-focus:bg-bokka-surface-3',
          perigo ? 'text-bokka-danger-ink' : 'text-bokka-ink-2',
        )}
      >
        <Icone className="h-4 w-4" strokeWidth={1.75} />
        {rotulo}
      </button>
    </MenuItem>
  );
  const itens = [
    (o.acoes.includes('APROVAR') || o.acoes.includes('RECUSAR')) &&
      opcao(ClipboardCheck, o.situacao === 'VENCIDO' ? 'Registrar resposta recebida no prazo' : 'Registrar resposta', () => onResponder(o)),
    o.acoes.includes('REABRIR') && opcao(RotateCcw, 'Reabrir', () => onReabrir(o)),
    o.acoes.includes('NOVA_VERSAO') && opcao(FilePlus2, 'Nova versão', () => onNovaVersao(o)),
    o.acoes.includes('DUPLICAR') && opcao(Copy, 'Duplicar', () => onDuplicar(o)),
    resumo.versao > 1 && opcao(History, 'Versões anteriores', onVersoes),
    o.acoes.includes('EXCLUIR') && opcao(Trash2, 'Excluir', () => onExcluir(o), true),
  ].filter(Boolean);
  return itens.length ? <>{itens}</> : <p className="px-3 py-2 text-sm text-bokka-ink-3">Nenhuma ação disponível.</p>;
};

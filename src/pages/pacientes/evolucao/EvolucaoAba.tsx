import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileDown, NotebookPen, Plus, RotateCw, TriangleAlert } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ConfirmModal } from '../../../components/ui/Modal';
import { Skeleton } from '../../../components/ui/Skeleton';
import { bokkaToast } from '../../../components/ui/Toast';
import { useAuth } from '../../../context/AuthContext';
import { ApiError, extractErrorMessage } from '../../../lib/api';
import {
  traduzirErroEvolucao,
  useContextoEvolucao,
  useEvolucoes,
  useExcluirEvolucao,
} from '../../../services/evolucaoService';
import type { RegistroEvolucao } from '../../../types';
import { AvisoSemDentista } from './AvisosEvolucao';
import { BaixarPdfModal } from './BaixarPdfModal';
import { ConsultasPendentes } from './ConsultasPendentes';
import { RegistroCartao } from './RegistroCartao';
import { RegistroModal } from './RegistroModal';

interface EvolucaoAbaProps {
  pacienteId: string;
  pacienteNome: string;
}

export const EvolucaoAba = ({ pacienteId, pacienteNome }: EvolucaoAbaProps) => {
  const { user } = useAuth();
  const contextoQ = useContextoEvolucao(pacienteId);
  const q = useEvolucoes(pacienteId);
  const [params, setParams] = useSearchParams();
  const [formulario, setFormulario] = useState<{ agendamentoId?: string; registro?: RegistroEvolucao } | null>(null);
  const [baixandoPdf, setBaixandoPdf] = useState(false);
  const excluirM = useExcluirEvolucao();
  // Guarda a versão que estava na tela ao pedir a exclusão
  const [excluindo, setExcluindo] = useState<RegistroEvolucao | null>(null);
  // Atalho da agenda: ?consulta={id} abre o formulário já vinculado
  const daAgenda = params.get('consulta');
  const aberto = formulario ?? (daAgenda ? { agendamentoId: daAgenda } : null);
  const contexto = contextoQ.data;
  const podeRegistrar = !!contexto?.podeRegistrar;

  const fechar = () => {
    setFormulario(null);
    if (daAgenda) setParams({ aba: 'evolucao' }, { replace: true });
  };

  const excluir = async () => {
    if (!excluindo) return;
    try {
      await excluirM.mutateAsync({ id: excluindo.id, versao: excluindo.versao });
      bokkaToast.success('Registro excluído.');
    } catch (e) {
      const erro = traduzirErroEvolucao(e);
      // Já excluído por outra pessoa ou em outra aba: o resultado é o pedido
      if (erro.tipo === 'excluido') bokkaToast.success('Registro excluído.');
      else bokkaToast.error(erro.mensagem);
    }
    setExcluindo(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-xl">
          <h2 className="text-lg font-semibold text-bokka-ink">Evolução</h2>
          <p className="text-sm text-bokka-ink-3">
            A evolução registrada aqui não substitui a assinatura no prontuário. Imprima o PDF para a assinatura do
            dentista.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Disponível a quem lê */}
          {!!q.data?.registros.length && (
            <Button variant="secondary" icon={<FileDown />} onClick={() => setBaixandoPdf(true)}>
              Baixar PDF
            </Button>
          )}
          {podeRegistrar && (
            <Button icon={<Plus />} onClick={() => setFormulario({})}>
              Registrar evolução
            </Button>
          )}
        </div>
      </div>

      {contexto && !contexto.podeRegistrar && !contexto.profissional && contexto.motivo && (
        <AvisoSemDentista motivo={contexto.motivo} proprietario={user?.role === 'PROPRIETARIO'} />
      )}
      {contextoQ.isError && !contexto && q.data && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-bokka-ink-2">
          Não foi possível carregar os dados para registrar.
          <Button variant="secondary" size="sm" onClick={() => void contextoQ.refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}

      {podeRegistrar && contexto.consultasSemEvolucao.length > 0 && (
        <ConsultasPendentes
          consultas={contexto.consultasSemEvolucao}
          onRegistrar={(agendamentoId) => setFormulario({ agendamentoId })}
        />
      )}

      {q.data ? (
        q.data.registros.length === 0 ? (
          <div className="rounded-2xl border border-bokka-border bg-bokka-surface">
            <EmptyState
              icon={<NotebookPen className="h-6 w-6" strokeWidth={1.75} />}
              title="Nenhuma evolução registrada"
              description={
                podeRegistrar ? 'Registre o que foi feito em cada atendimento, as faltas e as intercorrências.' : undefined
              }
            />
          </div>
        ) : (
          <>
            <ol className="space-y-4" aria-label="Registros, do mais recente para o mais antigo">
              {q.data.registros.map((r) => (
                <li key={r.id}>
                  <RegistroCartao
                    registro={r}
                    onEditar={() => setFormulario({ registro: r })}
                    onExcluir={() => setExcluindo(r)}
                  />
                </li>
              ))}
            </ol>
            {q.isFetchNextPageError && (
              <p role="alert" className="text-center text-sm text-bokka-danger-ink">
                Não foi possível carregar mais registros. Tente novamente.
              </p>
            )}
            {q.hasNextPage && (
              <div className="flex justify-center">
                <Button variant="secondary" loading={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
                  Carregar mais registros
                </Button>
              </div>
            )}
          </>
        )
      ) : q.isError ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-bokka-border bg-bokka-surface px-6 py-12 text-center">
          <TriangleAlert className="h-7 w-7 text-bokka-danger-ink" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-sm font-semibold text-bokka-ink">Não foi possível carregar a evolução.</p>
          <p className="text-sm text-bokka-ink-3">
            {q.error instanceof ApiError && q.error.status === 0
              ? 'Verifique a conexão e tente novamente.'
              : extractErrorMessage(q.error)}
          </p>
          <Button variant="secondary" icon={<RotateCw />} onClick={() => void q.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <div role="status" aria-label="Carregando a evolução" className="space-y-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 w-full" rounded="xl" />
          ))}
        </div>
      )}

      {aberto && (
        <RegistroModal
          pacienteId={pacienteId}
          pacienteNome={pacienteNome}
          agendamentoId={aberto.agendamentoId}
          registro={aberto.registro}
          onFechar={fechar}
        />
      )}

      {baixandoPdf && (
        <BaixarPdfModal pacienteId={pacienteId} pacienteNome={pacienteNome} onFechar={() => setBaixandoPdf(false)} />
      )}

      <ConfirmModal
        open={!!excluindo}
        onClose={() => !excluirM.isPending && setExcluindo(null)}
        onConfirm={() => void excluir()}
        title="Excluir registro"
        message="Excluir este registro? O texto será apagado, e esta ação não poderá ser desfeita."
        confirmLabel="Excluir"
        danger
        loading={excluirM.isPending}
      />
    </div>
  );
};

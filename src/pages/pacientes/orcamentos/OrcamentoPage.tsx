import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ChevronRight, FileText } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Skeleton } from '../../../components/ui/Skeleton';
import { ApiError } from '../../../lib/api';
import { hojeBrasilIso } from '../../../lib/fusoBrasil';
import { somarDias } from '../../../lib/produtividade';
import { useDadosClinica } from '../../../services/dadosClinicaService';
import { orcamentoKeys, useConfiguracaoOrcamento, useOrcamento } from '../../../services/orcamentoService';
import { usePaciente } from '../../../services/pacienteService';
import type { TipoPaciente } from '../../../types';
import { mensagemDeErro, numeroOrcamento, rotaAbaOrcamentos, rotaOrcamento, SITUACAO } from './comum';
import { estadoDe, estadoNovo } from './estadoEditor';
import { OrcamentoDetalhe } from './OrcamentoDetalhe';
import { OrcamentoEditor } from './OrcamentoEditor';
import { WhatsappModal } from './WhatsappModal';

const TIPO: Record<TipoPaciente, string> = { PARTICULAR: 'Particular', CONVENIO: 'Convênio', MISTO: 'Misto' };

export const OrcamentoPage = () => {
  const { id: pacienteId = '', orcamentoId = '' } = useParams<{ id: string; orcamentoId: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const novo = orcamentoId === 'novo';
  // O rascunho criado nesta tela troca de endereço sem remontar o editor
  const [criadoAqui, setCriadoAqui] = useState<string | null>(null);
  const [rodada, setRodada] = useState(0);
  const chave = `${orcamentoId === criadoAqui ? 'novo' : orcamentoId}-${rodada}`;

  // Aberto logo depois de enviar ou pelo botão do detalhe
  const [envio, setEnvio] = useState<string | null>(null);

  const pacienteQ = usePaciente(pacienteId);
  const q = useOrcamento(novo ? undefined : orcamentoId, true);
  const configQ = useConfiguracaoOrcamento();
  // Orçamento novo: CNPJ começa visível e CPF oculto; sem a leitura, oculto
  const clinicaQ = useDadosClinica(novo, { semDerrubarPagina: true });
  const paciente = pacienteQ.data;
  const orcamento = novo ? null : (q.data ?? null);

  // O rascunho criado aqui já está na tela; os demais esperam a leitura nova
  const lendo = !novo && orcamentoId !== criadoAqui && !q.isFetchedAfterMount;

  // Depois de aberto, uma releitura que falha não troca a página pela tela de erro: perderia o que foi digitado
  const [aberto, setAberto] = useState<string | null>(null);
  if (!novo && !lendo && q.isSuccess && orcamento && aberto !== orcamentoId) setAberto(orcamentoId!);

  if (pacienteQ.isLoading || lendo || (novo && (configQ.isLoading || clinicaQ.isLoading))) {
    return (
      <div className="space-y-6" role="status" aria-label="Carregando o orçamento">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" rounded="xl" />
        <Skeleton className="h-40 w-full" rounded="xl" />
      </div>
    );
  }

  const erro = (!paciente ? pacienteQ.error : null) ?? (!novo && aberto !== orcamentoId ? q.error : null);
  if (erro && !(erro instanceof ApiError && erro.status === 404)) {
    return (
      <EmptyState
        icon={<FileText className="h-6 w-6" strokeWidth={1.75} />}
        title="Não foi possível carregar o orçamento"
        description={mensagemDeErro(erro, 'Tente novamente.')}
        action={
          <Button variant="secondary" onClick={() => void Promise.all([pacienteQ.refetch(), novo ? null : q.refetch()])}>
            Tentar novamente
          </Button>
        }
      />
    );
  }

  const falhou = !paciente || (!novo && (!orcamento || orcamento.pacienteId !== pacienteId));
  if (falhou || (novo && !paciente.ativo)) {
    return (
      <EmptyState
        icon={<FileText className="h-6 w-6" strokeWidth={1.75} />}
        title={falhou ? 'Orçamento não encontrado' : 'Paciente inativo'}
        description={
          falhou
            ? mensagemDeErro(q.error ?? pacienteQ.error, 'Este orçamento não existe ou foi removido.')
            : 'Não é possível criar orçamento para paciente inativo.'
        }
        action={
          <Button variant="secondary" icon={<ArrowLeft />} onClick={() => navigate(rotaAbaOrcamentos(pacienteId))}>
            Voltar para o paciente
          </Button>
        }
      />
    );
  }

  const editavel = orcamento ? orcamento.acoes.includes('EDITAR') : true;
  const titulo = orcamento ? `Orçamento nº ${numeroOrcamento(orcamento.numero)}` : 'Novo orçamento';
  const validadePadrao = configQ.data?.validadeDias ?? 30;

  return (
    <div className="space-y-5">
      <nav aria-label="Caminho" className="flex flex-wrap items-center gap-2 text-sm text-bokka-ink-3">
        <Link to="/pacientes" className="inline-flex items-center gap-1 font-medium hover:text-bokka-primary-text">
          <ArrowLeft className="h-4 w-4" /> Pacientes
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link to={rotaAbaOrcamentos(pacienteId)} className="font-medium hover:text-bokka-primary-text">
          {paciente.nomeCompleto}
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="font-semibold text-bokka-ink">{titulo}</span>
      </nav>
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-bokka-ink">{titulo}</h1>
          <Badge tone={SITUACAO[orcamento?.situacao ?? 'RASCUNHO'].tom} dot>
            {SITUACAO[orcamento?.situacao ?? 'RASCUNHO'].rotulo}
          </Badge>
          {orcamento && orcamento.versao > 1 && <Badge>Versão {orcamento.versao}</Badge>}
        </div>
        <p className="mt-1 text-sm text-bokka-ink-3">
          {paciente.nomeCompleto} · {TIPO[paciente.tipoPaciente]}
          {!paciente.ativo && ' · Paciente inativo: somente consulta'}
        </p>
      </div>

      {editavel ? (
        <OrcamentoEditor
          key={chave}
          paciente={paciente}
          orcamento={orcamento}
          inicial={
            orcamento
              ? estadoDe(orcamento)
              : estadoNovo(
                  somarDias(hojeBrasilIso(), validadePadrao),
                  configQ.data?.observacaoPadrao ?? '',
                  clinicaQ.data?.tipoPessoa === 'PJ',
                )
          }
          validadePadrao={validadePadrao}
          onEnviado={(o) => setEnvio(o.id)}
          onCriado={(o) => {
            setCriadoAqui(o.id);
            navigate(rotaOrcamento(pacienteId, o.id), { replace: true });
          }}
          onRecarregar={() => {
            void qc
              .refetchQueries({ queryKey: orcamentoKeys.detalhe(orcamentoId), exact: true })
              .then(() => setRodada((r) => r + 1));
          }}
        />
      ) : (
        orcamento && <OrcamentoDetalhe orcamento={orcamento} pacienteNome={paciente.nomeCompleto} onWhatsapp={() => setEnvio(orcamento.id)} />
      )}
      <WhatsappModal orcamentoId={envio} onClose={() => setEnvio(null)} />
    </div>
  );
};

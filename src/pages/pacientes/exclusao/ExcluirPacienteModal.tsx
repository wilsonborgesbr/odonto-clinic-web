import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { DialogTitle } from '@headlessui/react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, FileDown } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Field';
import { Modal } from '../../../components/ui/Modal';
import { Skeleton } from '../../../components/ui/Skeleton';
import { bokkaToast } from '../../../components/ui/Toast';
import { useTermoClinica } from '../../../hooks/useTermoClinica';
import { ApiError } from '../../../lib/api';
import { somarReais } from '../../../lib/dinheiro';
import { formatCurrency, formatDate } from '../../../lib/utils';
import { useExcluirPaciente, useResumoExclusaoPaciente } from '../../../services/pacienteService';
import type { ExclusaoPacienteResposta, ResumoExclusaoPaciente } from '../../../types';
import { useBaixarEvolucaoPdf } from '../evolucao/useBaixarEvolucaoPdf';

/** Acima disso o servidor pede um período menor para o PDF. */
const LIMITE_PDF = 500;

interface ExcluirPacienteModalProps {
  paciente: { id: string; nomeCompleto: string };
  /** Chamado depois da animação de saída: quem abriu desmonta a janela. */
  onFechada: () => void;
}

/** Mesma comparação do servidor: ignora maiúsculas, acentos e espaços repetidos. */
const normalizarNome = (nome: string): string =>
  nome.normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('pt-BR');

const contar = (n: number, um: string, varios: string): string => `${n} ${n === 1 ? um : varios}`;

const listar = (itens: string[]): string =>
  itens.length < 2 ? (itens[0] ?? '') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;

const itensApagados = (c: ResumoExclusaoPaciente): string[] => {
  const itens: [number, string, string][] = [
    [c.consultas, 'consulta', 'consultas'],
    [c.evolucoes, 'registro de evolução', 'registros de evolução'],
    [c.anamneses, 'anamnese', 'anamneses'],
    [c.odontogramas, 'odontograma', 'odontogramas'],
    [c.documentos, 'documento', 'documentos'],
    [c.orcamentos, 'orçamento', 'orçamentos'],
    [c.procedimentos, 'procedimento', 'procedimentos'],
  ];
  const textos = itens.filter(([n]) => n > 0).map(([n, um, varios]) => contar(n, um, varios));
  return c.foto ? [...textos, 'foto'] : textos;
};

const frasesFinanceiras = (r: ResumoExclusaoPaciente): string[] => {
  const frases: string[] = [];
  if (r.recebido > 0) {
    frases.push(
      `Os ${formatCurrency(r.recebido)} já recebidos continuarão no total de cada dia do caixa e dos relatórios, sem a identificação do paciente.`,
      'Nos relatórios por dentista, eles continuarão atribuídos ao respectivo dentista. Os que não tiverem dentista seguirão como "Sem dentista vinculado".',
    );
  }
  const aReceber = [
    r.aReceberPaciente > 0 && `${formatCurrency(r.aReceberPaciente)} a receber do paciente`,
    r.aReceberConvenio > 0 && `${formatCurrency(r.aReceberConvenio)} a receber do convênio`,
  ].filter((t): t is string => !!t);
  if (aReceber.length > 0) frases.push(`${listar(aReceber)} serão apagados.`);
  const abertas = r.cobrancasAbertas.length;
  if (abertas > 0 && !r.asaasDesconectado) {
    frases.push(
      abertas === 1
        ? '1 cobrança em aberto no Asaas será cancelada.'
        : `${abertas} cobranças em aberto no Asaas serão canceladas.`,
    );
  }
  return frases.length > 0 ? ['o histórico financeiro deste paciente será apagado.', ...frases] : [];
};

const frasesDeComissao = (r: ResumoExclusaoPaciente): string[] => {
  const emAberto = somarReais(r.comissoesEmAberto.map((c) => c.valor));
  const frases: string[] = [];
  if (r.comissoesFechadas) {
    frases.push('as comissões já fechadas manterão o valor, sem a identificação do paciente.');
  }
  if (emAberto > 0) {
    frases.push(
      `${formatCurrency(emAberto)} em comissões ainda não fechadas deixarão de existir. Se necessário, faça o fechamento antes de excluir.`,
    );
  }
  return frases;
};

const mensagemDeSucesso = (r: ExclusaoPacienteResposta): string => {
  if (r.pendencias.includes('GOOGLE')) {
    return 'Paciente excluído. O Bokka vai retirar os eventos do Google Agenda. Se não conseguir, um aviso aparecerá em Pacientes.';
  }
  return r.situacao === 'EM_ANDAMENTO'
    ? 'Paciente excluído. A exclusão será concluída automaticamente.'
    : 'Paciente excluído definitivamente.';
};

const mensagemDoErro = (erro: unknown): string => {
  if (!(erro instanceof ApiError)) return 'Não foi possível excluir o paciente. Tente novamente.';
  if (erro.payload?.codigo === 'RESUMO_DESATUALIZADO') {
    return 'Os dados do paciente mudaram. Confira o resumo e confirme novamente.';
  }
  if (erro.status === 403) return 'Você não tem permissão para excluir pacientes.';
  // Resposta perdida ou falha do servidor sem código: o pedido pode ter sido aceito
  if (!erro.payload?.codigo && (erro.status === 0 || erro.status >= 500)) {
    return 'Não foi possível confirmar a exclusão. Confira a lista de pacientes antes de tentar novamente.';
  }
  return erro.friendlyMessage();
};

const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <p className="text-sm leading-relaxed text-bokka-ink-2">
    <strong className="font-semibold text-bokka-ink">{titulo}:</strong> {children}
  </p>
);

export const ExcluirPacienteModal = ({ paciente, onFechada }: ExcluirPacienteModalProps) => {
  const termo = useTermoClinica();
  const qc = useQueryClient();
  const pdf = useBaixarEvolucaoPdf(paciente.id);
  const [aberto, setAberto] = useState(true);
  const excluirM = useExcluirPaciente();
  const resumoQ = useResumoExclusaoPaciente(paciente.id, aberto);
  // Enquanto relê, o resumo antigo não vale para confirmar
  const resumo = resumoQ.isFetching ? undefined : resumoQ.data;
  const erroResumo =
    resumoQ.isError && !resumoQ.isFetching
      ? resumoQ.error instanceof ApiError
        ? resumoQ.error.status === 403
          ? 'Você não tem permissão para excluir pacientes.'
          : resumoQ.error.friendlyMessage()
        : 'Não foi possível carregar o que será apagado.'
      : null;
  const [erro, setErro] = useState<string | null>(null);
  const excluindo = excluirM.isPending;
  const nomeDoPaciente = resumo?.nome ?? paciente.nomeCompleto;
  const fechar = () => {
    if (!excluindo) setAberto(false);
  };

  // O que foi digitado e marcado vale só para o resumo visto: se ele mudar, a confirmação recomeça
  const [confirmacao, setConfirmacao] = useState({ versao: '', nome: '', porFora: false });
  const vigente = confirmacao.versao === resumo?.versaoResumo;
  const nome = vigente ? confirmacao.nome : '';
  const porFora = vigente && confirmacao.porFora;
  const preencher = (dados: { nome?: string; porFora?: boolean }) =>
    setConfirmacao({ versao: resumo?.versaoResumo ?? '', nome, porFora, ...dados });

  const semConexao = resumo?.asaasDesconectado ? resumo.cobrancasAbertas : [];
  const liberado =
    !!resumo &&
    !erroResumo &&
    resumo.impedimentos.length === 0 &&
    normalizarNome(nome) === normalizarNome(resumo.nome) &&
    (semConexao.length === 0 || porFora);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!liberado || excluindo || !resumo) return;
    // Sem rede nada é enviado: o React Query pausaria o envio e o faria sozinho quando a rede voltasse
    if (!navigator.onLine) {
      setErro('Sem conexão com a internet. Tente novamente quando a conexão voltar.');
      return;
    }
    setErro(null);
    try {
      const r = await excluirM.mutateAsync({
        id: paciente.id,
        dados: { nomeDigitado: nome, versaoResumo: resumo.versaoResumo, cobrancasCanceladasPorFora: porFora },
      });
      setAberto(false);
      bokkaToast.success(mensagemDeSucesso(r));
    } catch (err) {
      setErro(mensagemDoErro(err));
      if (err instanceof ApiError && err.status !== 403 && err.payload?.codigo !== 'NOME_NAO_CONFERE') {
        void resumoQ.refetch();
      }
    }
  };

  // Depois de excluir: descarta o que havia em memória e relê agenda, financeiro, comissões e relatórios
  const aoSair = () => {
    if (excluirM.isSuccess) {
      qc.removeQueries({ type: 'inactive' });
      void qc.invalidateQueries();
    }
    onFechada();
  };

  const apagados = resumo ? itensApagados(resumo) : [];
  const financeiro = resumo ? frasesFinanceiras(resumo) : [];
  const comissoes = resumo ? frasesDeComissao(resumo) : [];
  const futuras = resumo?.consultasFuturas ?? 0;
  const notas = resumo?.notasAutorizadas ?? [];

  return (
    <Modal
      open={aberto}
      onClose={fechar}
      afterLeave={aoSair}
      size="lg"
      // tabIndex 0, e não -1: o Headless UI só dá o foco inicial a quem está na ordem do Tab
      header={
        <DialogTitle
          as="h2"
          tabIndex={0}
          data-autofocus
          className="text-lg font-semibold text-bokka-ink outline-none!"
        >
          Excluir paciente definitivamente
        </DialogTitle>
      }
      footerClassName="max-sm:flex-col-reverse max-sm:items-stretch"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={fechar} disabled={excluindo}>
            Cancelar
          </Button>
          <Button type="submit" form="form-excluir-paciente" variant="danger" loading={excluindo} disabled={!liberado}>
            Excluir definitivamente
          </Button>
        </>
      }
    >
      <form id="form-excluir-paciente" onSubmit={(e) => void enviar(e)} className="space-y-4" noValidate>
        <div className="flex items-start gap-2.5 rounded-lg border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2.5 text-sm text-bokka-danger-ink">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="min-w-0 break-words">
            A ficha e todo o histórico de <strong className="font-semibold">{nomeDoPaciente}</strong>
            {resumo?.dataNascimento && ` (nascimento em ${formatDate(resumo.dataNascimento)})`} serão apagados do
            Bokka. Esta ação não pode ser desfeita.
          </span>
        </div>

        {erroResumo ? (
          <div role="alert" className="space-y-2 text-sm text-bokka-danger-ink">
            <p>{erroResumo}</p>
            <Button type="button" variant="secondary" size="sm" onClick={() => void resumoQ.refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : !resumo ? (
          <div className="space-y-2" role="status" aria-label="Carregando o que será apagado">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : (
          <>
            {resumo.impedimentos.map((i) => (
              <p
                key={i.codigo}
                role="alert"
                className="rounded-lg bg-bokka-warning-soft px-3 py-2.5 text-sm text-bokka-warning-ink"
              >
                {i.mensagem}
              </p>
            ))}

            {futuras > 0 && (
              <Secao titulo="Consultas futuras">
                este paciente tem {contar(futuras, 'consulta futura', 'consultas futuras')}.{' '}
                {futuras === 1
                  ? `Ela será retirada da agenda${resumo.eventosGoogle > 0 ? ' e do Google Agenda' : ''}, e o horário ficará livre.`
                  : `Elas serão retiradas da agenda${resumo.eventosGoogle > 0 ? ' e do Google Agenda' : ''}, e os horários ficarão livres.`}
              </Secao>
            )}

            {apagados.length > 0 && <Secao titulo="Será apagado">{apagados.join(' · ')}</Secao>}

            {financeiro.length > 0 && <Secao titulo="Financeiro">{financeiro.join(' ')}</Secao>}

            {resumo.creditoCartaoACair > 0 && (
              <Secao titulo="Cartão">
                há {formatCurrency(resumo.creditoCartaoACair)} no cartão ainda a cair. Recomenda-se aguardar, pois depois da exclusão um estorno ou uma
                contestação não gera aviso no Bokka.
              </Secao>
            )}

            {comissoes.length > 0 && <Secao titulo="Comissões">{comissoes.join(' ')}</Secao>}

            {notas.length > 0 && (
              <Secao titulo="Notas fiscais">
                {notas.length === 1
                  ? `a nota ${notas[0]} continuará válida na prefeitura e no Asaas.`
                  : `as notas ${listar(notas)} continuarão válidas na prefeitura e no Asaas.`}
              </Secao>
            )}

            {resumo.documentosExternos > 0 && (
              <p className="text-sm text-bokka-ink-2">Os arquivos hospedados fora do Bokka não serão apagados.</p>
            )}
          </>
        )}

        <Secao titulo="Prazo legal">
          a Lei nº 13.787/2018 prevê a guarda do prontuário por, no mínimo, 20 anos a partir do último registro. A
          exclusão antes desse prazo é de responsabilidade {termo.doTermo}.
        </Secao>

        {resumo && resumo.evolucoes > 0 && (
          <div className="space-y-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={<FileDown />}
              loading={pdf.gerando}
              disabled={excluindo}
              onClick={() => void pdf.baixar({ de: '', ate: '' })}
            >
              Baixar PDF da evolução
            </Button>
            {pdf.erro && (
              <p role="alert" className="text-xs font-medium text-bokka-danger-ink">
                {pdf.erro}
              </p>
            )}
            <p className="text-xs text-bokka-ink-3">
              O PDF reúne somente a evolução clínica.
              {resumo.evolucoes > LIMITE_PDF && ' Há muitos registros: baixe por período na aba Evolução.'}
            </p>
          </div>
        )}

        {semConexao.length > 0 && (
          <div className="space-y-2 rounded-lg border border-bokka-border p-3">
            <p className="text-sm text-bokka-ink-2">
              {termo.ATermo} não está conectad{termo.consultorio ? 'o' : 'a'} ao Asaas. Cancele no painel do Asaas:
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-bokka-ink-2">
              {semConexao.map((c, i) => (
                <li key={i}>
                  {formatCurrency(c.valor)}, vencimento em {formatDate(c.vencimento)}
                </li>
              ))}
            </ul>
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-bokka-ink">
              <input
                type="checkbox"
                checked={porFora}
                onChange={(e) => preencher({ porFora: e.target.checked })}
                className="mt-0.5 h-4 w-4 shrink-0 accent-bokka-danger"
              />
              <span>Confirmo que estas cobranças foram canceladas no painel do Asaas.</span>
            </label>
          </div>
        )}

        {erro && (
          <div
            role="alert"
            className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink"
          >
            {erro}
          </div>
        )}

        <Input
          label="Para confirmar, digite o nome completo do paciente"
          value={nome}
          onChange={(e) => preencher({ nome: e.target.value })}
          autoComplete="off"
          spellCheck={false}
          disabled={!resumo || excluindo}
        />
      </form>
    </Modal>
  );
};

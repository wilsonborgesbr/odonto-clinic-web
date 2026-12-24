import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, FileText, Info, RefreshCw, ShieldAlert, UserPen } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CurrencyInput, Textarea } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';
import { bokkaToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { ehForaDoPlano } from '../../lib/assinatura';
import {
  ORIGEM_NOTA_FISCAL,
  erroDeCadastro,
  juntarCampos,
  notaAtiva,
  tomadorDoPaciente,
} from '../../lib/notaFiscalAsaas';
import { formatCurrency, formatDate, formatDescricaoFinanceira, hojeIso } from '../../lib/utils';
import { assinaturaKeys } from '../../services/assinaturaService';
import {
  useEmitirNotaFiscal,
  useNotasDaConta,
  useTomadorNotaFiscal,
} from '../../services/notaFiscalAsaasService';
import type { ContaReceber, NotaFiscalDTO, NotasDaContaDTO } from '../../types';
import { NotaFiscalDetalhe } from './NotaFiscalDetalhe';
import { useTermoClinica } from '../../hooks/useTermoClinica';

/** O que a nota usa da conta a receber (na ficha, montada a partir da lista do paciente). */
export type ContaParaNota = Pick<ContaReceber, 'id' | 'pacienteId' | 'descricao'>;

interface ErroEmissao {
  texto: string;
  campo: 'valor' | 'descricao' | null;
  cadastro: boolean;
}

/** Sem o "erro is ApiError" do ehForaDoPlano: o resto da função continua sabendo que é ApiError. */
const foraDoPlano = (err: unknown): boolean => ehForaDoPlano(err);

const erroDaEmissao = (err: unknown): ErroEmissao => {
  if (!(err instanceof ApiError)) return { texto: 'Não foi possível emitir a nota. Tente novamente.', campo: null, cadastro: false };
  if (err.tempoEsgotado) {
    return {
      texto: 'Tempo de resposta excedido no Asaas. A nota pode ter sido enviada: atualize a situação em instantes antes de emitir novamente.',
      campo: null,
      cadastro: false,
    };
  }
  if (foraDoPlano(err)) {
    return { texto: 'A emissão de notas fiscais faz parte dos planos Pro e Master.', campo: null, cadastro: false };
  }
  if (err.status === 403) return { texto: 'Você não tem permissão para emitir notas fiscais.', campo: null, cadastro: false };
  if (err.status === 404) return { texto: 'A conta a receber não foi encontrada. Ela pode ter sido excluída.', campo: null, cadastro: false };
  const campos = err.fieldErrors();
  if (campos.valor) return { texto: campos.valor, campo: 'valor', cadastro: false };
  if (campos.descricao) return { texto: campos.descricao, campo: 'descricao', cadastro: false };
  const texto = Object.values(campos)[0] ?? err.friendlyMessage();
  return { texto, campo: null, cadastro: err.status === 400 && erroDeCadastro(texto) };
};

const textoDaCarga = (err: unknown): string => {
  if (ehForaDoPlano(err)) return 'A emissão de notas fiscais faz parte dos planos Pro e Master.';
  if (err instanceof ApiError && err.status === 403) return 'Você não tem permissão para emitir notas fiscais.';
  if (err instanceof ApiError && err.status === 404) return 'A conta a receber não foi encontrada. Ela pode ter sido excluída.';
  if (err instanceof ApiError) return err.friendlyMessage();
  return 'Não foi possível carregar as notas fiscais desta conta.';
};

interface AtalhoCadastroProps {
  pacienteId: string | null | undefined;
  onCorrigirCadastro?: () => void;
}

const AtalhoCadastro = ({ pacienteId, onCorrigirCadastro }: AtalhoCadastroProps) =>
  onCorrigirCadastro ? (
    <button
      type="button"
      onClick={onCorrigirCadastro}
      className="mt-1 inline-flex items-center gap-1 font-semibold underline underline-offset-2"
    >
      <UserPen className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      Corrigir o cadastro
    </button>
  ) : pacienteId ? (
    <Link to={`/pacientes/${pacienteId}`} className="mt-1 inline-block font-semibold underline underline-offset-2">
      Abrir cadastro do paciente
    </Link>
  ) : null;

interface NotaFiscalConteudoProps {
  conta: ContaParaNota | null;
  nomePaciente: string;
  /** Na ficha do paciente: abre a edição do cadastro ali mesmo, em vez do link para a ficha. */
  onCorrigirCadastro?: () => void;
}

/**
 * NFS-e de uma conta a receber: a nota que já existe (situação, documentos e ações) ou a prévia da próxima, com o
 * tomador, o valor (até o recebido), a origem, a descrição e a competência. A emissão é manual, por botão.
 */
export const NotaFiscalConteudo = ({ conta, nomePaciente, onCorrigirCadastro }: NotaFiscalConteudoProps) => {
  const contaId = conta?.id ?? null;
  const notasQ = useNotasDaConta(contaId);
  const d = notasQ.data;

  if (!contaId) return null;
  if (notasQ.isLoading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Carregando a nota fiscal">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  if (notasQ.isError || !d) {
    return (
      <div role="alert" className="rounded-xl border border-bokka-danger/20 bg-bokka-danger-soft p-4 text-sm text-bokka-danger-ink space-y-2">
        <p className="text-pretty">{textoDaCarga(notasQ.error)}</p>
        <Button size="sm" variant="secondary" icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />} onClick={() => void notasQ.refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  const ativa = d.notas.find(notaAtiva);
  // Sem nota valendo, a última com erro vai para o topo da prévia (o motivo orienta a nova emissão), e não se repete abaixo
  const ultimaComErro = !ativa && d.notas[0]?.status === 'ERRO' ? d.notas[0] : undefined;
  const anteriores = d.notas.filter((n) => n !== ativa && n !== ultimaComErro);
  const reler = () => void notasQ.refetch();

  return (
    <div className="space-y-4">
      {ativa ? (
        // key: trocar de conta (ou de parcela, na ficha) não pode levar a confirmação de cancelamento para outra nota
        <NotaFiscalDetalhe key={ativa.id} nota={ativa} onReler={reler} />
      ) : (
        <PreviaNotaFiscal
          // Remonta a prévia quando a conta muda (valor e descrição voltam ao padrão)
          key={contaId}
          dados={d}
          ultimaComErro={ultimaComErro}
          pacienteId={conta?.pacienteId}
          nomePaciente={nomePaciente}
          onReler={reler}
          onCorrigirCadastro={onCorrigirCadastro}
        />
      )}
      {anteriores.length > 0 && (
        <details className="group rounded-xl border border-bokka-border">
          <summary className="cursor-pointer select-none px-3 py-2 text-sm font-semibold text-bokka-ink-2 hover:text-bokka-ink">
            {anteriores.length === 1 ? 'Nota anterior' : `Notas anteriores (${anteriores.length})`}
          </summary>
          <div className="space-y-2 px-3 pb-3">
            {anteriores.map((n) => (
              <NotaFiscalDetalhe key={n.id} nota={n} onReler={reler} compacto />
            ))}
          </div>
        </details>
      )}
    </div>
  );
};

interface PreviaNotaFiscalProps {
  dados: NotasDaContaDTO;
  ultimaComErro: NotaFiscalDTO | undefined;
  pacienteId: string | null | undefined;
  nomePaciente: string;
  onReler: () => void;
  onCorrigirCadastro?: () => void;
}

const PreviaNotaFiscal = ({ dados: d, ultimaComErro, pacienteId, nomePaciente, onReler, onCorrigirCadastro }: PreviaNotaFiscalProps) => {
  const termo = useTermoClinica();
  const qc = useQueryClient();
  const { user } = useAuth();
  const ehDono = user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO';
  const emitirM = useEmitirNotaFiscal();
  const pacienteQ = useTomadorNotaFiscal(pacienteId);
  const [valor, setValor] = useState<number | undefined>(d.valorRecebido);
  // Começa com a descrição padrão da clínica, que vem com as notas da conta
  const [descricao, setDescricao] = useState(d.descricaoPadrao);
  const [erro, setErro] = useState<ErroEmissao | null>(null);
  const enviandoRef = useRef(false);

  // O recebido mudou com a janela aberta (pagamento ou estorno): o valor acompanha, sem passar do teto
  useEffect(() => {
    setValor((v) => (v == null || v > d.valorRecebido ? d.valorRecebido : v));
  }, [d.valorRecebido]);

  const tomador = pacienteQ.data ? tomadorDoPaciente(pacienteQ.data) : null;
  const cadastroIncompleto = !!tomador && (!tomador.cpfValido || tomador.faltaEndereco.length > 0 || !tomador.nome);
  const acimaDoTeto = valor != null && valor > d.valorRecebido + 0.004;
  const semValor = valor == null || valor <= 0;
  const naoApta = d.aptaParaEmitir === false;
  const bloqueada = !!d.bloqueio || naoApta;

  const emitir = async () => {
    if (enviandoRef.current || bloqueada || acimaDoTeto || semValor) return;
    enviandoRef.current = true;
    setErro(null);
    try {
      const texto = descricao.trim();
      const nota = await emitirM.mutateAsync({
        contaReceberId: d.contaReceberId,
        valor,
        // Em branco ou igual ao padrão: o backend usa a descrição padrão da clínica
        descricao: texto && texto !== d.descricaoPadrao ? texto : undefined,
      });
      bokkaToast.success(
        nota.status === 'AUTORIZADA' ? 'Nota fiscal autorizada.' : 'Nota fiscal enviada. A prefeitura ainda vai processá-la.',
      );
    } catch (err) {
      setErro(erroDaEmissao(err));
      // 409 (emissão em andamento, conta contestada), queda ou demora: a nota pode existir, então relê a conta
      if (err instanceof ApiError && (err.status === 409 || err.status === 0 || err.status >= 500)) onReler();
      if (ehForaDoPlano(err)) void qc.invalidateQueries({ queryKey: assinaturaKeys.resumo() });
    } finally {
      enviandoRef.current = false;
    }
  };

  const origem = d.origem ? ORIGEM_NOTA_FISCAL[d.origem] : null;

  return (
    <div className="space-y-4 text-sm">
      {ultimaComErro && (
        <NotaFiscalDetalhe key={ultimaComErro.id} nota={ultimaComErro} onReler={onReler} compacto />
      )}

      {d.bloqueio && (
        <div role="alert" className="rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft p-3 flex gap-2 text-bokka-warning-ink">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <p className="text-pretty">{d.bloqueio}</p>
        </div>
      )}

      {!d.bloqueio && d.avisoEmissao && (
        <div
          role={naoApta ? 'alert' : undefined}
          className={
            naoApta
              ? 'rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft p-3 flex gap-2 text-bokka-warning-ink'
              : 'rounded-xl border border-bokka-info/30 bg-bokka-info-soft p-3 flex gap-2 text-bokka-info-ink'
          }
        >
          {naoApta ? (
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Info className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          )}
          <div>
            <p className="text-pretty">
              {naoApta && ehDono
                ? `A configuração fiscal ${termo.doTermo} ainda não está concluída. Verifique as pendências em Configurações, na seção Notas fiscais.`
                : d.avisoEmissao}
            </p>
            {naoApta && ehDono && (
              <Link to="/configuracoes" className="mt-1 inline-block font-semibold underline underline-offset-2">
                Abrir Configurações
              </Link>
            )}
          </div>
        </div>
      )}

      <section aria-label="Tomador" className="rounded-xl bg-bokka-surface-2 px-4 py-3 space-y-1">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-bokka-ink-3">Tomador</span>
          {tomador?.responsavel && <Badge tone="neutral">Responsável financeiro</Badge>}
        </div>
        {pacienteQ.isLoading ? (
          <div className="space-y-1.5" aria-busy="true">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-56" />
          </div>
        ) : tomador ? (
          <>
            <p className="font-semibold text-bokka-ink break-words">{tomador.nome || nomePaciente}</p>
            <p className="text-bokka-ink-2 tabular-nums">CPF {tomador.cpfMascarado ?? 'não informado'}</p>
            <p className="text-bokka-ink-2 break-words">{tomador.endereco ?? 'Endereço não informado'}</p>
          </>
        ) : (
          <>
            <p className="font-semibold text-bokka-ink break-words">{nomePaciente}</p>
            <p className="text-bokka-ink-3 text-pretty">
              Não foi possível carregar o cadastro agora. O CPF e o endereço são conferidos na emissão.
            </p>
          </>
        )}
      </section>

      {cadastroIncompleto && tomador && (
        <div role="alert" className="rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft p-3 text-bokka-warning-ink">
          <p className="text-pretty">
            {!tomador.cpfValido && `O CPF ${tomador.responsavel ? 'do responsável financeiro' : 'do paciente'} está ausente ou inválido. `}
            {tomador.faltaEndereco.length > 0 && `O endereço está incompleto (falta ${juntarCampos(tomador.faltaEndereco)}). `}
            A nota fiscal exige esses dados.
          </p>
          <AtalhoCadastro pacienteId={pacienteId} onCorrigirCadastro={onCorrigirCadastro} />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <CurrencyInput
          label="Valor da nota"
          value={valor}
          onChange={(v) => {
            setValor(v);
            if (erro?.campo === 'valor') setErro(null);
          }}
          disabled={bloqueada}
          error={
            acimaDoTeto
              ? `O valor não pode exceder o total recebido (${formatCurrency(d.valorRecebido)}).`
              : erro?.campo === 'valor'
                ? erro.texto
                : undefined
          }
          hint={`Recebido nesta conta: ${formatCurrency(d.valorRecebido)}`}
        />
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-bokka-ink-2">Competência</span>
          <p className="h-10 flex items-center text-bokka-ink tabular-nums">{formatDate(hojeIso())}</p>
          <span className="text-xs text-bokka-ink-3">Data da emissão</span>
        </div>
      </div>

      {origem && (
        <div className="flex gap-2">
          <FileText className="w-4 h-4 mt-0.5 shrink-0 text-bokka-ink-3" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-pretty text-bokka-ink-2">
            <span className="font-semibold text-bokka-ink">{origem.rotulo}.</span> {origem.ajuda}
          </p>
        </div>
      )}

      <Textarea
        label="Descrição do serviço"
        value={descricao}
        onChange={(e) => {
          setDescricao(e.target.value);
          if (erro?.campo === 'descricao') setErro(null);
        }}
        maxLength={500}
        rows={2}
        disabled={bloqueada}
        placeholder={`Em branco, vale a descrição padrão ${termo.doTermo}: "${d.descricaoPadrao}".`}
        error={erro?.campo === 'descricao' ? erro.texto : undefined}
      />
      <p className="flex gap-2 text-xs text-bokka-ink-3 -mt-2">
        <ShieldAlert className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="text-pretty">
          Use um texto genérico. Não inclua procedimento, dente, diagnóstico nem outro dado clínico: a nota é enviada à
          prefeitura e fica disponível ao tomador.
        </span>
      </p>

      {erro && erro.campo === null && (
        <div role="alert" className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-bokka-danger-ink">
          <p className="text-pretty">{erro.texto}</p>
          {/* O aviso de cadastro incompleto, acima, já traz o atalho */}
          {erro.cadastro && !cadastroIncompleto && <AtalhoCadastro pacienteId={pacienteId} onCorrigirCadastro={onCorrigirCadastro} />}
        </div>
      )}

      <div className="rounded-xl border border-bokka-border px-4 py-3 space-y-3">
        <p className="text-xs text-bokka-ink-3 text-pretty">
          Cada nota emitida custa R$ 0,49, debitados da conta Asaas {termo.doTermo}. A emissão é definitiva: se houver erro,
          será preciso cancelar a nota.
        </p>
        <Button
          fullWidth
          icon={<FileText className="w-4 h-4" aria-hidden="true" />}
          loading={emitirM.isPending}
          disabled={bloqueada || acimaDoTeto || semValor}
          onClick={() => void emitir()}
        >
          Emitir nota fiscal
        </Button>
      </div>
    </div>
  );
};

interface NotaFiscalModalProps {
  conta: ContaParaNota | null;
  nomePaciente: string;
  onClose: () => void;
}

/** Janela "Nota fiscal" da lista de Contas a Receber. */
export const NotaFiscalModal = ({ conta, nomePaciente, onClose }: NotaFiscalModalProps) => (
  <Modal
    open={!!conta}
    onClose={onClose}
    title="Nota fiscal"
    subtitle={conta ? `${formatDescricaoFinanceira(conta.descricao)} · ${nomePaciente}` : undefined}
    size="md"
    footer={
      <Button variant="secondary" onClick={onClose}>
        Fechar
      </Button>
    }
  >
    <NotaFiscalConteudo key={conta?.id} conta={conta} nomePaciente={nomePaciente} />
  </Modal>
);

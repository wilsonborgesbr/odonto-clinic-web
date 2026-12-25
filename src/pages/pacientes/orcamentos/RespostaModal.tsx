import { useEffect, useRef, useState } from 'react';
import { CheckCheck, ListChecks, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Field';
import { Modal } from '../../../components/ui/Modal';
import { bokkaToast } from '../../../components/ui/Toast';
import { ApiError } from '../../../lib/api';
import { deCentavos, paraCentavos } from '../../../lib/dinheiro';
import { hojeBrasilIso } from '../../../lib/fusoBrasil';
import { somarMeses } from '../../../lib/orcamento';
import { cn, formatDate } from '../../../lib/utils';
import {
  useAprovarOrcamento,
  usePreviaAprovacao,
  useRecusarOrcamento,
} from '../../../services/orcamentoService';
import type { AprovarOrcamentoRequest, MotivoRecusaOrcamento, Orcamento } from '../../../types';
import { Aviso } from './Aviso';
import { dinheiro, mensagemDeErro, numeroOrcamento } from './comum';
import { CondicoesPagamento } from './CondicoesPagamento';
import type { Condicoes } from './CondicoesPagamento';
import { ContasDoOrcamento } from './ContasDoOrcamento';
import { CamposRecusa } from './CamposRecusa';
import { ItensAprovados } from './ItensAprovados';

type Escolha = 'TUDO' | 'PARTE' | 'RECUSA';

const ESCOLHAS: { valor: Escolha; rotulo: string; icone: LucideIcon }[] = [
  { valor: 'TUDO', rotulo: 'Aprovou tudo', icone: CheckCheck },
  { valor: 'PARTE', rotulo: 'Aprovou em parte', icone: ListChecks },
  { valor: 'RECUSA', rotulo: 'Recusou', icone: XCircle },
];

/** O valor só depois de parar de mudar, para a prévia não ser pedida a cada tecla. */
const useAssentado = (valor: string, ms: number) => {
  const [assentado, setAssentado] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setAssentado(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return assentado;
};

interface Props {
  orcamento: Orcamento;
  pacienteNome: string;
  onClose: () => void;
}

/** Registro da resposta do paciente. Montar só enquanto aberto: o preenchimento começa limpo. */
export const RespostaModal = ({ orcamento: o, pacienteNome, onClose }: Props) => {
  const aprovarM = useAprovarOrcamento();
  const recusarM = useRecusarOrcamento();
  const emCurso = useRef(false);
  const vencido = o.situacao === 'VENCIDO';
  const hoje = hojeBrasilIso();
  const ultimoDia = o.validade && o.validade < hoje ? o.validade : hoje;
  const diaDoEnvio = o.enviadoEm?.slice(0, 10) ?? '';

  const [escolha, setEscolha] = useState<Escolha | null>(null);
  const [marcados, setMarcados] = useState<string[]>(() => o.itens.map((i) => i.id));
  const [data, setData] = useState(ultimoDia);
  /** null: as condições do orçamento, ajustadas à data e ao total escolhido. */
  const [digitadas, setDigitadas] = useState<Condicoes | null>(null);
  const [motivo, setMotivo] = useState<MotivoRecusaOrcamento | ''>('');
  const [anotacao, setAnotacao] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [errosEnvio, setErrosEnvio] = useState<Record<string, string>>({});

  const escolhidos = escolha === 'PARTE' ? marcados : o.itens.map((i) => i.id);
  const somaDosEscolhidos = (ids: string[]) =>
    o.itens.filter((i) => ids.includes(i.id) && !i.convenioId).reduce((s, i) => s + i.liquidoCentavos, 0);
  const total = somaDosEscolhidos(escolhidos);

  const original = o.pagamento;
  const entradaOriginal = original?.entradaCentavos ?? 0;
  const entradaNaoCabe = entradaOriginal > 0 && entradaOriginal >= total;
  const vencimentoEntrada =
    original?.vencimentoEntrada && original.vencimentoEntrada >= data ? original.vencimentoEntrada : data;
  const sugeridas: Condicoes = {
    entrada: entradaOriginal && !entradaNaoCabe ? deCentavos(entradaOriginal) : undefined,
    vencimentoEntrada,
    numeroParcelas: entradaNaoCabe ? 1 : (original?.numeroParcelas ?? 1),
    primeiroVencimento:
      original?.primeiroVencimento && original.primeiroVencimento >= (entradaOriginal ? vencimentoEntrada : data)
        ? original.primeiroVencimento
        : data
          ? somarMeses(data, 1)
          : '',
    forma: original?.formaPagamento ?? '',
  };
  const condicoes = digitadas ?? sugeridas;

  const corpo: AprovarOrcamentoRequest | null =
    (escolha === 'TUDO' || escolha === 'PARTE') && escolhidos.length > 0 && data
      ? {
          revisao: o.revisao,
          itensAprovados: escolhidos,
          dataResposta: data,
          pagamento:
            total > 0
              ? {
                  entradaCentavos: paraCentavos(condicoes.entrada),
                  vencimentoEntrada: condicoes.entrada ? condicoes.vencimentoEntrada || null : null,
                  numeroParcelas: condicoes.numeroParcelas,
                  primeiroVencimento: condicoes.primeiroVencimento || null,
                  formaPagamento: condicoes.forma || null,
                }
              : null,
        }
      : null;

  const texto = corpo ? JSON.stringify(corpo) : '';
  const assentado = useAssentado(texto, 350);
  const previaQ = usePreviaAprovacao(o.id, assentado ? (JSON.parse(assentado) as AprovarOrcamentoRequest) : null);
  // Só confirma o que está na tela: enquanto a prévia não corresponde ao preenchido, o botão espera
  const atual = !!corpo && assentado === texto && !previaQ.isFetching;
  const previa = atual && !previaQ.isError ? previaQ.data : undefined;
  const erroDaPrevia = atual && previaQ.isError ? previaQ.error : null;
  const camposDaPrevia = erroDaPrevia instanceof ApiError ? erroDaPrevia.fieldErrors() : {};
  const erros: Record<string, string> = { ...errosEnvio, ...camposDaPrevia };
  const mensagemDaPrevia =
    erroDaPrevia && !Object.keys(camposDaPrevia).length
      ? mensagemDeErro(erroDaPrevia, 'Não foi possível calcular as contas. Tente novamente.')
      : null;

  // Conexão ou servidor: repetir pode resolver. Recusa do servidor (4xx) pede ajuste, não repetição
  const podeRepetir = !!erroDaPrevia && !(erroDaPrevia instanceof ApiError && erroDaPrevia.status >= 400 && erroDaPrevia.status < 500);

  const limparErros = () => {
    setErro(null);
    setErrosEnvio({});
  };

  const alternar = (id: string) => {
    const novos = marcados.includes(id) ? marcados.filter((x) => x !== id) : o.itens.map((i) => i.id).filter((x) => x === id || marcados.includes(x));
    setMarcados(novos);
    // A entrada digitada que não cabe no novo total volta à sugestão
    if (digitadas?.entrada && paraCentavos(digitadas.entrada) >= somaDosEscolhidos(novos)) setDigitadas(null);
    limparErros();
  };

  const ocupado = aprovarM.isPending || recusarM.isPending;

  const confirmar = async () => {
    if (emCurso.current) return;
    emCurso.current = true;
    limparErros();
    try {
      if (escolha === 'RECUSA') {
        await recusarM.mutateAsync({
          id: o.id,
          corpo: { revisao: o.revisao, dataResposta: data, motivo: motivo || null, anotacao: anotacao.trim() || null },
        });
        bokkaToast.success('Recusa registrada.');
      } else {
        await aprovarM.mutateAsync({ id: o.id, corpo: { ...corpo!, totalEsperadoCentavos: previa!.totalCentavos } });
        bokkaToast.success('Orçamento aprovado.');
      }
      onClose();
    } catch (err) {
      const campos = err instanceof ApiError ? err.fieldErrors() : {};
      setErrosEnvio(campos);
      if (!Object.keys(campos).length) setErro(mensagemDeErro(err, 'Não foi possível registrar a resposta. Tente novamente.'));
    } finally {
      emCurso.current = false;
    }
  };

  // O pedido falhou no meio: o orçamento já está em andamento e só resta concluir, fora desta janela
  const interrompida = o.status === 'APROVANDO' && !aprovarM.isPending;
  const aprovando = escolha === 'TUDO' || escolha === 'PARTE';
  const rotuloAprovar = escolha === 'PARTE' ? `Aprovar ${escolhidos.length} ${escolhidos.length === 1 ? 'item' : 'itens'}` : 'Aprovar';

  return (
    <Modal
      open
      onClose={() => !ocupado && onClose()}
      size="lg"
      title={vencido ? 'Registrar resposta recebida no prazo' : 'Registrar resposta'}
      subtitle={`Orçamento nº ${numeroOrcamento(o.numero)} · ${pacienteNome} · ${dinheiro(o.totalCentavos)}`}
      footer={
        interrompida ? (
          <Button type="button" variant="secondary" onClick={onClose}>
            Fechar
          </Button>
        ) : (
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={ocupado}>
            Voltar
          </Button>
          {escolha === 'RECUSA' ? (
            <Button type="button" variant="danger" loading={recusarM.isPending} disabled={!data} onClick={() => void confirmar()}>
              Registrar recusa
            </Button>
          ) : (
            <Button type="button" loading={aprovarM.isPending} disabled={!previa} onClick={() => void confirmar()}>
              {total > 0 ? `${rotuloAprovar} e gerar contas` : rotuloAprovar}
            </Button>
          )}
        </>
        )
      }
    >
      {interrompida ? (
        <Aviso tom="alerta" alerta>
          <p className="font-semibold">Aprovação em andamento</p>
          <p className="mt-1">
            {erro ?? 'A aprovação foi interrompida antes do fim.'} Feche esta janela e use Concluir aprovação: o que já foi
            gerado é aproveitado, sem repetir procedimentos nem contas.
          </p>
        </Aviso>
      ) : (
      <div className="space-y-5">
        {vencido && (
          <Aviso tom="alerta">
            Este orçamento venceu em {formatDate(o.validade)}. A aprovação só pode ser registrada se o paciente respondeu
            até essa data.
          </Aviso>
        )}
        <fieldset>
          <legend className="sr-only">Resposta do paciente</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {ESCOLHAS.map(({ valor, rotulo, icone: Icone }) => (
              <label
                key={valor}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold has-focus-visible:ring-2 has-focus-visible:ring-bokka-primary',
                  escolha === valor
                    ? 'border-bokka-primary bg-bokka-primary-soft text-bokka-ink'
                    : 'border-bokka-field-edge text-bokka-ink-2',
                )}
              >
                <input
                  type="radio"
                  name="resposta"
                  className="sr-only"
                  checked={escolha === valor}
                  onChange={() => {
                    setEscolha(valor);
                    limparErros();
                  }}
                />
                <Icone aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                {rotulo}
              </label>
            ))}
          </div>
        </fieldset>

        {escolha === 'PARTE' && (
          <ItensAprovados itens={o.itens} marcados={marcados} onAlternar={alternar} comDesconto={o.descontoCentavos > 0} erro={erros.itensAprovados} />
        )}

        {escolha && (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-bokka-ink">{aprovando ? 'Condições aprovadas' : 'Resposta'}</legend>
            {aprovando && entradaNaoCabe && total > 0 && !digitadas && (
              <div className="mb-3">
                <Aviso tom="alerta">
                  A entrada de {dinheiro(entradaOriginal)} não é menor que o total aprovado, de {dinheiro(total)}. Foi
                  proposta uma parcela única, sem entrada. Ajuste se necessário.
                </Aviso>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Data da resposta"
                type="date"
                required
                min={diaDoEnvio}
                max={ultimoDia}
                value={data}
                onChange={(e) => {
                  setData(e.target.value);
                  limparErros();
                }}
                hint={diaDoEnvio ? `De ${formatDate(diaDoEnvio)} a ${formatDate(ultimoDia)}.` : undefined}
                error={erros.dataResposta}
              />
              {aprovando && total > 0 && (
                <CondicoesPagamento
                  valor={condicoes}
                  onValor={(campo, v) => {
                    setDigitadas({ ...condicoes, [campo]: v });
                    limparErros();
                  }}
                  totalCentavos={total}
                  erro={(campo) => erros[campo]}
                />
              )}
              {escolha === 'RECUSA' && (
                <CamposRecusa motivo={motivo} anotacao={anotacao} onMotivo={setMotivo} onAnotacao={setAnotacao} erro={(campo) => erros[campo]} />
              )}
            </div>
          </fieldset>
        )}

        {escolha === 'RECUSA' && (
          <Aviso tom="alerta">Nenhuma conta a receber será gerada. O orçamento fica registrado como recusado e pode ser duplicado.</Aviso>
        )}

        {aprovando && escolhidos.length > 0 && (
          <div aria-live="polite">
            {total === 0 ? (
              <Aviso tom="info">O total do paciente é zero: nenhuma conta a receber será gerada.</Aviso>
            ) : (
              <>
                <h3 className="text-sm font-semibold text-bokka-ink">Contas a receber que serão geradas</h3>
                {previa ? (
                  <>
                    <p className="mt-0.5 mb-2 text-xs text-bokka-ink-3">
                      {previa.quantidadeContas} {previa.quantidadeContas === 1 ? 'conta' : 'contas'} em{' '}
                      {previa.vencimentos.length} {previa.vencimentos.length === 1 ? 'vencimento' : 'vencimentos'}
                    </p>
                    <ContasDoOrcamento vencimentos={previa.vencimentos} itens={o.itens} />
                  </>
                ) : (
                  <p className="mt-1 text-sm text-bokka-ink-3">
                    {!erroDaPrevia ? 'Calculando...' : podeRepetir ? 'Não foi possível calcular as contas.' : 'Ajuste as condições para ver as contas.'}
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {(erro || mensagemDaPrevia) && (
          <Aviso tom="perigo" alerta>
            {erro ?? mensagemDaPrevia}
            {!erro && podeRepetir && (
              <Button type="button" size="sm" variant="secondary" className="mt-2 flex" onClick={() => void previaQ.refetch()}>
                Tentar novamente
              </Button>
            )}
          </Aviso>
        )}

        {escolha === 'TUDO' && (
          <Aviso tom="info">
            {o.itens.length === 1 ? 'O item passa a constar' : `Os ${o.itens.length} itens passam a constar`} nos
            procedimentos do paciente. Depois de confirmada, os itens e valores deste orçamento não mudam.
          </Aviso>
        )}
        {escolha === 'PARTE' && (
          <Aviso tom="info">
            Os itens não aprovados permanecem neste orçamento e não geram procedimento nem conta a receber. Depois de
            confirmada, os itens e valores deste orçamento não mudam.
          </Aviso>
        )}
      </div>
      )}
    </Modal>
  );
};

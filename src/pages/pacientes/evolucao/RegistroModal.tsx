import { useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { ConfirmModal, Modal } from '../../../components/ui/Modal';
import { Skeleton } from '../../../components/ui/Skeleton';
import { bokkaToast } from '../../../components/ui/Toast';
import { extractErrorMessage } from '../../../lib/api';
import {
  corpoDoRegistro,
  validarRegistro,
  valoresDoRegistro,
  valoresIniciais,
  type ValoresRegistro,
} from '../../../lib/evolucao';
import {
  novaChaveEnvio,
  traduzirErroEvolucao,
  useContextoEvolucao,
  useEditarEvolucao,
  useRegistrarEvolucao,
  type ErroEvolucao,
} from '../../../services/evolucaoService';
import type { RegistroEvolucao } from '../../../types';
import { useAvisoAoSair } from '../orcamentos/useAvisoAoSair';
import { CamposRegistro } from './CamposRegistro';
import { ConferenciaRegistro } from './ConferenciaRegistro';

/** Registrar e, com `registro`, editar: o mesmo formulário, preenchido. */
export const RegistroModal = ({
  pacienteId,
  pacienteNome,
  agendamentoId,
  registro,
  onFechar,
}: {
  pacienteId: string;
  pacienteNome: string;
  agendamentoId?: string;
  registro?: RegistroEvolucao;
  onFechar: () => void;
}) => {
  const contextoQ = useContextoEvolucao(pacienteId, agendamentoId);
  const registrarM = useRegistrarEvolucao();
  const editarM = useEditarEvolucao();
  const [versao, setVersao] = useState(registro?.versao ?? 0);
  const [chave, setChave] = useState(novaChaveEnvio);
  const [inicial, setInicial] = useState<ValoresRegistro | null>(null);
  const [valores, setValores] = useState<ValoresRegistro | null>(null);
  const [erro, setErro] = useState<ErroEvolucao | null>(null);
  const [conferir, setConferir] = useState<{ registroId: string; mensagem: string } | null>(null);
  const [saindo, setSaindo] = useState(false);
  const textoRef = useRef<HTMLTextAreaElement>(null);
  const contexto = contextoQ.data;

  // Só parte de um contexto lido agora, e não do que estava guardado
  if (!valores && contexto && contextoQ.isFetchedAfterMount) {
    const v = registro ? valoresDoRegistro(registro) : valoresIniciais(contexto, agendamentoId);
    setInicial(v);
    setValores(v);
  }

  const alterado = !!valores && JSON.stringify(valores) !== JSON.stringify(inicial);
  const saida = useAvisoAoSair(() => alterado);
  const enviando = registrarM.isPending || editarM.isPending;
  const semVolta = erro?.tipo === 'bloqueado' || erro?.tipo === 'excluido' || erro?.tipo === 'naoEncontrado';
  const podeEnviar = !!valores && !!contexto?.podeRegistrar && !conferir && !semVolta;

  const fechar = () => {
    if (enviando) return;
    if (alterado) setSaindo(true);
    else onFechar();
  };

  const salvar = async () => {
    if (!valores || enviando) return;
    const campos = validarRegistro(valores);
    if (Object.keys(campos).length) {
      setErro({ tipo: 'campos', mensagem: '', campos });
      return;
    }
    setErro(null);
    const corpo = corpoDoRegistro(valores, registro);
    try {
      if (registro) await editarM.mutateAsync({ id: registro.id, corpo: { ...corpo, versaoVista: versao } });
      else await registrarM.mutateAsync({ ...corpo, chaveEnvio: chave, pacienteId });
      bokkaToast.success(registro ? 'Registro atualizado.' : 'Evolução registrada.');
      onFechar();
    } catch (e) {
      const traduzido = traduzirErroEvolucao(e);
      if (traduzido.tipo === 'desatualizado' && registro) {
        setConferir({
          registroId: registro.id,
          mensagem:
            'Este registro foi alterado depois que você abriu a página. Abaixo está a versão atual. Ao salvar, o seu texto substituirá essa versão.',
        });
        return;
      }
      if (traduzido.tipo === 'envioJaUsado') {
        // Sem registroId a chave não é desta pessoa: basta outra
        if (traduzido.registroId)
          setConferir({
            registroId: traduzido.registroId,
            mensagem:
              'Este envio já tinha sido gravado, com outro conteúdo. Abaixo está o que foi gravado. O seu texto continua no formulário e ainda não foi salvo. Para corrigir o registro gravado, cancele e use Editar.',
          });
        else {
          setChave(novaChaveEnvio());
          setErro({ tipo: 'falha', mensagem: 'Não foi possível registrar. Tente novamente.', campos: {} });
        }
      } else setErro(traduzido);
    }
  };

  return (
    <Modal
      open
      onClose={fechar}
      size="lg"
      title={registro ? 'Editar registro' : 'Registrar evolução'}
      subtitle={pacienteNome}
      footer={
        <>
          <Button variant="secondary" onClick={fechar} disabled={enviando}>
            {contexto && !contexto.podeRegistrar ? 'Fechar' : 'Cancelar'}
          </Button>
          <Button icon={<Check />} onClick={() => void salvar()} loading={enviando} disabled={!podeEnviar}>
            {registro ? 'Salvar alterações' : 'Registrar evolução'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {erro?.mensagem && (
          <p role="alert" className="rounded-lg bg-bokka-danger-soft px-3 py-2.5 text-sm text-bokka-danger-ink">
            {erro.mensagem}
          </p>
        )}
        {conferir && (
          <ConferenciaRegistro
            pacienteId={pacienteId}
            registroId={conferir.registroId}
            mensagem={conferir.mensagem}
            botao={registro ? 'Continuar com o meu texto' : 'Continuar como novo registro'}
            onLiberar={(atual) => {
              setChave(novaChaveEnvio());
              if (atual) setVersao(atual.versao);
              setConferir(null);
              textoRef.current?.focus();
            }}
          />
        )}
        {contexto && !contexto.podeRegistrar && !valores?.texto ? (
          <p className="text-sm leading-relaxed text-bokka-ink-2">{contexto.motivo}</p>
        ) : contexto && valores ? (
          <CamposRegistro
            contexto={contexto}
            registro={registro}
            valores={valores}
            onValores={setValores}
            erros={erro?.campos ?? {}}
            textoRef={textoRef}
          />
        ) : contextoQ.isError ? (
          <div role="alert" className="space-y-3">
            <p className="text-sm text-bokka-ink-2">
              {traduzirErroEvolucao(contextoQ.error).campos.agendamentoId ?? extractErrorMessage(contextoQ.error)}
            </p>
            <Button variant="secondary" size="sm" onClick={() => void contextoQ.refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : (
          <div role="status" aria-label="Carregando o formulário" className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}
      </div>
      <ConfirmModal
        open={saindo || saida.perguntando}
        onClose={() => {
          setSaindo(false);
          saida.ficar();
        }}
        onConfirm={() => {
          setSaindo(false);
          if (saida.perguntando) saida.sair();
          else onFechar();
        }}
        title={registro ? 'Sair sem salvar' : 'Sair sem registrar'}
        message="Confirma a saída? O texto digitado será descartado."
        confirmLabel="Sair"
        cancelLabel="Continuar escrevendo"
        danger
      />
    </Modal>
  );
};

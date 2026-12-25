import { useState, type RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import { bokkaToast } from '../../../components/ui/Toast';
import { ApiError } from '../../../lib/api';
import {
  orcamentoService,
  useEnviarOrcamento,
  useExcluirOrcamento,
  useSalvarOrcamento,
} from '../../../services/orcamentoService';
import type { Orcamento } from '../../../types';
import { mensagemDeErro, rotaAbaOrcamentos } from './comum';
import { corpoDe, estadoDe, lerPercentual, type EstadoEditor } from './estadoEditor';
import type { ItemPendente } from './ItemOrcamentoForm';
import { useTrava } from './useTrava';

export const MENSAGEM_ITEM_PENDENTE: Record<'novo' | 'edicao', string> = {
  novo: 'Há um item preenchido e ainda não adicionado. Adicione o item ou limpe os campos.',
  edicao: 'Há um item em edição ainda não salvo. Salve o item ou cancele.',
};

export interface AvisoRascunho {
  titulo: string;
  texto: string;
  podeSobrepor: boolean;
  podeRecarregar: boolean;
}

interface Base {
  id: string;
  revisao: number;
}

interface Args {
  pacienteId: string;
  /** Rascunho gravado; null enquanto é novo. */
  orcamento: Orcamento | null;
  inicial: EstadoEditor;
  onCriado: (o: Orcamento) => void;
  itemPendente: RefObject<ItemPendente>;
  /** Envio confirmado pelo servidor. */
  onEnviado: (o: Orcamento) => void;
}

/** Conteúdo do rascunho e as gravações: salvar, enviar, excluir e o que fazer quando o servidor recusa. */
export const useRascunhoOrcamento = ({ pacienteId, orcamento, inicial, onCriado, itemPendente, onEnviado }: Args) => {
  const navigate = useNavigate();
  const chaveDe = (e: EstadoEditor) => JSON.stringify(corpoDe(e, pacienteId));
  const [estado, setEstado] = useState(inicial);
  const [salvo, setSalvo] = useState(() => chaveDe(inicial));
  // Id e revisão da última gravação feita por esta tela
  const [base, setBase] = useState<Base | null>(
    orcamento ? { id: orcamento.id, revisao: orcamento.revisao } : null,
  );
  // Quem concedeu vale só para o desconto gravado; mudando o valor, o servidor registra o novo autor ao salvar
  const [concessao, setConcessao] = useState(
    orcamento ? { por: orcamento.descontoPor, desconto: orcamento.desconto } : null,
  );
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [aviso, setAviso] = useState<AvisoRascunho | null>(null);
  const [consultando, setConsultando] = useState(false);

  const salvarM = useSalvarOrcamento();
  const enviarM = useEnviarOrcamento();
  const excluirM = useExcluirOrcamento();
  // Uma gravação por vez. Só as ações da tela passam por ela: enviar chama gravar por dentro
  const travar = useTrava();
  const ocupado = consultando || salvarM.isPending || enviarM.isPending || excluirM.isPending;

  const set = <K extends keyof EstadoEditor>(k: K, v: EstadoEditor[K]) => {
    setEstado((a) => ({ ...a, [k]: v }));
    setErros((a) => (Object.keys(a).length ? {} : a));
  };

  const limparAvisos = () => {
    setErros({});
    setErroGeral(null);
    setAviso(null);
  };

  const semSobrepor = (titulo: string): AvisoRascunho => ({
    titulo,
    texto: 'O conteúdo digitado continua na tela para consulta. Este orçamento já não pode ser gravado por aqui.',
    podeSobrepor: false,
    podeRecarregar: true,
  });

  const falhaAoGravar = async (err: unknown, alvo: Base | null) => {
    const mensagem = mensagemDeErro(err, 'Não foi possível salvar o orçamento. Tente novamente.');
    if (err instanceof ApiError && err.status === 409) {
      if (!alvo) {
        setErroGeral(mensagem);
        return;
      }
      // Só há o que sobrepor se o servidor ainda tiver um rascunho
      let rascunho = false;
      try {
        rascunho = (await orcamentoService.buscar(alvo.id)).status === 'RASCUNHO';
      } catch {
        // Sem como conferir, a opção não é oferecida
      }
      setAviso(
        rascunho
          ? {
              titulo: mensagem,
              texto: 'O conteúdo digitado continua na tela e ainda não foi gravado.',
              podeSobrepor: true,
              podeRecarregar: true,
            }
          : semSobrepor(mensagem),
      );
      return;
    }
    const campos = err instanceof ApiError ? err.fieldErrors() : {};
    setErros(campos);
    // Campo sem lugar na tela: o texto vai para o aviso geral
    const semLugar = !Object.keys(campos).length || campos.itens || campos.revisao || campos.pacienteId || campos.pagamento;
    setErroGeral(semLugar ? mensagem : 'Confira os campos destacados.');
  };

  const falhaAoEnviar = (err: unknown) => {
    const status = err instanceof ApiError ? err.status : 0;
    // Sem resposta ou erro interno: o envio pode ter sido feito
    if (status === 0 || status >= 500) {
      setAviso({
        titulo: 'O rascunho foi salvo, mas não houve confirmação do envio.',
        texto: 'Carregue a versão atual para conferir a situação antes de enviar novamente.',
        podeSobrepor: false,
        podeRecarregar: true,
      });
      return;
    }
    if (err instanceof ApiError) setErros(err.fieldErrors());
    setAviso({
      titulo: 'O rascunho foi salvo, mas não foi enviado.',
      texto: mensagemDeErro(err, 'Tente novamente.'),
      podeSobrepor: false,
      podeRecarregar: status === 409,
    });
  };

  /** Grava o rascunho e devolve a resposta; null quando não gravou. */
  const gravar = async (alvo: Base | null = base): Promise<Orcamento | null> => {
    limparAvisos();
    if (itemPendente.current) {
      setErroGeral(MENSAGEM_ITEM_PENDENTE[itemPendente.current]);
      return null;
    }
    if (estado.descontoTipo === 'PERCENTUAL' && lerPercentual(estado.percentual) === null) {
      setErros({ 'desconto.valor': 'Informe um percentual válido (ex.: 5 ou 7,5).' });
      return null;
    }
    try {
      const o = await salvarM.mutateAsync({ id: alvo?.id, corpo: corpoDe(estado, pacienteId, alvo?.revisao) });
      // A tela fica bloqueada durante a gravação, então nada mudou desde o envio. Os ids dos itens vêm do servidor
      const gravado = { ...estado, itens: estadoDe(o).itens, validade: o.validade };
      setEstado(gravado);
      setSalvo(chaveDe(gravado));
      setBase({ id: o.id, revisao: o.revisao });
      setConcessao({ por: o.descontoPor, desconto: o.desconto });
      if (!alvo) onCriado(o);
      return o;
    } catch (err) {
      setConsultando(true);
      await falhaAoGravar(err, alvo);
      setConsultando(false);
      return null;
    }
  };

  const salvarRascunho = async (alvo: Base | null = base) => {
    if (await gravar(alvo)) bokkaToast.success('Rascunho salvo.');
  };

  const enviar = async () => {
    const gravado = await gravar();
    if (!gravado) return;
    try {
      const enviado = await enviarM.mutateAsync({ id: gravado.id, revisao: gravado.revisao });
      bokkaToast.success('Orçamento enviado.');
      onEnviado(enviado);
    } catch (err) {
      falhaAoEnviar(err);
    }
  };

  const excluir = async () => {
    if (!base) return;
    limparAvisos();
    try {
      await excluirM.mutateAsync(base);
      bokkaToast.success('Rascunho excluído.');
      navigate(rotaAbaOrcamentos(pacienteId), { replace: true });
    } catch (err) {
      setAviso({
        titulo: 'O rascunho não foi excluído.',
        texto: mensagemDeErro(err, 'Tente novamente.'),
        podeSobrepor: false,
        podeRecarregar: err instanceof ApiError && err.status === 409,
      });
    }
  };

  /** Depois de um conflito: grava o que está na tela sobre a revisão atual, por escolha de quem digitou. */
  const sobrepor = async () => {
    if (!base) return;
    setConsultando(true);
    try {
      const atual = await orcamentoService.buscar(base.id);
      if (atual.status !== 'RASCUNHO') {
        setAviso(semSobrepor('Este orçamento já não é um rascunho.'));
        return;
      }
      await salvarRascunho({ id: atual.id, revisao: atual.revisao });
    } catch (err) {
      setErroGeral(mensagemDeErro(err, 'Não foi possível salvar o orçamento. Tente novamente.'));
    } finally {
      setConsultando(false);
    }
  };

  return {
    estado,
    set,
    base,
    concessao,
    alterado: chaveDe(estado) !== salvo,
    erros,
    erroGeral,
    setErroGeral,
    aviso,
    ocupado,
    salvando: salvarM.isPending,
    enviando: enviarM.isPending,
    salvarRascunho: () => travar(() => salvarRascunho()),
    enviar: () => travar(enviar),
    excluir: () => travar(excluir),
    sobrepor: () => travar(sobrepor),
  };
};

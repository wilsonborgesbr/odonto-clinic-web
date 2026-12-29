import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, extractErrorMessage } from '../lib/api';
import type {
  CodigoConflitoEvolucao,
  ContextoEvolucao,
  DocumentoEvolucao,
  PaginaEvolucoes,
  RegistrarEvolucaoRequest,
  RegistroEvolucao,
  EditarEvolucaoRequest,
} from '../types';

const ROTA = '/api/evolucoes';
const um = (id: string) => `${ROTA}/${encodeURIComponent(id)}`;

export interface PeriodoEvolucao {
  pacienteId: string;
  /** AAAA-MM-DD, inclusive, pela data do atendimento. Vazio: sem limite. */
  de?: string;
  ate?: string;
}

export const evolucaoService = {
  listar: async (pacienteId: string, pagina: number, tamanho: number) =>
    (await api.get<PaginaEvolucoes>(ROTA, { params: { pacienteId, pagina, tamanho } })).data,
  contexto: async (pacienteId: string, agendamentoId?: string) =>
    (await api.get<ContextoEvolucao>(`${ROTA}/contexto`, { params: { pacienteId, agendamentoId } })).data,
  documento: async ({ pacienteId, de, ate }: PeriodoEvolucao) =>
    (
      await api.get<DocumentoEvolucao>(`${ROTA}/documento`, {
        params: { pacienteId, de: de || undefined, ate: ate || undefined },
      })
    ).data,
  /** 200 (envio repetido) e 201 devolvem o mesmo corpo e são sucesso. */
  registrar: async (corpo: RegistrarEvolucaoRequest) => (await api.post<RegistroEvolucao>(ROTA, corpo)).data,
  editar: async ({ id, corpo }: { id: string; corpo: EditarEvolucaoRequest }) =>
    (await api.put<RegistroEvolucao>(um(id), corpo)).data,
  /** Apaga de verdade, sem volta. */
  excluir: async ({ id, versao }: { id: string; versao: number }) => {
    await api.delete(um(id), { params: { versaoVista: versao } });
  },
};

/** `crypto.randomUUID` só existe em HTTPS e localhost; o teste pelo celular na rede local usa HTTP. */
export const novaChaveEnvio = (): string =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

export const evolucaoKeys = {
  all: ['evolucoes'] as const,
  lista: (pacienteId: string) => [...evolucaoKeys.all, 'lista', pacienteId] as const,
  contexto: (pacienteId: string, agendamentoId?: string) =>
    [...evolucaoKeys.all, 'contexto', pacienteId, agendamentoId ?? ''] as const,
};

const TAMANHO_PAGINA = 20;

/** Linha do tempo acumulada, para o botão "Carregar mais registros" (`fetchNextPage`, `hasNextPage`). */
export const useEvolucoes = (pacienteId: string) =>
  useInfiniteQuery({
    queryKey: evolucaoKeys.lista(pacienteId),
    queryFn: ({ pageParam }) => evolucaoService.listar(pacienteId, pageParam, TAMANHO_PAGINA),
    initialPageParam: 0,
    getNextPageParam: (ultima) => (ultima.pagina + 1 < ultima.totalPaginas ? ultima.pagina + 1 : undefined),
    enabled: !!pacienteId,
    // Outra pessoa pode ter registrado, editado ou excluído: relê ao voltar à aba
    staleTime: 0,
    // A aba mostra o próprio estado de erro, com nova tentativa
    throwOnError: false,
    // Um registro novo entre duas leituras empurra os demais: o mesmo pode vir em duas páginas
    select: ({ pages }) => ({
      registros: [...new Map(pages.flatMap((p) => p.itens).map((r) => [r.id, r])).values()],
      totalItens: pages[pages.length - 1].totalItens,
    }),
  });

/**
 * Lido de novo a cada abertura, porque a agenda e o vínculo com o dentista podem ter mudado. A falha não troca a tela
 * pela página "fora do ar": quem usa trata `isError`.
 */
export const useContextoEvolucao = (pacienteId: string, agendamentoId?: string, enabled = true) =>
  useQuery({
    queryKey: evolucaoKeys.contexto(pacienteId, agendamentoId),
    queryFn: () => evolucaoService.contexto(pacienteId, agendamentoId),
    enabled: enabled && !!pacienteId,
    staleTime: 0,
    throwOnError: false,
  });

/** Dados do PDF: buscados a cada pedido, sem guardar o texto clínico no cache das consultas. */
export const useDocumentoEvolucao = () => useMutation({ mutationFn: evolucaoService.documento, gcTime: 0 });

/**
 * Relê a linha do tempo e o contexto também quando a gravação falha: o conflito indica tela desatualizada, e um erro de
 * conexão pode ter acontecido depois de o registro ser salvo. Não espera a releitura, para o formulário não ficar preso.
 */
const useGravacaoEvolucao = <V, R>(mutationFn: (vars: V) => Promise<R>) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: evolucaoKeys.all });
    },
  });
};

export const useRegistrarEvolucao = () => useGravacaoEvolucao(evolucaoService.registrar);
export const useEditarEvolucao = () => useGravacaoEvolucao(evolucaoService.editar);
export const useExcluirEvolucao = () => useGravacaoEvolucao(evolucaoService.excluir);

/** Campos que os formulários mostram; erro de outro campo vai para o aviso geral. */
const CAMPOS_DE_TELA = ['tipo', 'atendidoEm', 'agendamentoId', 'procedimentoIds', 'texto', 'de', 'ate'] as const;

export type CampoEvolucao = (typeof CAMPOS_DE_TELA)[number];

const ehCampoDeTela = (chave: string): chave is CampoEvolucao => (CAMPOS_DE_TELA as readonly string[]).includes(chave);

export interface ErroEvolucao {
  /**
   * - `campos`: corrigir o que foi marcado.
   * - `desatualizado`: mostrar a versão atual e salvar com a nova `versao`, mantendo o texto digitado.
   * - `envioJaUsado`: manter o texto, conferir a linha do tempo e só então gerar outra `chaveEnvio` e liberar o envio.
   * - `excluido`: o registro não existe mais. Manter o texto na tela até a pessoa fechar.
   * - `bloqueado`: sem permissão ou sem dentista vinculado. Repetir não resolve.
   * - `naoEncontrado`: paciente ou registro inexistente.
   * - `falha`: sem conexão ou erro do servidor. Repetir com a mesma `chaveEnvio` é seguro.
   */
  tipo: 'campos' | 'desatualizado' | 'envioJaUsado' | 'excluido' | 'bloqueado' | 'naoEncontrado' | 'falha';
  /** Aviso geral; vazio quando tudo já está em `campos`. */
  mensagem: string;
  campos: Partial<Record<CampoEvolucao, string>>;
  /** No `envioJaUsado`, o registro que já foi gravado, quando é do próprio usuário. */
  registroId?: string;
}

const TIPO_POR_CODIGO: Record<CodigoConflitoEvolucao, ErroEvolucao['tipo']> = {
  REGISTRO_DESATUALIZADO: 'desatualizado',
  ENVIO_JA_USADO: 'envioJaUsado',
  REGISTRO_EXCLUIDO: 'excluido',
  // Só na agenda: a tela mostra a mensagem
  CONSULTA_COM_EVOLUCAO: 'bloqueado',
};

const ehCodigoConflito = (codigo?: string): codigo is CodigoConflitoEvolucao =>
  !!codigo && Object.prototype.hasOwnProperty.call(TIPO_POR_CODIGO, codigo);

/** Converte o erro da API no que o formulário precisa. Em qualquer caso o texto digitado deve ser mantido. */
export const traduzirErroEvolucao = (erro: unknown): ErroEvolucao => {
  if (!(erro instanceof ApiError)) return { tipo: 'falha', mensagem: extractErrorMessage(erro), campos: {} };

  const porCampo = Object.entries(erro.fieldErrors());
  if (porCampo.length > 0) {
    const campos: ErroEvolucao['campos'] = {};
    const restantes: string[] = [];
    for (const [chave, texto] of porCampo) {
      if (ehCampoDeTela(chave)) campos[chave] = texto;
      else restantes.push(texto);
    }
    return { tipo: 'campos', mensagem: restantes.join(' '), campos };
  }

  const codigo = erro.payload?.codigo;
  const tipo: ErroEvolucao['tipo'] = ehCodigoConflito(codigo)
    ? TIPO_POR_CODIGO[codigo]
    : erro.status === 403 || erro.status === 409
      ? 'bloqueado'
      : erro.status === 404
        ? 'naoEncontrado'
        : 'falha';
  return { tipo, mensagem: erro.friendlyMessage(), campos: {}, registroId: erro.payload?.registroId };
};

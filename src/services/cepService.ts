/**
 * Endereço pelo CEP, consultado direto do navegador: ViaCEP e, se ele falhar, BrasilAPI.
 * Sai só o CEP: cliente próprio, sem os interceptadores do `api` (nenhum token, nenhum outro dado).
 */
import axios, { isCancel } from 'axios';

export type CampoEnderecoCep = 'logradouro' | 'bairro' | 'cidade' | 'estado';
export type EnderecoDoCep = Record<CampoEnderecoCep, string>;

/** Endereço encontrado e o serviço que respondeu: o da reserva (BrasilAPI) pede conferência. */
export interface ResultadoCep {
  endereco: EnderecoDoCep;
  origem: 'viacep' | 'brasilapi';
}

export const cepKeys = {
  busca: (digitos: string) => ['cep', digitos] as const,
};

const cliente = axios.create({ timeout: 6000 });

interface RespostaViaCep {
  erro?: boolean | string;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
}

interface RespostaBrasilApi {
  street?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
}

/** O serviço respondeu que o CEP não existe (diferente de falha de rede). */
class CepInexistente extends Error {}

/** Resposta 200 que não é endereço (ex.: HTML de um proxy): conta como falha do serviço. */
class RespostaInvalida extends Error {}

const objeto = <T>(data: unknown): Partial<T> => (data && typeof data === 'object' ? (data as Partial<T>) : {});

const validar = (e: EnderecoDoCep): EnderecoDoCep => {
  if (!e.cidade || !/^[A-Z]{2}$/.test(e.estado)) throw new RespostaInvalida();
  return e;
};

const limpo = (v?: string) => (v ?? '').trim();

const viaCep = async (digitos: string, signal?: AbortSignal): Promise<EnderecoDoCep> => {
  const resposta = await cliente.get<unknown>(`https://viacep.com.br/ws/${digitos}/json/`, { signal });
  const data = objeto<RespostaViaCep>(resposta.data);
  if (data.erro === true || data.erro === 'true') throw new CepInexistente();
  return validar({ logradouro: limpo(data.logradouro), bairro: limpo(data.bairro), cidade: limpo(data.localidade), estado: limpo(data.uf).toUpperCase() });
};

const brasilApi = async (digitos: string, signal?: AbortSignal): Promise<EnderecoDoCep> => {
  try {
    const resposta = await cliente.get<unknown>(`https://brasilapi.com.br/api/cep/v1/${digitos}`, { signal });
    const data = objeto<RespostaBrasilApi>(resposta.data);
    return validar({ logradouro: limpo(data.street), bairro: limpo(data.neighborhood), cidade: limpo(data.city), estado: limpo(data.state).toUpperCase() });
  } catch (e) {
    if (axios.isAxiosError(e) && e.response?.status === 404) throw new CepInexistente();
    throw e;
  }
};

/**
 * Endereço do CEP (8 dígitos). `null` quando o ViaCEP diz que o CEP não existe; erro quando nenhum dos dois serviços
 * deu um endereço válido (rede, tempo esgotado, resposta sem cidade e UF), para o formulário seguir no preenchimento
 * manual. A BrasilAPI só entra quando o ViaCEP falha: para CEP inexistente ela chega a devolver endereço de outra
 * base, por isso o resultado dela vem marcado para conferência.
 */
export const buscarEnderecoPorCep = async (digitos: string, signal?: AbortSignal): Promise<ResultadoCep | null> => {
  try {
    return { endereco: await viaCep(digitos, signal), origem: 'viacep' };
  } catch (e) {
    if (e instanceof CepInexistente) return null;
    if (isCancel(e)) throw e;
  }
  try {
    return { endereco: await brasilApi(digitos, signal), origem: 'brasilapi' };
  } catch (e) {
    if (e instanceof CepInexistente) return null;
    throw e;
  }
};

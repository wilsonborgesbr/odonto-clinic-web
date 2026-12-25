import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Endereco } from '../types';

// Dados cadastrais da clínica (docs/contrato-perfil-clinica.md). PF: consultório de dentista autônomo; PJ: clínica.
export type TipoPessoaClinica = 'PF' | 'PJ';
/** Como chamar o estabelecimento nos textos (contrato v3). O GET manda sempre o termo efetivo; PF é sempre consultório. */
export type DenominacaoClinica = 'CLINICA' | 'CONSULTORIO';

export interface DadosClinica {
  tipoPessoa: TipoPessoaClinica;
  /** Só PJ escolhe; em PF o servidor apaga o valor gravado. */
  denominacao?: DenominacaoClinica | null;
  nome: string;
  razaoSocial?: string | null;
  cnpj?: string | null;
  cpf?: string | null;
  telefone?: string | null;
  emailContato?: string | null;
  endereco?: Endereco | null;
}

const ROTA = '/api/clinica/dados';
export const dadosClinicaKeys = { all: ['dados-clinica'] as const };

export const buscarDadosClinica = async () => (await api.get<DadosClinica>(ROTA)).data;

export const useDadosClinica = (enabled = true, { semDerrubarPagina = false } = {}) =>
  useQuery({
    // Onde o dado é acessório, a falta de conexão não pode trocar a página pela tela de erro
    ...(semDerrubarPagina && { throwOnError: false }),
    queryKey: dadosClinicaKeys.all,
    queryFn: buscarDadosClinica,
    enabled,
    // Também define o termo (clínica ou consultório) no topo e nos menus: muda pouco
    staleTime: 5 * 60_000,
  });

/** Só proprietário ou sócio. Devolve os dados gravados (o nome novo vai para o topo). */
export const useSalvarDadosClinica = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dados: DadosClinica) => (await api.put<DadosClinica>(ROTA, dados)).data,
    onSuccess: (dados) => qc.setQueryData(dadosClinicaKeys.all, dados),
  });
};

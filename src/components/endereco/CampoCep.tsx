import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CepInput } from '../ui/Field';
import { onlyDigits } from '../../lib/utils';
import { buscarEnderecoPorCep, cepKeys } from '../../services/cepService';
import type { CampoEnderecoCep } from '../../services/cepService';

const CAMPOS: CampoEnderecoCep[] = ['logradouro', 'bairro', 'cidade', 'estado'];
const ROTULOS: Record<CampoEnderecoCep, string> = { logradouro: 'Logradouro', bairro: 'Bairro', cidade: 'Cidade', estado: 'UF' };

type Endereco = Partial<Record<CampoEnderecoCep, string | null | undefined>> | null | undefined;
type Valores = Partial<Record<CampoEnderecoCep, string>>;

interface CampoCepProps {
  label?: string;
  value: string;
  onChange: (cep: string) => void;
  /** Endereço atual do formulário, para não sobrescrever o que a pessoa digitou. */
  endereco: Endereco;
  /** Grava um campo do endereço (o mesmo setEnd do formulário). */
  aoPreencher: (campo: CampoEnderecoCep, valor: string) => void;
  /** Campo Número: recebe o foco depois do preenchimento. */
  refNumero: RefObject<HTMLInputElement | null>;
  error?: string;
  containerClassName?: string;
}

/** Resultado do último CEP tratado: o que aparece no campo e o que o leitor de tela anuncia. */
interface Aviso {
  digitos: string;
  visivel?: string;
  anuncio: string;
  /** CEP inexistente ou falha: aparece em vermelho, como os outros erros de campo. */
  erro?: boolean;
}

const texto = (v: string | null | undefined) => (v ?? '').trim();
const lista = (nomes: string[]) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes[0]);

/**
 * CEP com busca do endereço: ao completar 8 dígitos digitados, preenche Logradouro, Bairro, Cidade e UF e leva o foco
 * ao Número. Cada CEP é consultado uma vez (cache do React Query) e trocar o CEP no meio cancela a consulta anterior.
 *
 * Pode ser trocado por uma busca: campo vazio, campo que uma busca anterior preencheu e campo ainda igual ao da
 * abertura do formulário quando o CEP é outro (cadastro existente de quem mudou de endereço). O que a pessoa digitou
 * fica, e a tela diz quais campos foram mantidos. CEP inexistente ou falha limpam o que a busca anterior tinha posto.
 * Nada bloqueia o preenchimento manual.
 */
export const CampoCep = ({ label = 'CEP', value, onChange, endereco, aoPreencher, refNumero, error, containerClassName }: CampoCepProps) => {
  const refCep = useRef<HTMLInputElement>(null);
  const digitos = onlyDigits(value);
  // Abrir um cadastro com CEP não dispara busca: só depois de a pessoa mexer no campo
  const [mexeu, setMexeu] = useState(false);
  const completo = digitos.length === 8;
  const consulta = useQuery({
    queryKey: cepKeys.busca(digitos),
    queryFn: ({ signal }) => buscarEnderecoPorCep(digitos, signal),
    enabled: mexeu && completo,
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    retry: false,
    throwOnError: false,
  });

  const enderecoAtual = useRef(endereco);
  useEffect(() => {
    enderecoAtual.current = endereco;
  });

  // Endereço e CEP da abertura. Enquanto a pessoa não mexe no CEP, acompanham o formulário (dados que chegam depois)
  const abertura = useRef<{ cep: string; campos: Valores }>({ cep: '', campos: {} });
  useEffect(() => {
    if (mexeu) return;
    abertura.current = {
      cep: digitos,
      campos: Object.fromEntries(CAMPOS.map((c) => [c, texto(enderecoAtual.current?.[c])])),
    };
  }, [digitos, mexeu]);

  // Valores que as buscas gravaram: podem ser trocados ou limpos por uma busca nova
  const preenchidos = useRef<Valores>({});
  const tratadoPara = useRef<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  let estado: 'buscando' | 'falha' | 'pronto' | null = null;
  if (mexeu && completo) {
    if (consulta.isFetching) estado = 'buscando';
    else if (consulta.isError) estado = 'falha';
    else if (consulta.isSuccess) estado = 'pronto';
  }
  const resultado = estado === 'pronto' ? consulta.data : undefined;

  useEffect(() => {
    if (estado !== 'pronto' && estado !== 'falha') return;
    const chave = `${digitos}:${estado}`;
    if (tratadoPara.current === chave) return;
    tratadoPara.current = chave;
    const atualDe = (campo: CampoEnderecoCep) => texto(enderecoAtual.current?.[campo]);
    const daBusca = (campo: CampoEnderecoCep, atual: string) =>
      preenchidos.current[campo] !== undefined && atual === preenchidos.current[campo];
    const daAbertura = (campo: CampoEnderecoCep, atual: string) =>
      digitos !== abertura.current.cep && atual !== '' && atual === abertura.current.campos[campo];

    // CEP inexistente ou falha: tira o que a busca anterior tinha posto e a pessoa não alterou
    if (estado === 'falha' || !resultado) {
      for (const campo of CAMPOS) {
        if (daBusca(campo, atualDe(campo))) aoPreencher(campo, '');
      }
      preenchidos.current = {};
      const msg = estado === 'falha' ? 'Não foi possível buscar o endereço. Preencha os campos manualmente.' : 'CEP não encontrado.';
      setAviso({ digitos, visivel: msg, anuncio: msg, erro: true });
      return;
    }

    const gravados: CampoEnderecoCep[] = [];
    const mantidos: CampoEnderecoCep[] = [];
    for (const campo of CAMPOS) {
      const atual = atualDe(campo);
      const novo = resultado.endereco[campo];
      if (atual !== '' && !daBusca(campo, atual) && !daAbertura(campo, atual)) {
        if (atual !== novo) mantidos.push(campo);
        continue;
      }
      // CEP geral da cidade vem sem logradouro e bairro: o valor antigo sai, para não ficar endereço de outro CEP
      if (atual !== novo) aoPreencher(campo, novo);
      if (novo) {
        preenchidos.current[campo] = novo;
        gravados.push(campo);
      } else {
        delete preenchidos.current[campo];
      }
    }

    const partes: string[] = [];
    if (resultado.origem === 'brasilapi' && gravados.length) partes.push('Confira o endereço preenchido.');
    if (mantidos.length) partes.push(`Mantido o valor atual em ${lista(mantidos.map((c) => ROTULOS[c]))}.`);
    const anuncio = [gravados.length ? 'Endereço preenchido a partir do CEP.' : 'Nenhum campo do endereço foi alterado.', ...partes].join(' ');
    setAviso({ digitos, visivel: partes.join(' ') || undefined, anuncio });
    if (gravados.length && document.activeElement === refCep.current) refNumero.current?.focus();
  }, [estado, resultado, digitos, aoPreencher, refNumero]);

  const atual = completo && aviso?.digitos === digitos ? aviso : null;
  const buscando = estado === 'buscando';
  // Erro da validação do formulário vem primeiro; depois o da busca (inexistente ou falha), no mesmo estilo
  const erroBusca = !buscando && atual?.erro ? atual.visivel : undefined;
  const dica = buscando ? 'Buscando o endereço...' : atual?.erro ? undefined : atual?.visivel;

  return (
    <>
      <CepInput
        ref={refCep}
        label={label}
        value={value}
        onChange={(cep) => {
          setMexeu(true);
          onChange(cep);
        }}
        error={error ?? erroBusca}
        hint={dica}
        containerClassName={containerClassName}
      />
      <span role="status" className="sr-only">
        {buscando ? '' : (atual?.anuncio ?? '')}
      </span>
    </>
  );
};

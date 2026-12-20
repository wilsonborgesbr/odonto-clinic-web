import { useEffect, useRef, useState } from 'react';
import { deCentavos } from '../lib/dinheiro';
import { formatCurrency } from '../lib/utils';
import { useBuscarValorSugerido } from '../services/procedimentoService';
import type { NomeProcedimentoEnum, Paciente, Procedimento, ValorSugeridoDTO } from '../types';

export type FormaCobranca = 'CONVENIO' | 'PARTICULAR';

interface Args {
  paciente: Paciente | undefined;
  initial: Procedimento | null;
  pacienteId: string;
  nomeProcedimento: NomeProcedimentoEnum;
  valor: number | undefined;
  setValor: (v: number) => void;
}

/**
 * Convênio do procedimento (contrato-tabela-convenio, seção 4). Paciente CONVENIO: sempre pelo convênio (o servidor
 * aplica o do paciente). MISTO com convênio: escolha entre Particular e Convênio, Convênio por padrão no cadastro.
 * Com Convênio, o valor vem da tabela ao escolher o procedimento, sem sobrescrever um valor digitado.
 */
export const useValorConvenio = ({ paciente, initial, pacienteId, nomeProcedimento, valor, setValor }: Args) => {
  const tipo = paciente?.tipoPaciente;
  const convenioDoPaciente = paciente?.convenioId || null;
  const temConvenio = tipo === 'CONVENIO' || (tipo === 'MISTO' && !!convenioDoPaciente) || !!initial?.convenioId;
  const podeEscolher = temConvenio && tipo !== 'CONVENIO';

  const formaInicial: FormaCobranca | null = initial?.id ? (initial.convenioId ? 'CONVENIO' : 'PARTICULAR') : null;
  const [escolha, setEscolha] = useState<FormaCobranca | null>(formaInicial);
  const forma: FormaCobranca =
    tipo === 'CONVENIO' ? 'CONVENIO' : !temConvenio ? 'PARTICULAR' : (escolha ?? 'CONVENIO');
  const convenioId = forma === 'CONVENIO' ? (initial?.convenioId || convenioDoPaciente) : null;

  // Na edição, só sugere quando o procedimento ou a forma mudam: o valor gravado é o retrato do preço.
  const deveSugerir =
    !!paciente && forma === 'CONVENIO' && !!convenioId &&
    (!initial?.id || nomeProcedimento !== initial.nomeProcedimento || (formaInicial ?? forma) !== forma);

  const buscar = useBuscarValorSugerido();
  const [sugestao, setSugestao] = useState<ValorSugeridoDTO | null>(null);
  const ultimoSugerido = useRef<number | null>(null);
  const valorAtual = useRef(valor);
  const setValorRef = useRef(setValor);
  useEffect(() => {
    valorAtual.current = valor;
    setValorRef.current = setValor;
  });

  useEffect(() => {
    if (!deveSugerir || !convenioId) {
      setSugestao(null);
      return;
    }
    let ativo = true;
    void buscar({ pacienteId, nomeProcedimento, convenioId }).then((dto) => {
      if (!ativo) return;
      setSugestao(dto);
      const atual = valorAtual.current ?? 0;
      const livre = atual === 0 || atual === ultimoSugerido.current;
      const novo = dto?.valorCentavos != null ? deCentavos(dto.valorCentavos) : null;
      if (livre) setValorRef.current(novo ?? 0);
      ultimoSugerido.current = novo;
    });
    return () => {
      ativo = false;
    };
  }, [deveSugerir, convenioId, pacienteId, nomeProcedimento, buscar]);

  const nomeConvenio = sugestao?.convenioNome ? `do convênio ${sugestao.convenioNome}` : 'do convênio';
  const sugerido = sugestao?.valorCentavos != null ? deCentavos(sugestao.valorCentavos) : null;
  const aviso = !sugestao || forma !== 'CONVENIO'
    ? null
    : sugerido == null
      ? `Procedimento fora da tabela ${nomeConvenio}. Informe o valor.`
      : sugerido === (valor ?? 0)
        ? `Valor da tabela ${nomeConvenio}.`
        : `Valor da tabela ${nomeConvenio}: ${formatCurrency(sugerido)}.`;

  // Misto: ao passar de Convênio para Particular, o valor da tabela não editado é limpo
  const setForma = (nova: FormaCobranca) => {
    if (nova === 'PARTICULAR' && forma === 'CONVENIO' && ultimoSugerido.current != null && (valor ?? 0) === ultimoSugerido.current) {
      setValor(0);
      ultimoSugerido.current = null;
    }
    setEscolha(nova);
  };

  return { temConvenio, podeEscolher, forma, setForma, convenioId, aviso };
};

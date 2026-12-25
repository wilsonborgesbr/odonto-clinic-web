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
  /** Vazio enquanto nada foi escolhido: a forma de cobrança já aparece, sem sugerir valor. */
  nomeProcedimento: NomeProcedimentoEnum | '';
  valor: number | undefined;
  setValor: (v: number) => void;
  /** Lança sempre como particular (paciente misto no lançamento rápido); paciente CONVENIO continua pelo convênio. */
  somenteParticular?: boolean;
}

/**
 * Convênio do procedimento (contrato-tabela-convenio, seção 4). Paciente CONVENIO: sempre pelo convênio (o servidor
 * aplica o do paciente). MISTO com convênio: escolha entre Particular e Convênio, Convênio por padrão no cadastro.
 * O valor vem da tabela do convênio ou da tabela particular da clínica (seção 8) ao escolher o procedimento, sem
 * sobrescrever um valor digitado.
 */
export const useValorConvenio = ({ paciente, initial, pacienteId, nomeProcedimento, valor, setValor, somenteParticular = false }: Args) => {
  const tipo = paciente?.tipoPaciente;
  const convenioDoPaciente = paciente?.convenioId || null;
  const temConvenio = tipo === 'CONVENIO' || (tipo === 'MISTO' && !!convenioDoPaciente) || !!initial?.convenioId;
  const podeEscolher = temConvenio && tipo !== 'CONVENIO' && !somenteParticular;

  const formaInicial: FormaCobranca | null = initial?.id ? (initial.convenioId ? 'CONVENIO' : 'PARTICULAR') : null;
  const [escolha, setEscolha] = useState<FormaCobranca | null>(formaInicial);
  const forma: FormaCobranca =
    tipo === 'CONVENIO' ? 'CONVENIO' : !temConvenio || somenteParticular ? 'PARTICULAR' : (escolha ?? 'CONVENIO');
  const convenioId = forma === 'CONVENIO' ? (initial?.convenioId || convenioDoPaciente) : null;

  // Na edição, só sugere quando o procedimento ou a forma mudam: o valor gravado é o retrato do preço.
  const deveSugerir =
    !!paciente && !!nomeProcedimento && (forma === 'PARTICULAR' || !!convenioId) &&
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
    if (!deveSugerir || !nomeProcedimento) {
      setSugestao(null);
      return;
    }
    let ativo = true;
    // Particular: a tabela da clínica; misto em Particular avisa o servidor para ignorar o convênio do paciente
    const pedido = convenioId ? { convenioId } : temConvenio ? { particular: true } : {};
    void buscar({ pacienteId, nomeProcedimento, ...pedido }).then((dto) => {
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
  }, [deveSugerir, convenioId, temConvenio, pacienteId, nomeProcedimento, buscar]);

  const tabela =
    sugestao?.origem === 'PARTICULAR' || forma === 'PARTICULAR'
      ? 'particular'
      : sugestao?.convenioNome ? `do convênio ${sugestao.convenioNome}` : 'do convênio';
  const sugerido = sugestao?.valorCentavos != null ? deCentavos(sugestao.valorCentavos) : null;
  const aviso = !sugestao
    ? null
    : sugerido == null
      ? forma === 'CONVENIO' ? `Procedimento fora da tabela ${tabela}. Informe o valor.` : null
      : sugerido === (valor ?? 0)
        ? `Valor da tabela ${tabela}.`
        : `Valor da tabela ${tabela}: ${formatCurrency(sugerido)}.`;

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

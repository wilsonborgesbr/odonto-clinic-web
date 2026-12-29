/** Monta o conteúdo do PDF. Enviado: só o retrato gravado no envio. Rascunho: os cadastros de agora. */
import { deCentavos, paraCentavos } from '../../../lib/dinheiro';
import { NOME_FORMA_PAGAMENTO } from '../../../lib/formaPagamento';
import { hojeBrasilIso } from '../../../lib/fusoBrasil';
import { dividirSaldo, ErroCalculo, somarMeses } from '../../../lib/orcamento';
import type { DadosClinica } from '../../../services/dadosClinicaService';
import type { ModeloOrcamentoPdf } from '../../../lib/orcamentoPdf';
import { dividirParcelas } from '../../../lib/parcelamento';
import { regiaoLabel } from '../../../lib/procedimentoLabels';
import { formatCnpj, formatCpf, formatCro, formatDate, formatPhone } from '../../../lib/utils';
import type { Endereco, ItemOrcamento, Orcamento } from '../../../types';
import { dinheiro, localDoItem, nomeDoItem, numeroOrcamento } from './comum';

/** Cadastros lidos na hora para o rascunho, que ainda não tem retrato. */
export interface CadastrosDoRascunho {
  pacienteNome: string;
  clinica: {
    nome: string;
    documento: string | null;
    telefone: string | null;
    email: string | null;
    endereco: Endereco | null;
  };
  dentistas: Map<string, { nome: string; cro: string }>;
  convenios: Map<string, string>;
}

/** Como o documento do estabelecimento sai no PDF; null quando o cadastro não tem um completo. */
export const identificacaoDe = (documento: string | null | undefined): { sigla: 'CNPJ' | 'CPF'; numero: string } | null => {
  // O CNPJ pode ter letras; o CPF, não
  const c = (documento ?? '').replace(/[^0-9a-z]/gi, '');
  if (c.length === 14) return { sigla: 'CNPJ', numero: formatCnpj(c) };
  // Consultório de dentista autônomo: o documento é o CPF do próprio profissional
  if (c.length === 11) return { sigla: 'CPF', numero: formatCpf(c) };
  return null;
};

export const documentoDoCadastro = (c: DadosClinica): string | null => (c.tipoPessoa === 'PF' ? c.cpf : c.cnpj) ?? null;

const linhaDoDocumento = (documento: string | null): string => {
  const i = identificacaoDe(documento);
  return i ? `${i.sigla} ${i.numero}` : '';
};

export const linhaDoEndereco = (e: Endereco | null): string => {
  if (!e) return '';
  const cidade = [e.cidade, e.estado].filter(Boolean).join('/');
  return [e.logradouro, e.numero, e.complemento, e.bairro, cidade].filter(Boolean).join(', ');
};

const percentual = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

/** "Entrada de R$ X em D e saldo de R$ Y em N parcelas..."; null quando não há o que cobrar. */
export const textoPagamento = (o: Orcamento): string | null => {
  const p = o.pagamento;
  const total = o.totalCentavos;
  if (!p || total <= 0) return null;
  const forma = p.formaPagamento ? `, por ${NOME_FORMA_PAGAMENTO[p.formaPagamento]}` : '';
  const entrada = p.entradaCentavos ?? 0;
  const n = p.numeroParcelas;
  const saldo = total - entrada;
  const textoEntrada =
    entrada > 0
      ? `Entrada de ${dinheiro(entrada)}${p.vencimentoEntrada ? ` em ${formatDate(p.vencimentoEntrada)}` : ''}`
      : '';
  if (!n || saldo <= 0) return textoEntrada ? `${textoEntrada}${forma}.` : null;

  let valores: number[];
  try {
    valores = dividirSaldo(saldo, n);
  } catch (err) {
    if (!(err instanceof ErroCalculo)) throw err;
    // Rascunho com parcelas demais para o saldo: mostra o que se sabe, sem valor de parcela
    valores = dividirParcelas(deCentavos(saldo), n).map(paraCentavos);
  }
  const primeiro = p.primeiroVencimento;
  let vencimentos = '';
  if (primeiro) {
    const datas = Array.from({ length: n }, (_, i) => formatDate(somarMeses(primeiro, i)));
    if (n === 1) vencimentos = `, com vencimento em ${datas[0]}`;
    else if (n <= 6) vencimentos = `, com vencimentos em ${datas.slice(0, -1).join(', ')} e ${datas[n - 1]}`;
    else vencimentos = `, com vencimentos mensais de ${datas[0]} a ${datas[n - 1]}`;
  }
  if (n === 1) {
    return textoEntrada
      ? `${textoEntrada} e saldo de ${dinheiro(saldo)} em 1 parcela${forma}${vencimentos}.`
      : `Pagamento único de ${dinheiro(saldo)}${forma}${vencimentos}.`;
  }
  const ultima = valores[valores.length - 1];
  const parcelas =
    ultima === valores[0]
      ? `${n} parcelas de ${dinheiro(valores[0])}`
      : `${n - 1} ${n === 2 ? 'parcela' : 'parcelas'} de ${dinheiro(valores[0])} e 1 de ${dinheiro(ultima)}`;
  const inicio = textoEntrada ? `${textoEntrada} e saldo de ${dinheiro(saldo)} em ` : `${dinheiro(saldo)} em `;
  return `${inicio}${parcelas}${forma}${vencimentos}.`;
};

/** Sem `cadastros`, usa o retrato do envio (que o chamador já garantiu existir). */
export const modeloDoPdf = (
  o: Orcamento,
  cadastros: CadastrosDoRascunho | null,
): Omit<ModeloOrcamentoPdf, 'logo'> => {
  const r = o.retrato;
  const clinica = cadastros?.clinica ?? {
    nome: r?.clinicaNome ?? '',
    documento: r?.clinicaDocumento ?? null,
    telefone: r?.clinicaTelefone ?? null,
    email: r?.clinicaEmail ?? null,
    endereco: r?.clinicaEndereco ?? null,
  };
  const item = (i: ItemOrcamento) => {
    const atual = i.dentistaId ? cadastros?.dentistas.get(i.dentistaId) : undefined;
    const nome = cadastros ? atual?.nome : i.dentistaNome;
    const cro = cadastros ? atual?.cro : i.dentistaCro;
    return {
      procedimento: nomeDoItem(cadastros ? { nomeProcedimento: i.nomeProcedimento } : i),
      local: localDoItem(i) || (i.regiao ? `Região: ${regiaoLabel[i.regiao]}` : ''),
      profissional: nome ?? '',
      cro: cro ? formatCro(cro) : '',
      valor: dinheiro(i.valorCentavos),
      convenio: i.convenioId
        ? ((cadastros ? cadastros.convenios.get(i.convenioId) : i.convenioNome) ?? 'Convênio')
        : null,
    };
  };
  const rascunho = o.status === 'RASCUNHO';
  const telefone = clinica.telefone ? formatPhone(clinica.telefone) : '';
  return {
    numero: numeroOrcamento(o.numero),
    versao: o.versao,
    rascunho,
    data: formatDate(rascunho ? hojeBrasilIso() : (o.enviadoEm ?? hojeBrasilIso())),
    validade: formatDate(o.validade),
    clinica: {
      nome: clinica.nome,
      linhas: [
        linhaDoDocumento(clinica.documento),
        linhaDoEndereco(clinica.endereco),
        [telefone, clinica.email].filter(Boolean).join(' · '),
      ].filter(Boolean),
    },
    pacienteNome: cadastros?.pacienteNome ?? r?.pacienteNome ?? '',
    previsaoInicio: o.previsaoInicio ? formatDate(o.previsaoInicio) : null,
    previsaoTermino: o.previsaoTermino ? formatDate(o.previsaoTermino) : null,
    itens: o.itens.map(item),
    subtotal: dinheiro(o.subtotalCentavos),
    desconto:
      o.descontoCentavos > 0
        ? {
            rotulo:
              o.desconto?.tipo === 'PERCENTUAL' ? `Desconto (${percentual.format(o.desconto.valor / 100)}%)` : 'Desconto',
            valor: dinheiro(o.descontoCentavos),
          }
        : null,
    total: dinheiro(o.totalCentavos),
    pagamento: textoPagamento(o),
    observacoes: o.observacoes,
  };
};

/**
 * PDF do orçamento (docs/plano-orcamento-paciente.md, seções 8 e 11). Gerado no navegador, sempre em tema claro.
 * O documento não leva CPF nem telefone do paciente, nem quem concedeu o desconto.
 */
import type { jsPDF } from 'jspdf';
import { carregar } from './exportacao';
import { desenharLogoClinica, type LogoPdf } from './pdfCabecalho';

/** Texto aprovado, literal: sai em todo orçamento, separado das observações da clínica. */
export const TEXTO_FIXO_ORCAMENTO =
  'Os valores são válidos até a data indicada. O plano de tratamento poderá ser revisto caso a avaliação clínica ' +
  'identifique nova necessidade, mediante novo orçamento e concordância do paciente. Este documento não constitui ' +
  'promessa de resultado.';

const MARCA_RASCUNHO = 'Rascunho, sem validade';

export interface ItemPdf {
  procedimento: string;
  /** Dente, faces ou região; vazio quando não há. */
  local: string;
  profissional: string;
  cro: string;
  valor: string;
  /** Nome do convênio; null para item particular. */
  convenio: string | null;
}

/** Tudo já formatado: o desenho não faz conta nem busca dado. */
export interface ModeloOrcamentoPdf {
  numero: string;
  versao: number;
  rascunho: boolean;
  /** Data de envio; no rascunho, a de geração. */
  data: string;
  validade: string;
  clinica: { nome: string; linhas: string[] };
  pacienteNome: string;
  previsaoInicio: string | null;
  previsaoTermino: string | null;
  itens: ItemPdf[];
  subtotal: string;
  desconto: { rotulo: string; valor: string } | null;
  total: string;
  /** Condições em texto corrido; null quando não há o que cobrar do paciente. */
  pagamento: string | null;
  observacoes: string | null;
  logo: LogoPdf | null;
}

export const nomeArquivoOrcamento = (numero: string, versao: number): string => `orcamento-${numero}-v${versao}.pdf`;

// A fonte padrão do PDF (WinAnsi) cobre o português; o que ficar fora dela sai ilegível e é trocado
const FORA_DA_FONTE = /[^\n\x20-\x7E -ÿŒœŠšŸŽžƒˆ˜–—‘’‚“”„†‡•…‰‹›€™]/g;
const limpar = (texto: string): string =>
  texto.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(/−/g, '-').replace(FORA_DA_FONTE, '');

const TINTA: [number, number, number] = [11, 18, 32];
const CINZA: [number, number, number] = [71, 85, 105];
const LINHA: [number, number, number] = [203, 213, 225];

const MARGEM = 16;
/** Faixa reservada ao rodapé. */
const RODAPE = 18;

type Bibliotecas = Pick<typeof import('jspdf'), 'jsPDF' | 'GState'> & {
  autoTable: typeof import('jspdf-autotable').default;
};

/** Antes de qual linha de qual tabela forçar a página nova; null segue o fluxo. */
type Quebra = { tabela: 'particular' | 'convenio'; antes: number } | null;

interface Desenho {
  doc: jsPDF;
  /** A página do fim (assinaturas, ou observações no rascunho) tem ao menos um item. */
  comItem: boolean;
  /** E tem o total do paciente. */
  comTotal: boolean;
}

const desenhar = (
  { jsPDF, GState, autoTable }: Bibliotecas,
  modelo: ModeloOrcamentoPdf,
  quebra: Quebra,
  repetirTotal: boolean,
): Desenho => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const titulo = `Orçamento ${modelo.numero}, versão ${modelo.versao}`;
  doc.setProperties({ title: titulo, subject: 'Orçamento', creator: 'Bokka' });
  const largura = doc.internal.pageSize.getWidth();
  const altura = doc.internal.pageSize.getHeight();
  const util = largura - MARGEM * 2;
  const direita = largura - MARGEM;
  const limite = altura - RODAPE;
  let y = 0;

  const fonte = (tamanho: number, negrito = false, cor = TINTA) => {
    doc.setFont('helvetica', negrito ? 'bold' : 'normal');
    doc.setFontSize(tamanho);
    doc.setTextColor(...cor);
  };
  /** Abre outra página quando o bloco não cabe no que resta desta. */
  const garantir = (necessario: number) => {
    if (y + necessario > limite) {
      doc.addPage();
      y = MARGEM + 4;
    }
  };
  const quebrar = (texto: string, larguraMax: number): string[] => doc.splitTextToSize(limpar(texto), larguraMax);

  /** Texto corrido, linha a linha, podendo continuar na página seguinte. */
  const paragrafo = (texto: string, tamanho = 9.5) => {
    fonte(tamanho);
    for (const linha of quebrar(texto, util - 1)) {
      garantir(4.6);
      doc.text(linha, MARGEM, y);
      y += 4.6;
    }
  };
  const tituloDeSecao = (texto: string, seguinte = 12) => {
    fonte(10.5, true);
    const linhas = quebrar(texto, util);
    // O título não fica sozinho no pé da página
    garantir(linhas.length * 5 + seguinte);
    doc.text(linhas, MARGEM, y);
    y += linhas.length * 5;
  };

  // ── Cabeçalho: clínica à esquerda, identificação do orçamento à direita ──
  const larguraLogo = desenharLogoClinica(doc, modelo.logo, { x: MARGEM, centroY: 23, alturaMax: 18, larguraMax: 40 });
  const xClinica = larguraLogo ? MARGEM + larguraLogo + 5 : MARGEM;
  const larguraClinica = direita - 62 - xClinica;
  let yClinica = 18;
  fonte(13, true);
  const nome = quebrar(modelo.clinica.nome, larguraClinica);
  doc.text(nome, xClinica, yClinica);
  yClinica += (nome.length - 1) * 5.4 + 5;
  fonte(8.5, false, CINZA);
  for (const linha of modelo.clinica.linhas) {
    const partes = quebrar(linha, larguraClinica);
    doc.text(partes, xClinica, yClinica);
    yClinica += partes.length * 3.9;
  }

  fonte(15, true);
  doc.text('ORÇAMENTO', direita, 18, { align: 'right' });
  fonte(9);
  doc.text(`Nº ${modelo.numero} · versão ${modelo.versao}`, direita, 23.5, { align: 'right' });
  doc.text(`${modelo.rascunho ? 'Gerado' : 'Emitido'} em ${modelo.data}`, direita, 27.8, { align: 'right' });
  const selo = modelo.rascunho ? MARCA_RASCUNHO : `Válido até ${modelo.validade}`;
  fonte(9.5, true);
  const larguraSelo = doc.getTextWidth(selo) + 6;
  doc.setDrawColor(...TINTA);
  doc.setLineWidth(0.3);
  doc.roundedRect(direita - larguraSelo, 31, larguraSelo, 7, 1, 1, 'S');
  doc.text(selo, direita - 3, 35.7, { align: 'right' });

  y = Math.max(42, yClinica + 1);
  doc.setLineWidth(0.6);
  doc.line(MARGEM, y, direita, y);
  y += 7;

  // ── Paciente e previsões ──
  fonte(10, true);
  doc.text('Paciente:', MARGEM, y);
  const xNome = MARGEM + doc.getTextWidth('Paciente: ') + 0.5;
  fonte(10);
  const paciente = quebrar(modelo.pacienteNome, direita - xNome);
  doc.text(paciente, xNome, y);
  y += paciente.length * 4.8;
  const previsoes = [
    modelo.previsaoInicio ? `Previsão de início: ${modelo.previsaoInicio}` : '',
    modelo.previsaoTermino ? `Previsão de término: ${modelo.previsaoTermino}` : '',
  ].filter(Boolean);
  if (previsoes.length) paragrafo(previsoes.join('     '), 10);
  y += 2;

  // ── Itens ──
  let paginaDoUltimoItem = 0;
  const trecho = (itens: ItemPdf[]) => {
    autoTable(doc, {
      startY: y,
      margin: { left: MARGEM, right: MARGEM, top: MARGEM, bottom: RODAPE },
      head: [['Nº', 'Procedimento', 'Dente / faces', 'Profissional', 'Valor']],
      body: itens.map((i) => [
        // A posição no orçamento, para o paciente indicar o que aprova
        String(modelo.itens.indexOf(i) + 1),
        limpar(i.procedimento),
        limpar(i.local),
        limpar([i.profissional, i.cro].filter(Boolean).join('\n')),
        limpar(i.valor),
      ]),
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 9, cellPadding: { top: 1.8, bottom: 1.8, left: 0, right: 2 }, textColor: TINTA },
      headStyles: { fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 9 },
        1: { cellWidth: util * 0.36 - 9, fontStyle: 'bold' },
        2: { cellWidth: util * 0.24 },
        3: { cellWidth: util * 0.25 },
        // Sem recuo à direita: a coluna termina no mesmo alinhamento dos totais
        4: { cellWidth: util * 0.15, halign: 'right', cellPadding: { top: 1.8, bottom: 1.8, left: 0, right: 0 } },
      },
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      didParseCell: (c) => {
        if (c.section === 'head' && c.column.index === 4) {
          c.cell.styles.halign = 'right';
          c.cell.styles.cellPadding = { top: 1.8, bottom: 1.8, left: 0, right: 0 };
        }
      },
      // Só filetes horizontais
      didDrawCell: (c) => {
        doc.setDrawColor(...(c.section === 'head' ? TINTA : LINHA));
        doc.setLineWidth(0.2);
        doc.line(c.cell.x, c.cell.y + c.cell.height, c.cell.x + c.cell.width, c.cell.y + c.cell.height);
      },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  };
  const novaPagina = () => {
    doc.addPage();
    y = MARGEM + 4;
  };
  const tabela = (itens: ItemPdf[], nome: 'particular' | 'convenio') => {
    const antes = quebra?.tabela === nome ? quebra.antes : null;
    if (antes === null) {
      trecho(itens);
    } else {
      if (antes > 0) trecho(itens.slice(0, antes));
      novaPagina();
      trecho(itens.slice(antes));
    }
    paginaDoUltimoItem = doc.getCurrentPageInfo().pageNumber;
  };

  const particulares = modelo.itens.filter((i) => i.convenio === null);
  const deConvenio = modelo.itens.filter((i) => i.convenio !== null);
  if (particulares.length) tabela(particulares, 'particular');

  // ── Totais ──
  const xTotais = direita - 74;
  const linhaDeTotal = (rotulo: string, valor: string) => {
    fonte(9.5);
    doc.text(rotulo, xTotais, y);
    doc.text(limpar(valor), direita, y, { align: 'right' });
    y += 5;
  };
  garantir(24);
  y += 6;
  if (particulares.length) {
    linhaDeTotal('Subtotal', modelo.subtotal);
    if (modelo.desconto) linhaDeTotal(modelo.desconto.rotulo, `- ${modelo.desconto.valor}`);
    doc.setDrawColor(...TINTA);
    doc.setLineWidth(0.3);
    doc.line(xTotais, y - 3, direita, y - 3);
    y += 2.5;
  }
  fonte(12, true);
  const paginaDoTotal = doc.getCurrentPageInfo().pageNumber;
  doc.text('Total do paciente', xTotais, y);
  doc.text(limpar(modelo.total), direita, y, { align: 'right' });
  y += 9;

  // ── Convênio em bloco separado ──
  if (deConvenio.length) {
    const nomes = [...new Set(deConvenio.map((i) => i.convenio).filter(Boolean))].join(', ');
    tituloDeSecao(`A cargo do convênio, sujeito à autorização${nomes ? `: ${nomes}` : ''}`, 22);
    y -= 3;
    tabela(deConvenio, 'convenio');
    y += 5;
    paragrafo('Estes itens não integram o total do paciente.');
    y += 3;
  }

  if (modelo.pagamento) {
    tituloDeSecao('Condições de pagamento');
    paragrafo(modelo.pagamento);
    y += 3;
  }

  tituloDeSecao('Observações');
  if (modelo.observacoes?.trim()) {
    paragrafo(modelo.observacoes.trim());
    y += 2;
  }
  // O texto aprovado fica inteiro na mesma página
  fonte(9.5);
  garantir(quebrar(TEXTO_FIXO_ORCAMENTO, util - 1).length * 4.6);
  paragrafo(TEXTO_FIXO_ORCAMENTO);

  // Quando a lista não cabe junto, o total reaparece na última página
  const totalRepetido = () => {
    fonte(12, true);
    doc.text('Total do paciente', xTotais, y + 3);
    doc.text(limpar(modelo.total), direita, y + 3, { align: 'right' });
    y += 8;
  };
  if (repetirTotal && modelo.rascunho) {
    garantir(8);
    totalRepetido();
  }

  // ── Resposta e assinaturas (só no enviado): caixa e linhas na mesma página ──
  if (!modelo.rascunho) {
    const ALTURA_CAIXA = 18;
    const ALTURA_ASSINATURAS = 34;
    y += 2;
    garantir(ALTURA_CAIXA + 6 + ALTURA_ASSINATURAS + (repetirTotal ? 8 : 0));
    if (repetirTotal) totalRepetido();
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGEM, y, util, ALTURA_CAIXA, 1.5, 1.5, 'S');
    fonte(9.5, true);
    doc.text('Resposta do paciente', MARGEM + 4, y + 6.5);
    fonte(9.5);
    doc.text(
      '(   ) Aprovo integralmente     (   ) Aprovo somente os itens: ____________________     (   ) Não aprovo',
      MARGEM + 4,
      y + 13,
    );
    y = Math.max(y + ALTURA_CAIXA + 6, limite - ALTURA_ASSINATURAS);
    doc.text('Local e data: ______________________________, ____/____/________', MARGEM, y + 6);
    const larguraAssinatura = (util - 14) / 2;
    const responsavel = modelo.itens.find((i) => i.profissional);
    const assinatura = (x: number, rotulo: string, quem: string) => {
      doc.setDrawColor(...TINTA);
      doc.line(x, y + 21, x + larguraAssinatura, y + 21);
      fonte(9);
      doc.text([rotulo, ...quebrar(quem, larguraAssinatura).slice(0, 2)], x + larguraAssinatura / 2, y + 25, { align: 'center' });
    };
    assinatura(MARGEM, 'Paciente ou responsável legal', modelo.pacienteNome);
    assinatura(
      MARGEM + larguraAssinatura + 14,
      'Profissional responsável',
      responsavel ? [responsavel.profissional, responsavel.cro].filter(Boolean).join(' · ') : '',
    );
  }

  const fim = doc.getCurrentPageInfo().pageNumber;

  // ── Rodapé e marca de rascunho em todas as páginas ──
  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    fonte(8, false, CINZA);
    // Da segunda página em diante não há cabeçalho: o rodapé diz de quem é o documento
    const identificacao =
      p === 1 ? titulo : `${titulo} · ${modelo.clinica.nome} · Paciente: ${modelo.pacienteNome}`;
    doc.text(quebrar(identificacao, util - 28)[0] ?? titulo, MARGEM, altura - 9);
    doc.text(`Página ${p} de ${paginas}`, direita, altura - 9, { align: 'right' });
    if (modelo.rascunho) {
      doc.saveGraphicsState();
      doc.setGState(new GState({ opacity: 0.12 }));
      fonte(42, true);
      // Com rotação, o `align` do jsPDF desloca o texto: o início é calculado a partir do centro da página
      const marca = MARCA_RASCUNHO.toUpperCase();
      const meia = doc.getTextWidth(marca) / 2;
      const rad = (35 * Math.PI) / 180;
      doc.text(marca, largura / 2 - meia * Math.cos(rad), altura / 2 + meia * Math.sin(rad), { angle: 35 });
      doc.restoreGraphicsState();
    }
  }

  return { doc, comItem: paginaDoUltimoItem === fim, comTotal: repetirTotal || paginaDoTotal === fim };
};

export const gerarOrcamentoPdf = async (modelo: ModeloOrcamentoPdf): Promise<Blob> => {
  const [{ jsPDF, GState }, { default: autoTable }] = await Promise.all([
    carregar(() => import('jspdf')),
    carregar(() => import('jspdf-autotable')),
  ]);
  const libs = { jsPDF, GState, autoTable };
  const particulares = modelo.itens.filter((i) => i.convenio === null).length;
  const deConvenio = modelo.itens.length - particulares;

  // A última página nunca sai só com total ou assinaturas: leva junto ao menos o último item e o total
  let desenho = desenhar(libs, modelo, null, false);
  if (!desenho.comItem || !desenho.comTotal) {
    if (particulares) desenho = desenhar(libs, modelo, { tabela: 'particular', antes: particulares - 1 }, false);
    // Lista de convênio longa demais para acompanhar o total: leva o último item dela e repete o total
    if ((!desenho.comItem || !desenho.comTotal) && deConvenio) {
      desenho = desenhar(libs, modelo, { tabela: 'convenio', antes: deConvenio - 1 }, true);
    }
  }
  return desenho.doc.output('blob');
};

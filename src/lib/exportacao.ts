/**
 * Geração de arquivos no navegador (CSV, Excel e PDF) a partir de um relatório tabular já montado.
 * Excel e PDF usam bibliotecas pesadas (write-excel-file e jspdf/jspdf-autotable, todas MIT), carregadas
 * por import() só no clique de exportar. Nada é enviado a servidor: o arquivo sai dos dados da tela.
 */

import iconeMarca from '../assets/marca/icone-k2-claro.svg';
import logotipoMarca from '../assets/marca/logotipo-L2-claro.svg';
import { dataHoraBrasil } from './fusoBrasil';
import { desenharLogoClinica, type LogoPdf } from './pdfCabecalho';
import { comGeradorCarregando } from './recargaPorArquivo';

/** A biblioteca de Excel/PDF não pôde ser baixada (sem internet, bloqueio de rede). */
export class ErroCarregarGerador extends Error {
  constructor() {
    super('Não foi possível carregar o gerador de arquivos.');
    this.name = 'ErroCarregarGerador';
  }
}

/** A falha já vira mensagem aqui; por isso o script de recarga do index.html não recarrega a página por ela. */
export const carregar = <T>(importar: () => Promise<T>): Promise<T> =>
  comGeradorCarregando(importar).catch(() => {
    throw new ErroCarregarGerador();
  });

/** `percentualPreciso`: até 2 casas (percentual de comissão, que aceita 37,55%); `percentual` mostra 1 casa. */
export type TipoColuna = 'texto' | 'data' | 'inteiro' | 'moeda' | 'percentual' | 'percentualPreciso';

export interface ColunaRelatorio {
  titulo: string;
  tipo: TipoColuna;
}

/** Célula: texto, número (moeda e contagem em unidades; percentual em 0-100), data AAAA-MM-DD (tipo 'data') ou vazio. */
export type CelulaRelatorio = string | number | null;

export type TomResumo = 'bom' | 'ruim' | 'neutro';

/** Tipo dos números do resumo em lista. */
export type TipoResumo = Exclude<TipoColuna, 'texto' | 'data'>;

/** Item do resumo em lista; `valor` null aparece como "Não se aplica" (ex.: margem sem receita). */
export interface ItemResumo {
  rotulo: string;
  valor: number | null;
  tipo: TipoResumo;
}

/**
 * Hierarquia visual de uma linha da tabela (PDF e Excel; o CSV ignora): título de grupo (`secao`), subtotal em negrito
 * (`subtotal`) e resultado final destacado (`destaque`). Usado pelo DRE.
 */
export type EstiloLinha = 'normal' | 'subtotal' | 'destaque' | 'secao';

/** Texto do resumo quando o número não existe (base zero). */
const SEM_VALOR_RESUMO = 'Não se aplica';

export interface RelatorioTabular {
  /** Ex.: "Produtividade" */
  titulo: string;
  /** Ex.: "Consultas realizadas · Outubro de 2026" */
  contexto: string;
  /** Ex.: "Outubro de 2026" (linha "Período:" do Excel) */
  periodo: string;
  nomeClinica?: string;
  /** Logotipo da clínica no cabeçalho do PDF; sem ele, o logotipo do Bokka. */
  logoClinica?: LogoPdf | null;
  geradoEm: Date;
  /** Rótulo e valor principal (ex.: "Total no período", 128). */
  resumoRotulo: string;
  resumoValor: number | null;
  resumoTipo: TipoResumo;
  /** Vários números lado a lado no PDF (Fluxo de caixa, DRE); quando existe, substitui o valor principal. */
  resumoLista?: ItemResumo[];
  /** Ex.: "+12,5%" (em destaque) e "vs mês anterior · período anterior: 114" (complemento). */
  variacaoDestaque?: string;
  variacaoComplemento?: string;
  variacaoTom?: TomResumo;
  colunas: ColunaRelatorio[];
  linhas: CelulaRelatorio[][];
  /** Linha final em negrito (Total ou "No período"). */
  total?: CelulaRelatorio[];
  /** Estilo de cada linha de `linhas` (mesmo índice); sem ele, todas normais. */
  estiloLinha?: EstiloLinha[];
  /** PDF deitado para tabelas largas (6 ou mais colunas). Padrão: em pé. */
  orientacao?: 'portrait' | 'landscape';
  /** Nome da aba do Excel. */
  aba: string;
  /** Texto do documento PDF (propriedade "Título"). */
  tituloDocumento: string;
  /** Aviso que precisa acompanhar o arquivo: depois da tabela no PDF, no Excel e no CSV. */
  nota?: string;
}

// ---------------------------------------------------------------- utilidades

/** "Gerado em" no horário de Brasília, o da clínica, qualquer que seja o fuso do computador. */
export const dataHoraBr = (d: Date): string => dataHoraBrasil(d);

const nfMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const nfInteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const nfPct = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nfPctPreciso = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const nfDecimal2 = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});

/**
 * Proteção contra injeção de fórmula (CSV e Excel): texto que começa com = + - @ (ou tab / retorno de carro)
 * seria interpretado como fórmula ao abrir no Excel ou no Sheets. Ganha o prefixo ' e vira texto. Vale só para
 * TEXTO: números e datas seguem numéricos (um negativo de verdade nunca passa por aqui).
 */
const INICIO_DE_FORMULA = /^[=+@\t\r-]/;
export const protegerTexto = (texto: string): string =>
  INICIO_DE_FORMULA.test(texto) ? `'${texto}` : texto;

const EH_DATA_ISO = /^[0-9]{4}-[0-9]{2}-[0-9]{2}/;

const dataBr = (iso: string): string => {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
};

/** Formatação para leitura humana (PDF). */
const textoCelula = (tipo: TipoColuna, v: CelulaRelatorio): string => {
  if (v == null || v === '' || (typeof v === 'number' && !Number.isFinite(v))) return '';
  if (typeof v === 'string') return tipo === 'data' && EH_DATA_ISO.test(v) ? dataBr(v) : v;
  if (tipo === 'moeda') return nfMoeda.format(v);
  if (tipo === 'percentual') return `${nfPct.format(v)}%`;
  if (tipo === 'percentualPreciso') return `${nfPctPreciso.format(v)}%`;
  if (tipo === 'inteiro') return nfInteiro.format(v);
  return String(v);
};

const textoResumo = (item: ItemResumo): string =>
  item.valor == null ? SEM_VALOR_RESUMO : textoCelula(item.tipo, item.valor);

export const slugArquivo = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const baixarBlob = (blob: Blob, nomeArquivo: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // O navegador pode ainda estar iniciando o download: libera depois
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
};

// ---------------------------------------------------------------- CSV

/** Escapa uma célula de TEXTO: protege fórmula, dobra aspas e envolve em aspas se tiver ; " ou quebra de linha. */
const celulaCsv = (original: string): string => {
  const texto = protegerTexto(original);
  return /[;"\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
};

const valorCsv = (tipo: TipoColuna, v: CelulaRelatorio): string => {
  // Vazio de verdade: ponto sem valor (sem expediente, futuro, sem base) ou número inválido
  if (v == null || v === '' || (typeof v === 'number' && !Number.isFinite(v))) return '';
  if (typeof v === 'string') {
    // Data AAAA-MM-DD vira dd/mm/aaaa (não é texto livre); o resto passa pela proteção de fórmula
    return tipo === 'data' && EH_DATA_ISO.test(v) ? dataBr(v) : celulaCsv(v);
  }
  // Números com vírgula decimal (padrão pt-BR do Excel), sem separador de milhar; negativos ficam como estão
  if (tipo === 'moeda' || tipo === 'percentual' || tipo === 'percentualPreciso') return nfDecimal2.format(v);
  return String(Math.round(v));
};

/** CSV pt-BR: separador ";", vírgula decimal, aspas quando preciso, BOM UTF-8 e quebra CRLF. Cabeçalho, dados e a nota. */
export const gerarCsv = (r: RelatorioTabular): Blob => {
  const cabecalho = r.colunas.map((c) => celulaCsv(c.titulo)).join(';');
  const linhas = r.linhas.map((linha) => linha.map((v, i) => valorCsv(r.colunas[i].tipo, v)).join(';'));
  const nota = r.nota ? ['', celulaCsv(r.nota)] : [];
  const conteudo = [cabecalho, ...linhas, ...nota].join('\r\n') + '\r\n';
  return new Blob(['﻿', conteudo], { type: 'text/csv;charset=utf-8' });
};

// ---------------------------------------------------------------- Excel

// Cores FIXAS DE PROPÓSITO, não migrar para tokens do tema: a planilha é um documento aberto fora do app e deve
// sair igual (papel claro) com o tema Claro ou Escuro. Este módulo não lê CSS, data-theme nem matchMedia.
const AZUL_CABECALHO = '#EAF1FF';
const TINTA = '#0B1220';
const VERMELHO_NEGATIVO = '#B91C1C';
const FAIXA_SECAO = '#F1F5F9';

const estiloXlsx = (estilo: EstiloLinha | undefined): Record<string, unknown> => {
  if (estilo === 'subtotal') return { fontWeight: 'bold' };
  if (estilo === 'destaque') return { fontWeight: 'bold', backgroundColor: AZUL_CABECALHO };
  if (estilo === 'secao') return { fontWeight: 'bold', backgroundColor: FAIXA_SECAO };
  return {};
};

const textoVariacaoXlsx = (r: RelatorioTabular): string =>
  r.variacaoDestaque
    ? `Variação: ${r.variacaoDestaque} ${r.variacaoComplemento ?? ''}`.trim()
    : (r.variacaoComplemento ?? '');

export const gerarXlsx = async (r: RelatorioTabular): Promise<Blob> => {
  const { default: writeExcelFile } = await carregar(() => import('write-excel-file/browser'));

  const formato = (tipo: TipoColuna): string | undefined => {
    if (tipo === 'moeda') return '"R$" #,##0.00';
    if (tipo === 'percentual') return '0.0%';
    if (tipo === 'percentualPreciso') return '0.00%';
    if (tipo === 'inteiro') return '0';
    if (tipo === 'data') return 'dd/mm/yyyy';
    return undefined;
  };

  // Texto livre (título, rótulos, nome da clínica...): sempre passa pela proteção contra fórmula
  const texto = (valor: string, extra: Record<string, unknown> = {}) => ({
    value: protegerTexto(valor),
    type: String,
    ...extra,
  });

  const celulaValor = (tipo: TipoColuna, v: CelulaRelatorio, extra: Record<string, unknown> = {}) => {
    // Célula realmente vazia (null): ponto sem expediente, futuro ou sem base; nunca 'null', 'NaN' ou '' como texto
    if (v == null || v === '' || (typeof v === 'number' && !Number.isFinite(v))) return null;
    if (tipo === 'data' && typeof v === 'string' && EH_DATA_ISO.test(v)) {
      const [a, m, d] = v.slice(0, 10).split('-').map(Number);
      // A biblioteca converte em UTC: meia-noite UTC dá um número de série inteiro, sem hora, em qualquer fuso
      return { value: new Date(Date.UTC(a, m - 1, d)), type: Date, format: formato(tipo), align: 'left', ...extra };
    }
    if (typeof v === 'string') return texto(v, { align: 'left', ...extra });
    const numero = tipo === 'percentual' || tipo === 'percentualPreciso' ? v / 100 : v;
    // Dinheiro negativo (ex.: prejuízo no Fluxo de caixa) em vermelho, com o sinal de menos
    const negativo = tipo === 'moeda' && v < 0 ? { textColor: VERMELHO_NEGATIVO } : {};
    return { value: numero, type: Number, format: formato(tipo), align: 'right', ...negativo, ...extra };
  };

  const negrito = { fontWeight: 'bold' } as const;
  const dados: unknown[][] = [
    [texto(`${r.titulo} · ${r.contexto.split(' · ')[0]}`, { fontWeight: 'bold', fontSize: 14 })],
    [texto(`Período: ${r.periodo}`)],
    r.resumoLista
      ? [texto(r.resumoLista.map((i) => `${i.rotulo}: ${textoResumo(i)}`).join('   '))]
      : [
          texto(r.resumoRotulo, negrito),
          r.resumoValor == null
            ? texto(SEM_VALOR_RESUMO)
            : celulaValor(r.resumoTipo, r.resumoValor, { ...negrito, align: 'left' }),
        ],
    [textoVariacaoXlsx(r) ? texto(textoVariacaoXlsx(r)) : null],
    [texto(`Gerado em ${dataHoraBr(r.geradoEm)}${r.nomeClinica ? ` · ${r.nomeClinica}` : ''}`)],
    [],
    r.colunas.map((c) =>
      texto(c.titulo, {
        fontWeight: 'bold',
        backgroundColor: AZUL_CABECALHO,
        textColor: TINTA,
        align: c.tipo === 'texto' || c.tipo === 'data' ? 'left' : 'right',
      }),
    ),
    ...r.linhas.map((linha, l) => {
      const extra = estiloXlsx(r.estiloLinha?.[l]);
      // Linha de seção: a célula vazia também ganha o fundo, para a faixa ir de ponta a ponta
      return linha.map((v, i) => celulaValor(r.colunas[i].tipo, v, extra) ?? (r.estiloLinha?.[l] === 'secao' ? texto('', extra) : null));
    }),
  ];
  if (r.total) {
    dados.push(r.total.map((v, i) => celulaValor(r.colunas[i].tipo, v, negrito)));
  }
  if (r.nota) dados.push([], [texto(r.nota)]);

  const larguraTexto = (i: number) =>
    Math.max(
      r.colunas[i].titulo.length,
      ...r.linhas.map((l) => textoCelula(r.colunas[i].tipo, l[i]).length),
      r.total ? textoCelula(r.colunas[i].tipo, r.total[i]).length : 0,
    );
  const colunas = r.colunas.map((_, i) => ({ width: Math.min(40, Math.max(14, larguraTexto(i) + 3)) }));
  // A coluna A também abriga o título e as linhas de contexto: dá espaço sem cortar
  colunas[0] = { width: Math.max(colunas[0].width, 26) };

  // O tipo exato das células da biblioteca é largo demais para tipar sem `any`; o formato é conferido em teste
  const blob = await (writeExcelFile as unknown as (
    d: unknown[][],
    o: Record<string, unknown>,
  ) => { toBlob: () => Promise<Blob> })(dados, {
    sheet: r.aba,
    columns: colunas,
    stickyRowsCount: 7,
  }).toBlob();
  return blob;
};

// ---------------------------------------------------------------- PDF

// Cores FIXAS DE PROPÓSITO, não migrar para tokens do tema: o PDF é um documento (papel/impressão) e deve sair
// igual com o tema Claro ou Escuro. Este módulo não lê CSS, data-theme nem matchMedia.
const COR = {
  tinta: [11, 18, 32] as const,
  cinza: [100, 116, 139] as const,
  linha: [226, 232, 240] as const,
  faixa: [248, 250, 252] as const,
  cabecalho: [234, 241, 255] as const,
  bom: [4, 120, 87] as const,
  ruim: [185, 28, 28] as const,
  neutro: [71, 85, 105] as const,
  texto2: [51, 65, 85] as const,
};

// Marca no PDF: ícone K2 + logotipo L2, versão clara sempre (o PDF é papel), na mesma proporção do menu lateral:
// ícone de 32, espaço de 12 e logotipo de 22 de altura (834 x 256). Medidas em unidades do desenho.
const MARCA = { icone: 32, espaco: 12, logotipo: 22, proporcaoLogotipo: 834 / 256 } as const;
const LARGURA_MARCA = MARCA.icone + MARCA.espaco + MARCA.logotipo * MARCA.proporcaoLogotipo;
/** Pixels por unidade do desenho: 6 dá 192 px de altura para 7 mm no papel (cerca de 700 dpi), nítido na impressão. */
const ESCALA_MARCA = 6;

const carregarImagem = (src: string): Promise<HTMLImageElement> =>
  new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => falha(new Error('marca'));
    img.src = src;
  });

let marcaPng: Promise<string | null> | null = null;

/** Rasteriza os SVGs da marca num PNG transparente, uma vez por sessão. null se o navegador não conseguir. */
const pngDaMarca = (): Promise<string | null> => {
  marcaPng ??= Promise.all([carregarImagem(iconeMarca), carregarImagem(logotipoMarca)])
    .then(([icone, logotipo]) => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(LARGURA_MARCA * ESCALA_MARCA);
      canvas.height = MARCA.icone * ESCALA_MARCA;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(icone, 0, 0, MARCA.icone * ESCALA_MARCA, MARCA.icone * ESCALA_MARCA);
      const alturaLogotipo = MARCA.logotipo * ESCALA_MARCA;
      ctx.drawImage(
        logotipo,
        (MARCA.icone + MARCA.espaco) * ESCALA_MARCA,
        (canvas.height - alturaLogotipo) / 2,
        alturaLogotipo * MARCA.proporcaoLogotipo,
        alturaLogotipo,
      );
      return canvas.toDataURL('image/png');
    })
    .catch(() => null);
  return marcaPng;
};

export const gerarPdf = async (r: RelatorioTabular): Promise<Blob> => {
  const [{ jsPDF }, { default: autoTable }, marca] = await Promise.all([
    carregar(() => import('jspdf')),
    carregar(() => import('jspdf-autotable')),
    pngDaMarca(),
  ]);

  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: r.orientacao ?? 'portrait' });
  doc.setProperties({ title: r.tituloDocumento, subject: r.titulo, creator: 'Bokka' });
  const MARGEM = 16;
  const largura = doc.internal.pageSize.getWidth();
  const altura = doc.internal.pageSize.getHeight();
  const util = largura - MARGEM * 2;
  const cor = (c: readonly [number, number, number]) => doc.setTextColor(c[0], c[1], c[2]);

  // 1. Cabeçalho: logotipo da clínica (até 10 x 50 mm, proporção mantida) ou a marca do Bokka (7 mm de altura,
  // centrada na linha do Gerado em), data de geração e filete
  const ALTURA_MARCA = 7;
  const comLogoClinica = desenharLogoClinica(doc, r.logoClinica, { x: MARGEM, centroY: 15.5, alturaMax: 10, larguraMax: 50 }) > 0;
  if (!comLogoClinica && marca) {
    doc.addImage(marca, 'PNG', MARGEM, 12, (ALTURA_MARCA * LARGURA_MARCA) / MARCA.icone, ALTURA_MARCA, 'marca-bokka', 'SLOW');
  } else if (!comLogoClinica) {
    // Sem a imagem (navegador sem canvas): o nome em texto, para o cabeçalho não ficar vazio
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    cor(COR.tinta);
    doc.text('Bokka', MARGEM, 17.4);
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  cor(COR.cinza);
  doc.text(`Gerado em ${dataHoraBr(r.geradoEm)}`, largura - MARGEM, 17, { align: 'right' });
  doc.setDrawColor(...COR.linha);
  doc.setLineWidth(0.3);
  doc.line(MARGEM, 22, largura - MARGEM, 22);

  // 2. Clínica em destaque logo abaixo do filete, depois o título
  let y = 32;
  if (r.nomeClinica) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    cor(COR.tinta);
    const linhasClinica: string[] = doc.splitTextToSize(r.nomeClinica, util);
    doc.text(linhasClinica[0], MARGEM, 29);
    y = 39;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  cor(COR.tinta);
  doc.text(r.titulo, MARGEM, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  cor(COR.texto2);
  // Contexto longo (período com comparação) quebra em mais de uma linha: desce o resto para não sobrepor
  const linhasContexto: string[] = doc.splitTextToSize(r.contexto, util);
  doc.text(linhasContexto, MARGEM, y);
  y += 6 + (linhasContexto.length - 1) * 5;
  y += 3;

  // 3. Resumo
  const alturaResumo = r.resumoLista ? 22 : 26;
  doc.setFillColor(...COR.faixa);
  doc.setDrawColor(...COR.linha);
  doc.roundedRect(MARGEM, y, util, alturaResumo, 2, 2, 'FD');
  if (r.resumoLista) {
    const fatia = util / r.resumoLista.length;
    r.resumoLista.forEach((item, i) => {
      const x = MARGEM + 5 + fatia * i;
      doc.setFont('helvetica', 'normal');
      cor(COR.cinza);
      // O rótulo fica numa linha só, acima do valor: diminui até 7 pt e, se ainda não couber, é cortado com reticências
      const larguraRotulo = fatia - 6;
      let tamanho = 9;
      doc.setFontSize(tamanho);
      while (doc.getTextWidth(item.rotulo) > larguraRotulo && tamanho > 7) {
        tamanho -= 0.5;
        doc.setFontSize(tamanho);
      }
      let rotulo = item.rotulo;
      if (doc.getTextWidth(rotulo) > larguraRotulo) {
        while (rotulo.length > 1 && doc.getTextWidth(`${rotulo}...`) > larguraRotulo) rotulo = rotulo.slice(0, -1);
        rotulo = `${rotulo.trimEnd()}...`;
      }
      doc.text(rotulo, x, y + 8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      cor(COR.tinta);
      doc.text(textoResumo(item).replace(/−/g, '-'), x, y + 16, { maxWidth: fatia - 6 });
    });
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    cor(COR.cinza);
    doc.text(r.resumoRotulo, MARGEM + 5, y + 8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(24);
    cor(COR.tinta);
    doc.text(r.resumoValor == null ? SEM_VALOR_RESUMO : textoCelula(r.resumoTipo, r.resumoValor), MARGEM + 5, y + 19);
    if (r.variacaoDestaque || r.variacaoComplemento) {
      // O PDF usa a fonte padrão (WinAnsi): o sinal de menos tipográfico vira hífen
      const destaque = (r.variacaoDestaque ?? '').replace(/−/g, '-');
      let yTexto = y + 11;
      if (destaque) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        cor(COR[r.variacaoTom ?? 'neutro']);
        doc.text(destaque, largura - MARGEM - 5, yTexto, { align: 'right' });
        yTexto += 6;
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      cor(COR.cinza);
      doc.text(r.variacaoComplemento ?? '', largura - MARGEM - 5, yTexto, {
        align: 'right',
        maxWidth: util * 0.5,
      });
    }
  }
  y += alturaResumo + 8;

  // 4. Tabela
  const numerica = (tipo: TipoColuna) => tipo !== 'texto' && tipo !== 'data';
  const corpo = r.linhas.map((l) => l.map((v, i) => textoCelula(r.colunas[i].tipo, v).replace(/−/g, '-')));
  if (r.total) corpo.push(r.total.map((v, i) => textoCelula(r.colunas[i].tipo, v).replace(/−/g, '-')));
  const colunasEstilo: Record<number, { halign: 'left' | 'right' }> = {};
  r.colunas.forEach((c, i) => {
    colunasEstilo[i] = { halign: numerica(c.tipo) ? 'right' : 'left' };
  });
  autoTable(doc, {
    startY: y,
    margin: { left: MARGEM, right: MARGEM, bottom: 20 },
    head: [r.colunas.map((c) => c.titulo)],
    body: corpo,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 2.2,
      textColor: [...COR.tinta],
      lineColor: [...COR.linha],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [...COR.cabecalho], textColor: [...COR.tinta], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [...COR.faixa] },
    bodyStyles: { fillColor: [255, 255, 255] },
    columnStyles: colunasEstilo,
    didParseCell: (dados) => {
      if (r.total && dados.section === 'body' && dados.row.index === corpo.length - 1) {
        dados.cell.styles.fontStyle = 'bold';
      }
      const estilo = dados.section === 'body' ? r.estiloLinha?.[dados.row.index] : undefined;
      if (estilo === 'subtotal') dados.cell.styles.fontStyle = 'bold';
      if (estilo === 'destaque') {
        dados.cell.styles.fontStyle = 'bold';
        dados.cell.styles.fillColor = [...COR.cabecalho];
      }
      if (estilo === 'secao') {
        dados.cell.styles.fontStyle = 'bold';
        dados.cell.styles.fillColor = [...COR.linha];
        dados.cell.styles.textColor = [...COR.texto2];
      }
      // Dinheiro negativo em vermelho (mesma cor do Excel)
      if (dados.section === 'body' && r.colunas[dados.column.index]?.tipo === 'moeda' && /^-/.test(String(dados.cell.raw))) {
        dados.cell.styles.textColor = [...COR.ruim];
      }
    },
    showHead: 'everyPage',
  });

  if (r.nota) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    cor(COR.texto2);
    const linhasNota: string[] = doc.splitTextToSize(r.nota, util);
    let yNota = (doc as typeof doc & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;
    // Sem espaço antes do rodapé: a nota abre uma página
    if (yNota + linhasNota.length * 4.5 > altura - 16) {
      doc.addPage();
      yNota = 20;
    }
    doc.text(linhasNota, MARGEM, yNota);
  }

  // 5. Rodapé em todas as páginas
  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    cor(COR.cinza);
    doc.text(
      comLogoClinica ? 'Gerado pelo Bokka · Sistema de Gestão Odontológica' : 'Bokka · Sistema de Gestão Odontológica · Suporte: suporte@bokka.com.br',
      MARGEM,
      altura - 10,
    );
    doc.text(`Página ${p} de ${paginas}`, largura - MARGEM, altura - 10, { align: 'right' });
  }

  return doc.output('blob');
};

export type FormatoExportacao = 'xlsx' | 'pdf' | 'csv';

export const NOMES_FORMATO: Record<FormatoExportacao, string> = {
  xlsx: 'Excel',
  pdf: 'PDF',
  csv: 'CSV',
};

/** Gera o arquivo no formato pedido. Excel e PDF baixam a biblioteca na primeira vez. */
export const gerarArquivo = async (formato: FormatoExportacao, r: RelatorioTabular): Promise<Blob> => {
  if (formato === 'csv') return gerarCsv(r);
  if (formato === 'xlsx') return gerarXlsx(r);
  return gerarPdf(r);
};

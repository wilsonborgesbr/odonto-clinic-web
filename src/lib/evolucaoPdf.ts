/**
 * PDF da evolução clínica (docs/plano-evolucao-clinica.md). Gerado no navegador, para imprimir e assinar à mão. Não
 * leva CPF e nunca afirma que o documento foi assinado digitalmente.
 */
import type { jsPDF } from 'jspdf';
import type { DocumentoEvolucao, RegistroEvolucao } from '../types';
import { dataHora, rotuloProcedimento, tipoEvolucaoLabel } from './evolucao';
import { carregar } from './exportacao';
import { desenharLogoClinica, type LogoPdf } from './pdfCabecalho';
import { formatCro, formatDate } from './utils';

export interface ClinicaPdfEvolucao {
  nome: string;
  /** Endereço e telefone, já formatados. */
  linhas: string[];
}

// A fonte padrão do PDF (WinAnsi) cobre o português. Fora dela, os símbolos usuais em anotação clínica são escritos por
// extenso e o restante vira "?", para a perda ficar visível em vez de mudar o sentido ("≥ 4 mm" não vira "4 mm")
const EQUIVALENTES: Record<string, string> = { '≥': '>=', '≤': '<=', '→': '->', '←': '<-', '↑': '(aumento)', '↓': '(redução)', '−': '-', '≈': '~' };
const FORA_DA_FONTE = /[^\n\x20-\x7E\xA0-\xFFŒœŠšŸŽžƒˆ˜–—‘’‚“”„†‡•…‰‹›€™]/gu;
export const textoParaPdf = (texto: string): string =>
  texto
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    // Seletores de variação e junções não têm desenho próprio
    .replace(/\p{Variation_Selector}|[\u200B-\u200F]/gu, '')
    .replace(FORA_DA_FONTE, (c) => EQUIVALENTES[c] ?? '?');

const TINTA: [number, number, number] = [11, 18, 32];
const CINZA: [number, number, number] = [71, 85, 105];
const LINHA: [number, number, number] = [203, 213, 225];

const MARGEM = 16;
const RODAPE = 18;
const ENTRELINHA = 4.8;
const ENTRELINHA_MENOR = 4.2;
const ALTURA_ASSINATURAS = 22;
const AVISO_RODAPE = 'Para impressão e assinatura à mão, nos campos indicados.';

export const periodoDoDocumento = ({ de, ate }: Pick<DocumentoEvolucao, 'de' | 'ate'>): string => {
  if (de && ate) return `Período: ${formatDate(de)} a ${formatDate(ate)}`;
  if (de) return `A partir de ${formatDate(de)}`;
  if (ate) return `Até ${formatDate(ate)}`;
  return 'Todos os registros';
};

const cabecalhoDoRegistro = (r: RegistroEvolucao): string =>
  [dataHora(r.atendidoEm), tipoEvolucaoLabel[r.tipo], r.editadoEm ? `Editado em ${formatDate(r.editadoEm)}` : '']
    .filter(Boolean)
    .join(' · ');

export const gerarEvolucaoPdf = async (
  documento: DocumentoEvolucao,
  clinica: ClinicaPdfEvolucao,
  logo: LogoPdf | null,
): Promise<Blob> => {
  const { jsPDF } = await carregar(() => import('jspdf'));
  const doc: jsPDF = new jsPDF({ unit: 'mm', format: 'a4' });
  doc.setProperties({ title: 'Evolução clínica', subject: 'Evolução clínica', creator: 'Bokka' });
  const largura = doc.internal.pageSize.getWidth();
  const altura = doc.internal.pageSize.getHeight();
  const util = largura - MARGEM * 2;
  const direita = largura - MARGEM;
  const limite = altura - RODAPE;
  const { paciente, registros } = documento;
  let y = 0;

  const fonte = (tamanho: number, negrito = false, cor = TINTA) => {
    doc.setFont('helvetica', negrito ? 'bold' : 'normal');
    doc.setFontSize(tamanho);
    doc.setTextColor(...cor);
  };
  const quebrar = (texto: string, larguraMax = util): string[] => doc.splitTextToSize(textoParaPdf(texto), larguraMax);
  const filete = (cor = LINHA, espessura = 0.2) => {
    doc.setDrawColor(...cor);
    doc.setLineWidth(espessura);
    doc.line(MARGEM, y, direita, y);
  };
  const escrever = (linhas: string[], entrelinha: number) => {
    for (const linha of linhas) {
      doc.text(linha, MARGEM, y);
      y += entrelinha;
    }
  };

  // ── Cabeçalho da primeira página ──
  const larguraLogo = desenharLogoClinica(doc, logo, { x: MARGEM, centroY: 22, alturaMax: 16, larguraMax: 40 });
  const xClinica = larguraLogo ? MARGEM + larguraLogo + 5 : MARGEM;
  const larguraClinica = direita - 62 - xClinica;
  let yClinica = 19;
  fonte(13, true);
  const nome = quebrar(clinica.nome, larguraClinica);
  doc.text(nome, xClinica, yClinica);
  yClinica += (nome.length - 1) * 5.4 + 5;
  fonte(8.5, false, CINZA);
  for (const linha of clinica.linhas) {
    const partes = quebrar(linha, larguraClinica);
    doc.text(partes, xClinica, yClinica);
    yClinica += partes.length * 3.9;
  }
  fonte(14, true);
  doc.text('Evolução clínica', direita, 19, { align: 'right' });
  fonte(8.5, false, CINZA);
  doc.text(periodoDoDocumento(documento), direita, 24.5, { align: 'right' });
  y = Math.max(33, yClinica);
  filete(TINTA, 0.6);
  y += 7;

  fonte(9.5);
  escrever(
    quebrar(
      [
        `Paciente: ${paciente.nome}`,
        paciente.dataNascimento ? `Nascimento: ${formatDate(paciente.dataNascimento)}` : '',
        paciente.numeroProntuario ? `Prontuário: ${paciente.numeroProntuario}` : '',
      ]
        .filter(Boolean)
        .join('  ·  '),
    ),
    ENTRELINHA,
  );

  /** Da segunda página em diante, a folha precisa dizer de quem é; no meio de um registro, também qual. */
  const novaPagina = (continuacaoDe?: RegistroEvolucao) => {
    doc.addPage();
    y = MARGEM;
    fonte(8.5, false, CINZA);
    escrever(
      quebrar(
        ['Evolução clínica', `Paciente: ${paciente.nome}`, paciente.numeroProntuario ? `Prontuário ${paciente.numeroProntuario}` : '']
          .filter(Boolean)
          .join(' · '),
      ),
      ENTRELINHA_MENOR,
    );
    filete();
    y += 6;
    if (continuacaoDe) {
      fonte(8.5, true, CINZA);
      escrever(quebrar(`Continuação do registro de ${cabecalhoDoRegistro(continuacaoDe)}`), ENTRELINHA_MENOR);
      y += 1.5;
    }
  };

  for (const r of registros) {
    const cro = r.dentista.cro ? formatCro(r.dentista.cro) : '';
    const registradoOutroDia = formatDate(r.registradoEm) !== formatDate(r.atendidoEm);
    fonte(10.5, true);
    const titulo = quebrar(cabecalhoDoRegistro(r));
    fonte(8.5);
    const quem = quebrar(
      [r.dentista.nome, cro, registradoOutroDia ? `Registrado em ${formatDate(r.registradoEm)}` : ''].filter(Boolean).join(' · '),
    );
    const procedimentos = r.procedimentos.length
      ? quebrar(`Procedimentos: ${r.procedimentos.map(rotuloProcedimento).join('; ')}`)
      : [];
    fonte(10);
    const texto = quebrar(r.texto);
    const alturaTopo = 7 + titulo.length * 5 + (quem.length + procedimentos.length) * ENTRELINHA_MENOR + 1.5;
    // Não começa registro no pé da página: o topo vai junto de ao menos três linhas (ou do registro curto inteiro)
    const minimo = texto.length <= 3 ? texto.length * ENTRELINHA + ALTURA_ASSINATURAS : 3 * ENTRELINHA;
    if (y + alturaTopo + minimo > limite) novaPagina();
    else {
      y += 1.5;
      filete();
    }
    y += 6;

    fonte(10.5, true);
    escrever(titulo, 5);
    fonte(8.5, false, CINZA);
    escrever(quem, ENTRELINHA_MENOR);
    fonte(8.5);
    escrever(procedimentos, ENTRELINHA_MENOR);
    y += 1.5;

    fonte(10);
    texto.forEach((linha, i) => {
      // As duas últimas linhas acompanham as assinaturas, que nunca ficam sozinhas na folha
      const restantes = texto.length - i;
      const necessario = restantes <= 2 ? restantes * ENTRELINHA + ALTURA_ASSINATURAS : ENTRELINHA;
      if (y + necessario > limite) {
        novaPagina(r);
        fonte(10);
      }
      doc.text(linha, MARGEM, y);
      y += ENTRELINHA;
    });

    const larguraAssinatura = (util - 12) / 2;
    const assinatura = (x: number, rotulo: string) => {
      doc.setDrawColor(...TINTA);
      doc.setLineWidth(0.25);
      doc.line(x, y + 12, x + larguraAssinatura, y + 12);
      fonte(8, false, CINZA);
      doc.text(quebrar(rotulo, larguraAssinatura).slice(0, 2), x, y + 15.5);
    };
    assinatura(MARGEM, `Assinatura do dentista: ${[r.dentista.nome, cro].filter(Boolean).join(', ')}`);
    assinatura(MARGEM + larguraAssinatura + 12, 'Assinatura do paciente (opcional)');
    y += ALTURA_ASSINATURAS;
  }

  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    y = altura - 13;
    filete();
    fonte(8, false, CINZA);
    doc.text(`${AVISO_RODAPE} Emitido em ${formatDate(documento.emitidoEm)}.`, MARGEM, altura - 9);
    doc.text(`Página ${p} de ${paginas}`, direita, altura - 9, { align: 'right' });
  }
  return doc.output('blob');
};

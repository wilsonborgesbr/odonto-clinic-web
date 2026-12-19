/**
 * Datas no horário de Brasília, o mesmo do backend (FusoBrasil). O "hoje" dos relatórios, o máximo dos campos de data e
 * o "Gerado em" das exportações seguem o dia da clínica, não o fuso do computador de quem abre a tela.
 */
export const FUSO_BRASIL = 'America/Sao_Paulo';

interface PartesData {
  ano: number;
  mes: number;
  dia: number;
  hora: number;
  minuto: number;
}

const formatador = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSO_BRASIL,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Ano, mês, dia, hora e minuto do instante no horário de Brasília. */
export const partesBrasil = (instante: Date = new Date()): PartesData => {
  const partes = Object.fromEntries(formatador.formatToParts(instante).map((p) => [p.type, p.value]));
  return {
    ano: Number(partes.year),
    mes: Number(partes.month),
    dia: Number(partes.day),
    hora: Number(partes.hour),
    minuto: Number(partes.minute),
  };
};

/** Hoje em Brasília, no formato AAAA-MM-DD (o do <input type="date"> e o da API). */
export const hojeBrasilIso = (instante: Date = new Date()): string => {
  const { ano, mes, dia } = partesBrasil(instante);
  return `${ano}-${pad2(mes)}-${pad2(dia)}`;
};

/** "dd/mm/aaaa às hh:mm" no horário de Brasília. */
export const dataHoraBrasil = (instante: Date): string => {
  const { ano, mes, dia, hora, minuto } = partesBrasil(instante);
  return `${pad2(dia)}/${pad2(mes)}/${ano} às ${pad2(hora)}:${pad2(minuto)}`;
};

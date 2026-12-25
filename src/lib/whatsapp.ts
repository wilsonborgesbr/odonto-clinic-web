// Confirmação de consulta pelo WhatsApp, fase 1 (docs/contrato-confirmacao-whatsapp.md): só o link wa.me com o texto pronto.

/**
 * Número no formato do wa.me (55 + DDD + número). Com 10 ou 11 dígitos, recebe o 55; com 12 ou 13 começando
 * por 55, já tem o código do país (o DDD 55 do RS tem 10 ou 11 dígitos e por isso não é confundido). null se inválido.
 */
export const numeroWhatsapp = (telefone?: string | null): string | null => {
  const d = (telefone ?? '').replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) return d;
  return null;
};

/** "2026-12-22T14:05:00" em "22/12" e "14:05", sem conversão de fuso (horário local da clínica). */
export const diaMesHora = (iso: string): { dia: string; hora: string } => ({
  dia: `${iso.slice(8, 10)}/${iso.slice(5, 7)}`,
  hora: iso.slice(11, 16),
});

/** Mensagem padrão, formal e sem dados clínicos (LGPD). */
export const mensagemConfirmacao = (p: {
  paciente: string;
  /** "de Clínica Sorriso" ou, sem nome cadastrado, "da clínica" / "do consultório". */
  origem: string;
  profissional?: string | null;
  dataHoraInicio: string;
}): string => {
  const primeiroNome = p.paciente.trim().split(/\s+/)[0] ?? '';
  const { dia, hora } = diaMesHora(p.dataHoraInicio);
  const com = p.profissional ? ` com ${p.profissional}` : '';
  return (
    `Olá, ${primeiroNome}. Lembrete ${p.origem}: sua consulta${com} está agendada para ${dia} às ${hora}. ` +
    'Por favor, responda para confirmar sua presença ou avise caso precise reagendar.'
  );
};

/** "A Clínica X", "O Consultório Y" ou, para outros nomes (inclusive de pessoa), "A equipe de Z". */
const comArtigo = (nome: string): string => {
  if (/^cl[ií]nica\b/i.test(nome)) return `A ${nome}`;
  if (/^(consult[oó]rio|instituto|centro|espa[cç]o)\b/i.test(nome)) return `O ${nome}`;
  return `A equipe de ${nome}`;
};

/** Aviso de orçamento pronto: sem procedimento, dente ou valor (LGPD). O número vai só no link. */
export const mensagemOrcamento = (p: { paciente: string; clinica: string; validade: string }): string => {
  const primeiroNome = p.paciente.trim().split(/\s+/)[0] ?? '';
  return (
    `Olá, ${primeiroNome}. ${comArtigo(p.clinica.trim())} preparou o seu orçamento, válido até ${p.validade}. ` +
    'O documento será enviado em PDF nesta conversa. Em caso de dúvida, estamos à disposição.'
  );
};

export const linkWhatsapp = (numero: string, mensagem: string): string =>
  `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;

/** "Dr(a). Nome", sem repetir o título quando o cadastro já traz "Dr." ou "Dra.". */
export const comTitulo = (nome: string): string =>
  /^dr(a|\(a\))?\.?\s/i.test(nome.trim()) ? nome.trim() : `Dr(a). ${nome.trim()}`;

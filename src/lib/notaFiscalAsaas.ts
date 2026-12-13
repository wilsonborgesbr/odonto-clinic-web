import type { BadgeTone } from '../components/ui/Badge';
import type {
  ContaReceber,
  NotaFiscalDTO,
  OrigemNotaFiscal,
  Paciente,
  StatusNotaFiscal,
} from '../types';
import { maskCpf, onlyDigits, validateCpf } from './utils';

/** Rótulo e tom do selo de cada situação da NFS-e. */
export const STATUS_NOTA_FISCAL: Record<StatusNotaFiscal, { rotulo: string; tom: BadgeTone }> = {
  CRIANDO: { rotulo: 'Emitindo', tom: 'info' },
  INCERTA: { rotulo: 'Processando', tom: 'info' },
  AGENDADA: { rotulo: 'Agendada', tom: 'info' },
  SINCRONIZADA: { rotulo: 'Processando na prefeitura', tom: 'info' },
  AUTORIZADA: { rotulo: 'Autorizada', tom: 'success' },
  CANCELANDO: { rotulo: 'Cancelando', tom: 'warning' },
  CANCELADA: { rotulo: 'Cancelada', tom: 'neutral' },
  CANCELAMENTO_RECUSADO: { rotulo: 'Cancelamento recusado', tom: 'danger' },
  ERRO: { rotulo: 'Erro na emissão', tom: 'danger' },
};

export const ORIGEM_NOTA_FISCAL: Record<OrigemNotaFiscal, { rotulo: string; ajuda: string }> = {
  COBRANCA_ASAAS: {
    rotulo: 'Vinculada à cobrança',
    ajuda: 'O valor foi pago por uma cobrança do Asaas, e a nota fica vinculada a esse pagamento.',
  },
  AVULSA: {
    rotulo: 'Avulsa',
    ajuda: 'Houve recebimento registrado manualmente, e a nota é emitida para o cadastro do paciente.',
  },
};

/** Situações que a prefeitura ou o webhook ainda vão mudar. */
export const notaEmAndamento = (s: StatusNotaFiscal) =>
  s === 'CRIANDO' || s === 'INCERTA' || s === 'AGENDADA' || s === 'SINCRONIZADA' || s === 'CANCELANDO';

/** Ativa ocupa a conta: enquanto existir, não dá para emitir outra (cancelada e com erro liberam). */
export const notaAtiva = (n: NotaFiscalDTO) => n.status !== 'CANCELADA' && n.status !== 'ERRO';

/** Conta que pode ter nota: recebeu algum valor e não está cancelada. O backend decide o resto (bloqueio). */
export const contaElegivelNota = (c: Pick<ContaReceber, 'status' | 'valorPago'>) =>
  c.status !== 'CANCELADO' && (c.valorPago ?? 0) > 0.004;

/** Selo discreto da linha da conta a receber: só o que pede atenção ou confirma a emissão. */
export const seloNotaDaConta = (n: NotaFiscalDTO | undefined): { texto: string; tom: BadgeTone } | null => {
  if (!n) return null;
  if (n.alerta && (n.status === 'AUTORIZADA' || n.status === 'CANCELAMENTO_RECUSADO')) {
    return { texto: n.alerta === 'CHARGEBACK' ? 'NFS-e: pagamento contestado' : 'NFS-e: pagamento estornado', tom: 'warning' };
  }
  if (n.status === 'AUTORIZADA') return { texto: 'NFS-e autorizada', tom: 'success' };
  if (n.status === 'ERRO') return { texto: 'NFS-e com erro', tom: 'danger' };
  if (n.status === 'CANCELAMENTO_RECUSADO') return { texto: 'NFS-e: cancelamento recusado', tom: 'danger' };
  if (notaEmAndamento(n.status)) return { texto: 'NFS-e em processamento', tom: 'info' };
  return null;
};

// ============ Tomador ============

export interface TomadorNotaFiscal {
  nome: string;
  /** CPF com os 3 primeiros e os 2 últimos dígitos ocultos (***.456.789-**). */
  cpfMascarado: string | null;
  cpfValido: boolean;
  /** Responsável financeiro do paciente, e não o próprio paciente. */
  responsavel: boolean;
  endereco: string | null;
  /** Campos do endereço que faltam para a NFS-e (mesma regra do backend). */
  faltaEndereco: string[];
}

const vazio = (v?: string | null) => !v || !v.trim();

/** "***.456.789-**": o suficiente para conferir sem expor o documento inteiro na tela. */
export const mascararCpfNota = (cpf?: string | null): string | null => {
  const d = onlyDigits(cpf);
  if (d.length !== 11) return null;
  return maskCpf(d).replace(/^\d{3}/, '***').replace(/\d{2}$/, '**');
};

/** Campos que a NFS-e exige no endereço: CEP com 8 dígitos, logradouro, número, bairro, cidade e estado. */
export const camposFaltandoEndereco = (p: Pick<Paciente, 'endereco'>): string[] => {
  const e = p.endereco;
  const faltam: string[] = [];
  if (onlyDigits(e?.cep).length !== 8) faltam.push('CEP');
  if (vazio(e?.logradouro)) faltam.push('logradouro');
  if (vazio(e?.numero)) faltam.push('número');
  if (vazio(e?.bairro)) faltam.push('bairro');
  if (vazio(e?.cidade)) faltam.push('cidade');
  if (vazio(e?.estado)) faltam.push('estado');
  return faltam;
};

/** "CEP, número e bairro". */
export const juntarCampos = (itens: string[]) =>
  itens.length <= 1 ? (itens[0] ?? '') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;

/**
 * Quem aparece como tomador na nota, com a mesma regra do backend: o responsável, quando tem nome e CPF; senão, o
 * próprio paciente.
 */
export const tomadorDoPaciente = (p: Paciente): TomadorNotaFiscal => {
  const responsavel = !vazio(p.responsavelNome) && onlyDigits(p.responsavelCpf).length > 0;
  const cpf = responsavel ? p.responsavelCpf : p.cpf;
  const e = p.endereco;
  const partes = [
    [e?.logradouro, e?.numero].filter((x) => !vazio(x)).join(', '),
    e?.complemento,
    e?.bairro,
    [e?.cidade, e?.estado].filter((x) => !vazio(x)).join('/'),
  ].filter((x): x is string => !vazio(x));
  return {
    nome: ((responsavel ? p.responsavelNome : p.nomeCompleto) ?? '').trim(),
    cpfMascarado: mascararCpfNota(cpf),
    cpfValido: validateCpf(cpf, { required: true }) === undefined,
    responsavel,
    endereco: partes.length > 0 ? partes.join(' · ') : null,
    faltaEndereco: camposFaltandoEndereco(p),
  };
};

/** Mensagem do backend que aponta o cadastro do paciente (CPF, nome ou endereço): oferece o atalho para corrigir. */
export const erroDeCadastro = (texto: string) => /cadastro do paciente/i.test(texto);

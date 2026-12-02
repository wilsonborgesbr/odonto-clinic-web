import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckCircle2, ExternalLink } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input, PhoneInput } from '../../components/ui/Field';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { CICLO_ROTULO, linkDeFaturaSeguro } from '../../lib/assinatura';
import {
  coletarErros,
  formatCurrency,
  maskCnpj,
  maskCpf,
  normalizeEmail,
  onlyDigits,
  validateCnpj,
  validateCpf,
  validateEmail,
  validatePhone,
} from '../../lib/utils';
import { useAssinar } from '../../services/assinaturaService';
import type { CicloAssinatura, PlanoAssinaturaDTO } from '../../types';

/** Até 11 dígitos é CPF; com mais, ou com letra (CNPJ alfanumérico), é CNPJ. */
const ehCpf = (v: string) => !/[A-Za-z]/.test(v) && onlyDigits(v).length <= 11;
const mascararDocumento = (v: string) => (ehCpf(v) ? maskCpf(v) : maskCnpj(v));
const validarDocumento = (v: string): string | undefined => {
  if (!v.trim()) return 'Informe o CPF ou CNPJ.';
  return ehCpf(v) ? validateCpf(v, { required: true }) : validateCnpj(v, { required: true });
};

interface AssinarModalProps {
  /** null = fechado. */
  plano: PlanoAssinaturaDTO | null;
  ciclo: CicloAssinatura;
  onClose: () => void;
}

type Campos = 'nome' | 'cpfCnpj' | 'email' | 'telefone';

/**
 * Dados de cobrança e abertura da fatura do Asaas (Pix, boleto ou cartão, escolhidos lá). O preço não sai daqui: vai
 * só plano e ciclo, e o valor mostrado é o do catálogo do backend.
 */
export const AssinarModal = ({ plano, ciclo, onClose }: AssinarModalProps) => (
  <Modal
    open={plano !== null}
    onClose={onClose}
    title={plano ? `Assinar o plano ${plano.nome}` : 'Assinar'}
    subtitle="Dados para a cobrança"
    size="md"
  >
    {/* Remonta a cada abertura: o formulário começa limpo */}
    {plano && <Formulario key={`${plano.plano}-${ciclo}`} plano={plano} ciclo={ciclo} onClose={onClose} />}
  </Modal>
);

const Formulario = ({ plano, ciclo, onClose }: { plano: PlanoAssinaturaDTO; ciclo: CicloAssinatura; onClose: () => void }) => {
  const { user } = useAuth();
  const assinarM = useAssinar();
  const [nome, setNome] = useState(user?.clinicaNome ?? '');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [email, setEmail] = useState(user?.email ?? '');
  const [telefone, setTelefone] = useState('');
  const [erros, setErros] = useState<Partial<Record<Campos, string>>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [faturaUrl, setFaturaUrl] = useState<string | null>(null);

  const anual = ciclo === 'ANUAL';
  const valor = anual ? plano.valorAnual : plano.valorMensal;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErroGeral(null);
    const encontrados = coletarErros({
      nome: nome.trim() ? undefined : 'Informe o nome ou a razão social.',
      cpfCnpj: validarDocumento(cpfCnpj),
      email: validateEmail(email, { required: true }),
      telefone: validatePhone(telefone),
    });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    // A aba abre já no clique: aberta depois da resposta, o navegador a bloquearia como pop-up
    const aba = window.open('', '_blank');
    if (aba) aba.opener = null;
    try {
      const checkout = await assinarM.mutateAsync({
        plano: plano.plano,
        ciclo,
        nome: nome.trim(),
        cpfCnpj: cpfCnpj.replace(/[.\-/\s]/g, '').toUpperCase(),
        email: normalizeEmail(email),
        ...(onlyDigits(telefone) && { telefone: onlyDigits(telefone) }),
      });
      if (!linkDeFaturaSeguro(checkout.invoiceUrl)) {
        aba?.close();
        setErroGeral('A fatura foi gerada, mas por segurança não abrimos o link. Avise o suporte.');
        return;
      }
      if (aba) aba.location.href = checkout.invoiceUrl;
      setFaturaUrl(checkout.invoiceUrl);
    } catch (err) {
      aba?.close();
      const doServidor = err instanceof ApiError ? err.fieldErrors() : {};
      if (Object.keys(doServidor).length > 0) {
        setErros(doServidor);
        return;
      }
      setErroGeral(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível gerar a fatura. Tente novamente.');
    }
  };

  if (faturaUrl) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-bokka-success-ink shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-bokka-ink">Fatura gerada</p>
            <p className="text-sm text-bokka-ink-2 text-pretty">
              A página de pagamento foi aberta em outra aba. Se ela não abriu, use o botão abaixo.
            </p>
            <p className="text-sm text-bokka-ink-2 text-pretty">
              O plano {plano.nome} é ativado assim que o pagamento for confirmado.
            </p>
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Fechar
          </Button>
          <a
            href={faturaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md bg-bokka-primary text-white text-sm shadow-sm hover:bg-bokka-primary-hover transition-colors"
          >
            <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-semibold">Abrir página de pagamento</span>
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void enviar(e)} noValidate className="space-y-4">
      <div className="rounded-lg border border-bokka-border bg-bokka-surface-2 px-4 py-3">
        <p className="text-sm font-semibold text-bokka-ink">
          Plano {plano.nome} · {CICLO_ROTULO[ciclo]}
        </p>
        <p className="text-sm text-bokka-ink-2 mt-0.5 tabular-nums">
          {formatCurrency(valor)} {anual ? 'por ano, à vista' : 'por mês'}
        </p>
      </div>

      <Input
        label="Nome ou razão social"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        error={erros.nome}
        maxLength={120}
        autoComplete="organization"
        required
      />
      <Input
        label="CPF ou CNPJ"
        value={cpfCnpj}
        onChange={(e) => setCpfCnpj(mascararDocumento(e.target.value))}
        error={erros.cpfCnpj}
        maxLength={18}
        autoComplete="off"
        required
      />
      <Input
        label="E-mail para a cobrança"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={erros.email}
        hint="O Asaas envia a fatura e os lembretes de vencimento para este e-mail."
        maxLength={120}
        autoComplete="email"
        required
      />
      <PhoneInput
        label="Telefone (opcional)"
        value={telefone}
        onChange={setTelefone}
        error={erros.telefone}
      />

      <p className="text-xs text-bokka-ink-3 text-pretty">
        Você será levado à página de pagamento do Asaas, onde escolhe Pix, boleto ou cartão. O Bokka não recebe os
        dados do seu cartão.
      </p>

      {erroGeral && (
        <p role="alert" className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2">
          {erroGeral}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onClose} disabled={assinarM.isPending}>
          Cancelar
        </Button>
        <Button type="submit" loading={assinarM.isPending}>
          Ir para o pagamento
        </Button>
      </div>
    </form>
  );
};

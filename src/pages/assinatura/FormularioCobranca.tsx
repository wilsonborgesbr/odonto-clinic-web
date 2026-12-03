import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input, PhoneInput } from '../../components/ui/Field';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { limparDocumento, linkDeFaturaSeguro, mascararDocumento, validarDocumento } from '../../lib/assinatura';
import type { DadosCobranca } from '../../lib/assinatura';
import { coletarErros, normalizeEmail, onlyDigits, validateEmail, validatePhone } from '../../lib/utils';
import { useAssinar } from '../../services/assinaturaService';
import type { CheckoutAssinaturaDTO, CicloAssinatura, PlanoAssinaturaDTO } from '../../types';

type Campos = 'nome' | 'cpfCnpj' | 'email' | 'telefone';

const cartao = 'rounded-2xl border border-bokka-border bg-bokka-surface p-5 sm:p-6 shadow-sm';

interface FormularioCobrancaProps {
  plano: PlanoAssinaturaDTO;
  ciclo: CicloAssinatura;
  /** Dados já digitados no cadastro ("Assinar agora"): o formulário abre preenchido. */
  cobranca?: DadosCobranca;
  onGerada: (fatura: CheckoutAssinaturaDTO) => void;
}

/**
 * Dados de cobrança e geração da fatura no Asaas; a forma de pagamento vem depois (PagamentoFatura). O preço não sai
 * daqui: vai só plano e ciclo, e o valor cobrado é o do catálogo do backend. Trocar de plano ao lado não apaga o que
 * foi digitado.
 */
export const FormularioCobranca = ({ plano, ciclo, cobranca, onGerada }: FormularioCobrancaProps) => {
  const { user } = useAuth();
  const assinarM = useAssinar();
  const [nome, setNome] = useState(cobranca?.nome || user?.clinicaNome || '');
  const [cpfCnpj, setCpfCnpj] = useState(cobranca ? mascararDocumento(cobranca.cpfCnpj) : '');
  const [email, setEmail] = useState(cobranca?.email || user?.email || '');
  const [telefone, setTelefone] = useState(cobranca?.telefone ?? '');
  const [erros, setErros] = useState<Partial<Record<Campos, string>>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const enviandoRef = useRef(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    // Duplo clique ou duplo Enter: um envio só. O ref barra já no mesmo instante; isPending, após renderizar
    if (assinarM.isPending || enviandoRef.current) return;
    setErroGeral(null);
    const encontrados = coletarErros({
      nome: nome.trim() ? undefined : 'Informe o nome ou a razão social.',
      cpfCnpj: validarDocumento(cpfCnpj),
      email: validateEmail(email, { required: true }),
      telefone: validatePhone(telefone),
    });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    enviandoRef.current = true;
    try {
      const checkout = await assinarM.mutateAsync({
        plano: plano.plano,
        ciclo,
        nome: nome.trim(),
        cpfCnpj: limparDocumento(cpfCnpj),
        email: normalizeEmail(email),
        ...(onlyDigits(telefone) && { telefone: onlyDigits(telefone) }),
      });
      // O link do Asaas é a saída do cartão e de qualquer falha ao mostrar o Pix e o boleto: precisa ser confiável
      if (!linkDeFaturaSeguro(checkout.invoiceUrl)) {
        setErroGeral('A fatura foi gerada, mas por segurança não abrimos o link. Avise o suporte.');
        return;
      }
      onGerada(checkout);
    } catch (err) {
      const doServidor = err instanceof ApiError ? err.fieldErrors() : {};
      if (Object.keys(doServidor).length > 0) {
        setErros(doServidor);
        return;
      }
      setErroGeral(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível gerar a fatura. Tente novamente.');
    } finally {
      enviandoRef.current = false;
    }
  };

  return (
    <section aria-labelledby="cobranca-titulo" className={cartao}>
      <h2 id="cobranca-titulo" className="text-base font-semibold text-bokka-ink">
        Dados para a cobrança
      </h2>
      <p className="mt-1 text-sm text-bokka-ink-3">Aparecem na fatura e nos lembretes do Asaas.</p>

      <form onSubmit={(e) => void enviar(e)} noValidate className="mt-5 space-y-4">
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
        <PhoneInput label="Telefone (opcional)" value={telefone} onChange={setTelefone} error={erros.telefone} />

        {erroGeral && (
          <p role="alert" className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2">
            {erroGeral}
          </p>
        )}

        <Button type="submit" fullWidth loading={assinarM.isPending}>
          Continuar para o pagamento
        </Button>
        <p className="text-xs text-bokka-ink-3 text-pretty">
          No próximo passo você escolhe como pagar: Pix ou boleto aqui mesmo, ou cartão.
        </p>
      </form>
    </section>
  );
};

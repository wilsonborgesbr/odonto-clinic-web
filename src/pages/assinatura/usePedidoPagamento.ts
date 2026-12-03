import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { cicloDaUrl, planoDaUrl } from '../../lib/assinatura';
import type { ContaRecemCriada } from '../../lib/assinatura';
import type { CicloAssinatura, PlanoAssinatura } from '../../types';

const ehTexto = (v: unknown): v is string => typeof v === 'string';

const ehContaRecemCriada = (v: unknown): v is ContaRecemCriada => {
  if (typeof v !== 'object' || v === null) return false;
  const { cobranca, email, codigo } = v as Record<string, unknown>;
  if (!ehTexto(email) || !ehTexto(codigo) || typeof cobranca !== 'object' || cobranca === null) return false;
  const c = cobranca as Record<string, unknown>;
  return ehTexto(c.nome) && ehTexto(c.cpfCnpj) && ehTexto(c.email) && ehTexto(c.telefone);
};

/**
 * Pedido da página de pagamento. Plano e ciclo ficam na URL (/assinatura/pagamento?plano=pro&ciclo=anual): recarregar
 * mantém o pedido, e trocar de plano ou ciclo na página só reescreve a URL. Vindo do cadastro ("Assinar agora"), os dados
 * da conta recém-criada chegam no state da navegação (nunca na URL nem no localStorage, porque têm CPF/CNPJ): são lidos
 * uma vez e o state sai do histórico na hora, então recarregar ou voltar não traz o documento de volta.
 */
export const usePedidoPagamento = () => {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [conta] = useState(() => (ehContaRecemCriada(location.state) ? location.state : null));

  const temState = location.state != null;
  const { pathname, search } = location;
  useEffect(() => {
    if (temState) navigate({ pathname, search }, { replace: true, state: null });
  }, [temState, navigate, pathname, search]);

  const plano = planoDaUrl(params.get('plano'));
  const ciclo: CicloAssinatura = cicloDaUrl(params.get('ciclo')) ?? 'MENSAL';
  const escolhe = (p: PlanoAssinatura, c: CicloAssinatura) =>
    setParams({ plano: p.toLowerCase(), ciclo: c.toLowerCase() }, { replace: true });

  return { plano, ciclo, conta, escolhe };
};

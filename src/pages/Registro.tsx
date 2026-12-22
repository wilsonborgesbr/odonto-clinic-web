import { useEffect, useState } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { cicloDaUrl, planoDaUrl } from '../lib/assinatura';
import { ContaCriadaCard } from './registro/ContaCriadaCard';
import { FormularioRegistro } from './registro/FormularioRegistro';
import { MolduraRegistro } from './registro/MolduraRegistro';
import { FaixaTeste } from './registro/TopoCadastro';
import { useFormRegistro } from './registro/useFormRegistro';

/**
 * Cadastro (esboço aprovado docs/landing-esbocos/cadastro.html). Fica no app, e não no site, para o JWT do
 * POST /auth/register-clinica ficar na origem certa: a conta nasce logada e "Abrir o Bokka" entra direto. Com "Assinar
 * agora" a conta nasce igual (em teste) e segue para /assinatura com o plano escolhido.
 * Aceita ?plano=start|pro|master, ?ciclo=mensal|anual e ?modo=assinar (links do site).
 */
export const Registro = () => {
  const { isAuthenticated } = useAuth();
  // Quem já chega logado vai para o início; depois de criar a conta (que já entra logada) a página continua aberta
  const [logadoAoAbrir] = useState(isAuthenticated);
  const [params] = useSearchParams();
  // O login sem clínica ativa manda o e-mail pelo estado da navegação (nunca pela URL)
  const { state } = useLocation() as { state: { email?: unknown; contaExistente?: unknown } | null };
  const [planoDoSite] = useState(() => planoDaUrl(params.get('plano')));
  const [inicio] = useState(() => ({
    modo: params.get('modo') === 'assinar' ? ('assinar' as const) : ('teste' as const),
    plano: planoDoSite ?? 'PRO',
    ciclo: cicloDaUrl(params.get('ciclo')) ?? 'MENSAL',
    email: typeof state?.email === 'string' ? state.email : undefined,
    contaExistente: state?.contaExistente === true,
  }));
  const form = useFormRegistro(inicio);

  const titulo = form.modo === 'assinar' ? 'Assinar o Bokka · Bokka' : 'Teste grátis · Bokka';
  useEffect(() => {
    const anterior = document.title;
    document.title = titulo;
    return () => {
      document.title = anterior;
    };
  }, [titulo]);

  if (logadoAoAbrir) return <Navigate to="/" replace />;

  return (
    <MolduraRegistro>
      {form.criada ? (
        <ContaCriadaCard email={form.criada.email} codigo={form.criada.codigo} />
      ) : (
        <>
          <FaixaTeste modo={form.modo} />
          <FormularioRegistro form={form} planoDoSite={planoDoSite} />
        </>
      )}
    </MolduraRegistro>
  );
};

import { useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ContaCriadaCard } from './registro/ContaCriadaCard';
import { FormularioRegistro } from './registro/FormularioRegistro';
import { MolduraRegistro } from './registro/MolduraRegistro';
import { FaixaTeste } from './registro/TopoCadastro';
import { useFormRegistro } from './registro/useFormRegistro';
import { PLANOS } from './registro/validacaoRegistro';

/**
 * Cadastro do teste grátis (esboço aprovado docs/landing-esbocos/cadastro.html). Fica no app, e não no site, para o
 * JWT do POST /auth/register-clinica ficar na origem certa: a conta nasce logada e "Abrir o Bokka" entra direto.
 */
export const Registro = () => {
  const { isAuthenticated } = useAuth();
  // Quem já chega logado vai para o início; depois de criar a conta (que já entra logada) a página continua aberta
  const [logadoAoAbrir] = useState(isAuthenticated);
  const [params] = useSearchParams();
  const plano = PLANOS[(params.get('plano') ?? '').toLowerCase()];
  const form = useFormRegistro();

  useEffect(() => {
    const anterior = document.title;
    document.title = 'Teste grátis · Bokka';
    return () => {
      document.title = anterior;
    };
  }, []);

  if (logadoAoAbrir) return <Navigate to="/" replace />;

  return (
    <MolduraRegistro>
      {form.criada ? (
        <ContaCriadaCard email={form.criada.email} codigo={form.criada.codigo} />
      ) : (
        <>
          <FaixaTeste />
          <FormularioRegistro form={form} plano={plano} />
        </>
      )}
    </MolduraRegistro>
  );
};

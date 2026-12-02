import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { CampoCodigo } from './CampoCodigo';
import { CampoTexto } from './CampoTexto';
import { ModoInicio, PlanoEscolhido } from './TopoCadastro';
import { botaoPrincipal, linkLegal } from './estiloRegistro';
import { mascaraWhatsapp } from './validacaoRegistro';
import type { Campo } from './validacaoRegistro';
import type { Enviando, useFormRegistro } from './useFormRegistro';

type Form = ReturnType<typeof useFormRegistro>;

const BotaoEnviar = ({ enviando }: { enviando: Enviando }) => (
  <button
    type="submit"
    aria-disabled={enviando ? true : undefined}
    className={cn(
      botaoPrincipal,
      'group mt-6',
      enviando ? 'cursor-progress bg-bokka-primary-hover' : 'cursor-pointer bg-bokka-primary hover:bg-bokka-primary-hover',
    )}
  >
    {enviando && (
      <i
        className="block w-[18px] h-[18px] rounded-full border-[2.5px] border-white/35 border-t-white animate-spin motion-reduce:animate-none"
        aria-hidden="true"
      />
    )}
    <span className="font-semibold text-[16.5px]">
      {enviando === 'verificando' ? 'Verificando o código…' : enviando === 'criando' ? 'Criando sua conta…' : 'Começar teste grátis'}
    </span>
    {!enviando && (
      <ArrowRight
        className="w-[18px] h-[18px] transition-transform group-hover:translate-x-[3px] motion-reduce:transition-none"
        strokeWidth={2.2}
        aria-hidden="true"
      />
    )}
  </button>
);

/** Formulário do teste grátis: campos, senha com "Mostrar", envio e aviso legal. */
export const FormularioRegistro = ({ form, plano }: { form: Form; plano?: string }) => {
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const { v, erroDe, muda, sai, registrar } = form;
  // Ao enviar de verdade, as senhas voltam a ficar ocultas
  useEffect(() => {
    if (form.enviando === 'criando') setMostrarSenha(false);
  }, [form.enviando]);
  // O que todo campo comum recebe do formulário
  const ligado = (campo: Campo, mascara: (s: string) => string = (s) => s) => ({
    campo,
    valor: v[campo],
    erro: erroDe(campo),
    onValor: (el: HTMLInputElement) => muda(campo, mascara(el.value)),
    onSair: () => sai(campo),
    registrar: registrar(campo),
  });

  return (
    <form
      onSubmit={(e) => void form.enviar(e)}
      noValidate
      aria-labelledby="cad-titulo"
      className="pt-5 sm:px-11 sm:pt-6 sm:pb-9"
    >
      {form.resumo && (
        <p role="alert" className="mt-0 mb-5 px-4 py-3 rounded-[10px] bg-bokka-danger-soft text-bokka-danger-ink text-[15px] font-semibold">
          {form.resumo}
        </p>
      )}
      <ModoInicio />
      {plano && <PlanoEscolhido plano={plano} />}

      <CampoTexto {...ligado('nome')} primeiro rotulo="Seu nome" type="text" autoComplete="name" autoCapitalize="words" />
      <CampoTexto
        {...ligado('email')}
        rotulo="E-mail"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
      />
      <CampoTexto
        {...ligado('whatsapp', mascaraWhatsapp)}
        rotulo="WhatsApp"
        dica="Com DDD."
        type="tel"
        autoComplete="tel-national"
        inputMode="tel"
        maxLength={16}
      />
      <CampoTexto
        {...ligado('clinica')}
        rotulo="Nome da clínica ou consultório"
        dica="Atende por conta própria? Pode ser o nome do seu consultório."
        type="text"
        autoComplete="organization"
        autoCapitalize="words"
      />
      <CampoCodigo
        valor={v.codigo}
        erro={erroDe('codigo')}
        estado={form.estadoCodigo}
        onValor={form.mudaCodigo}
        onSair={() => sai('codigo')}
        registrar={registrar('codigo')}
      />
      <CampoTexto
        {...ligado('senha')}
        rotulo="Crie uma senha"
        dica="Pelo menos 6 caracteres."
        type={mostrarSenha ? 'text' : 'password'}
        autoComplete="new-password"
        minLength={6}
        recuoDireita="pr-[100px]"
        adorno={
          <button
            type="button"
            aria-controls="senha senha2"
            onClick={() => setMostrarSenha((m) => !m)}
            className="absolute top-1 right-1 sm:top-0.5 sm:right-0.5 h-11 px-3.5 border-0 rounded-lg bg-transparent cursor-pointer hover:bg-bokka-primary-soft"
          >
            <span className="font-bold text-[14.5px] text-bokka-link">{mostrarSenha ? 'Ocultar' : 'Mostrar'}</span>
            <span className="sr-only"> senha</span>
          </button>
        }
      />
      <CampoTexto
        {...ligado('senha2')}
        rotulo="Confirme a senha"
        type={mostrarSenha ? 'text' : 'password'}
        autoComplete="new-password"
      />

      <BotaoEnviar enviando={form.enviando} />

      <p className="mt-3.5 mb-0 text-[13.5px] leading-normal text-bokka-ink-3 text-center text-balance">
        Ao criar a conta, você concorda com os{' '}
        <Link to="/termos" target="_blank" rel="noopener noreferrer" className={linkLegal}>
          Termos de uso
        </Link>{' '}
        e a{' '}
        <Link to="/privacidade" target="_blank" rel="noopener noreferrer" className={linkLegal}>
          Política de privacidade
        </Link>
        .
      </p>
    </form>
  );
};

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Info } from 'lucide-react';
import { NOME_PLANO, mascararDocumento } from '../../lib/assinatura';
import { cn } from '../../lib/utils';
import { CampoTexto } from './CampoTexto';
import { EscolhaPlano, ModoInicio, PlanoEscolhido } from './TopoCadastro';
import { botaoPrincipal, linkLegal } from './estiloRegistro';
import { mascaraWhatsapp } from './validacaoRegistro';
import type { Campo, Modo } from './validacaoRegistro';
import type { Enviando, useFormRegistro } from './useFormRegistro';
import type { PlanoAssinatura } from '../../types';

type Form = ReturnType<typeof useFormRegistro>;

/** Cadastro de outro local pela conta logada: o que muda para quem cadastra. */
const AVISO_NOVO_LOCAL = 'O novo local terá assinatura própria e dados separados. Você será o proprietário.';

const ROTULO_ENVIAR: Record<Modo, string> = { teste: 'Começar teste grátis', assinar: 'Continuar para o pagamento' };

const BotaoEnviar = ({ enviando, modo }: { enviando: Enviando; modo: Modo }) => (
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
      {enviando === 'criando' ? 'Criando sua conta…' : ROTULO_ENVIAR[modo]}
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

/** Formulário do cadastro: modo, plano (para assinar), campos, senha com "Mostrar", envio e aviso legal. */
export const FormularioRegistro = ({ form, planoDoSite }: { form: Form; planoDoSite: PlanoAssinatura | null }) => {
  const refResumo = useRef<HTMLParagraphElement>(null);
  // Erro sem campo para focar (409, 400 neutro do servidor): o aviso fica no topo, longe do botão; rola até ele.
  // Com campo inválido o foco já vai para o campo, e a tela não pula.
  useEffect(() => {
    const el = refResumo.current;
    if (!el || document.activeElement?.getAttribute('aria-invalid') === 'true') return;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({ block: 'center' });
  }, [form.resumo]);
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
        <p ref={refResumo} role="alert" className="mt-0 mb-5 px-4 py-3 rounded-[10px] bg-bokka-danger-soft text-bokka-danger-ink text-[15px] font-semibold">
          {form.resumo}
        </p>
      )}
      {form.novoLocal && (
        <p className="mt-0 mb-5 flex items-start gap-2.5 rounded-[10px] border border-bokka-info/30 bg-bokka-info-soft px-4 py-3 text-[15px] leading-snug text-bokka-info-ink">
          <Info className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{AVISO_NOVO_LOCAL}</span>
        </p>
      )}
      <ModoInicio modo={form.modo} onModo={form.mudaModo} />
      {form.modo === 'assinar' ? (
        <EscolhaPlano plano={form.plano} onPlano={form.setPlano} ciclo={form.ciclo} onCiclo={form.setCiclo} />
      ) : (
        planoDoSite && <PlanoEscolhido plano={NOME_PLANO[planoDoSite]} />
      )}

      <CampoTexto {...ligado('nome')} primeiro rotulo="Nome" type="text" autoComplete="name" autoCapitalize="words" />
      <CampoTexto
        {...ligado('email')}
        rotulo="E-mail"
        // Outro local na própria conta: o e-mail é o da conta logada
        readOnly={form.novoLocal}
        dica={form.novoLocal ? 'E-mail da sua conta Bokka.' : undefined}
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
        dica="Para atendimento autônomo, informe o nome do consultório."
        type="text"
        autoComplete="organization"
        autoCapitalize="words"
      />
      {form.modo === 'assinar' && (
        <CampoTexto
          {...ligado('documento', mascararDocumento)}
          rotulo="CPF ou CNPJ"
          dica="Para a cobrança da assinatura. Se a clínica tiver CNPJ, use o CNPJ."
          type="text"
          autoComplete="off"
          spellCheck={false}
          maxLength={18}
        />
      )}
      <CampoTexto
        {...ligado('senha')}
        rotulo={form.contaExistente ? 'Senha da sua conta Bokka' : 'Crie uma senha'}
        dica={
          form.contaExistente ? (
            <>
              A nova clínica ficará na sua conta atual, com o mesmo e-mail e a mesma senha.{' '}
              <Link to="/recuperar-senha" className="font-semibold text-bokka-link hover:underline">
                Esqueci minha senha
              </Link>
            </>
          ) : (
            'Pelo menos 6 caracteres.'
          )
        }
        type={mostrarSenha ? 'text' : 'password'}
        autoComplete={form.contaExistente ? 'current-password' : 'new-password'}
        minLength={form.contaExistente ? undefined : 6}
        recuoDireita="pr-[100px]"
        adorno={
          <button
            type="button"
            aria-controls={form.contaExistente ? 'senha' : 'senha senha2'}
            onClick={() => setMostrarSenha((m) => !m)}
            className="absolute top-1 right-1 sm:top-0.5 sm:right-0.5 h-11 px-3.5 border-0 rounded-lg bg-transparent cursor-pointer hover:bg-bokka-primary-soft"
          >
            <span className="font-bold text-[14.5px] text-bokka-link">{mostrarSenha ? 'Ocultar' : 'Mostrar'}</span>
            <span className="sr-only"> senha</span>
          </button>
        }
      />
      {!form.contaExistente && (
        <CampoTexto
          {...ligado('senha2')}
          rotulo="Confirme a senha"
          type={mostrarSenha ? 'text' : 'password'}
          autoComplete="new-password"
        />
      )}

      <BotaoEnviar enviando={form.enviando} modo={form.modo} />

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

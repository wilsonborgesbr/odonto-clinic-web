import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { TITULO_FONTE, botaoPrincipal } from './estiloRegistro';

/** Tela depois do cadastro: a conta já está logada, então "Abrir o Bokka" entra direto no início. */
export const ContaCriadaCard = ({ email, codigo }: { email: string; codigo: string }) => {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    tituloRef.current?.focus();
  }, []);

  return (
    <div className="pt-2 sm:px-11 sm:pt-10 sm:pb-9">
      <span className="grid place-items-center w-[52px] h-[52px] rounded-full bg-bokka-success-soft text-bokka-success-ink">
        <Check className="w-[26px] h-[26px]" strokeWidth={2.6} aria-hidden="true" />
      </span>
      <h1
        ref={tituloRef}
        tabIndex={-1}
        style={{ ...TITULO_FONTE, outline: 'none' }}
        className="mt-[18px] mb-0 text-[25px] sm:text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-bokka-ink text-balance"
      >
        Conta criada. <span className="whitespace-nowrap">Boas-vindas</span> ao Bokka!
      </h1>
      <p className="mt-3 mb-0 text-base leading-[1.55] text-bokka-ink-2">
        Enviamos um e-mail para <b className="text-bokka-ink [overflow-wrap:anywhere]">{email}</b>. Abra a mensagem e
        confirme seu e-mail.
      </p>
      <div className="grid gap-1 mt-[22px] px-4 py-3.5 border border-bokka-border rounded-xl bg-bokka-surface-2">
        <span className="text-sm font-semibold text-bokka-ink-2">Código da sua clínica</span>
        <b className="font-mono text-[17px] text-bokka-ink [overflow-wrap:anywhere]">{codigo}</b>
        <small className="text-sm leading-[1.45] text-bokka-ink-3">
          Identifica a sua clínica no Bokka. Para entrar, basta o e-mail e a senha.
        </small>
      </div>
      <Link to="/" replace className={`${botaoPrincipal} group mt-6 bg-bokka-primary hover:bg-bokka-primary-hover no-underline`}>
        <span className="font-semibold text-[16.5px]">Abrir o Bokka</span>
        <ArrowRight
          className="w-[18px] h-[18px] transition-transform group-hover:translate-x-[3px] motion-reduce:transition-none"
          strokeWidth={2.2}
          aria-hidden="true"
        />
      </Link>
    </div>
  );
};

import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { TITULO_FONTE, botaoPrincipal } from './estiloRegistro';

/**
 * Tela depois do cadastro: a conta já está logada, então "Abrir o Bokka" entra direto no início. Com outro local na
 * mesma conta (novoLocal), a sessão já está nele e não há conta nova nem e-mail a confirmar para anunciar.
 */
export const ContaCriadaCard = ({ email, novoLocal = false }: { email: string; novoLocal?: boolean }) => {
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
        {novoLocal ? (
          'Novo local cadastrado na sua conta.'
        ) : (
          <>
            Conta criada. <span className="whitespace-nowrap">Boas-vindas</span> ao Bokka!
          </>
        )}
      </h1>
      <p className="mt-3 mb-0 text-base leading-[1.55] text-bokka-ink-2">
        {novoLocal ? (
          <>
            Você já está nele, com o mesmo e-mail e a mesma senha. Para alternar entre os locais, use o nome do local no
            topo do sistema.
          </>
        ) : (
          <>
            Enviamos um e-mail para <b className="text-bokka-ink [overflow-wrap:anywhere]">{email}</b>. Abra a mensagem
            e confirme seu e-mail.
          </>
        )}
      </p>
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

import { Check } from 'lucide-react';
import { TITULO_FONTE } from './estiloRegistro';

/** Faixa azul do topo do cartão: título em duas cores e as duas garantias. */
export const FaixaTeste = () => (
  <div className="-mx-4 -mt-6 px-4 pt-[22px] pb-5 sm:m-0 sm:px-11 sm:pt-[30px] sm:pb-6 sm:rounded-t-[15px] text-white bg-[linear-gradient(120deg,#2A6BF2_0%,#2A6BF2_45%,#1747B0_100%)]">
    <h1
      id="cad-titulo"
      style={TITULO_FONTE}
      className="m-0 text-[25px] sm:text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-white text-balance"
    >
      Teste o Bokka <span className="text-[#FFF6D9] whitespace-nowrap">7 dias grátis,</span> com tudo liberado.
    </h1>
    <ul className="list-none mt-3 sm:mt-3.5 mb-0 p-0 flex flex-wrap gap-x-3.5 sm:gap-x-4 gap-y-1.5">
      {['Sem cartão de crédito', 'Cancele quando quiser'].map((g) => (
        <li key={g} className="flex items-center gap-1.5 text-sm sm:text-[14.5px] font-medium text-white">
          <span className="grid place-items-center w-[18px] h-[18px] rounded-full bg-white text-bokka-link shrink-0">
            <Check className="w-[11px] h-[11px]" strokeWidth={2.6} aria-hidden="true" />
          </span>
          {g}
        </li>
      ))}
    </ul>
  </div>
);

const opcao = 'relative flex items-center justify-center min-h-11 sm:min-h-10 px-2.5 rounded-[9px] text-sm font-semibold text-center';
const radio = 'absolute inset-0 w-full h-full m-0 opacity-0 cursor-[inherit]';

/** Como começar: hoje só o teste grátis. "Assinar agora" (pagamento direto) fica desabilitado com "Em breve". */
export const ModoInicio = () => (
  <fieldset className="grid grid-cols-2 gap-1 mt-0 mx-0 mb-5 p-1 border-0 rounded-xl bg-bokka-surface-3 min-w-0">
    <legend className="sr-only">Como você quer começar?</legend>
    <label
      className={`${opcao} cursor-pointer bg-bokka-surface text-bokka-link-hover shadow-[0_1px_3px_rgb(11_18_32/0.14),inset_0_0_0_1px_var(--color-bokka-primary-ring)] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-bokka-primary has-[input:focus-visible]:outline-offset-2`}
    >
      <input type="radio" name="modo" value="teste" defaultChecked className={radio} style={{ outline: 'none' }} />
      <span className="max-[440px]:hidden">Começar 7 dias grátis</span>
      <span className="hidden max-[440px]:inline">7 dias grátis</span>
    </label>
    <label className={`${opcao} text-bokka-ink-3 cursor-not-allowed`}>
      <input type="radio" name="modo" value="assinar" disabled aria-describedby="cad-modo-breve" className={radio} />
      <span>Assinar agora</span>
      <span
        id="cad-modo-breve"
        className="absolute -top-[9px] right-1.5 inline-flex items-center h-[18px] px-[7px] rounded-full bg-bokka-primary-soft shadow-[0_0_0_2px_var(--color-bokka-surface)] text-bokka-link-hover text-[11px] font-bold pointer-events-none"
      >
        Em breve
      </span>
    </label>
  </fieldset>
);

/** Aparece quando a pessoa veio de um card de plano do site (/registro?plano=pro). */
export const PlanoEscolhido = ({ plano }: { plano: string }) => (
  <p className="mt-0 mb-5 px-3.5 py-2.5 rounded-[10px] bg-bokka-primary-soft text-sm leading-normal text-bokka-ink-2">
    Plano escolhido: <b className="text-bokka-link-hover">{plano}</b>. Nos 7 dias de teste, tudo fica liberado.
  </p>
);

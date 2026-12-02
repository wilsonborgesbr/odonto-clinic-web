/** Peças de estilo repetidas no cadastro (esboço cadastro.html). */

export const SITE = 'https://bokka.com.br';

/** Títulos na fonte do site; o app só carrega a Schibsted Grotesk 800 para isto. */
export const TITULO_FONTE = { fontFamily: '"Schibsted Grotesk", var(--font-sans)' };

/** Botão grande arredondado (enviar e "Abrir o Bokka"). O tamanho do texto vai no <span>: o reset de <button> o anula. */
export const botaoPrincipal =
  'w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full border-0 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_4px_10px_-4px_rgb(11_18_32/0.28)] transition-colors motion-reduce:transition-none';

export const linkRodape =
  'inline-flex items-center min-h-12 sm:min-h-11 text-bokka-ink-2 underline underline-offset-[3px] hover:text-bokka-link';

export const linkLegal = 'inline-block py-1 sm:py-0 text-bokka-ink-2 underline underline-offset-[3px] hover:text-bokka-link';

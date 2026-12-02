import type { InputHTMLAttributes, ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { Campo } from './validacaoRegistro';

// O reset global (input/button { font: inherit; color: inherit }, fora de camada) vence `text-*` do Tailwind nesses
// elementos: tamanho e cor do texto vão no contêiner, e o anel global de :focus-visible sai pelo style.
const campoInput =
  'w-full h-[52px] sm:h-12 px-3.5 rounded-[10px] border bg-bokka-surface transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none';

const bordaInput = (invalido: boolean, livre: boolean) =>
  invalido
    ? 'border-bokka-danger-ink shadow-[0_0_0_1px_var(--color-bokka-danger-ink)] focus:shadow-[0_0_0_1px_var(--color-bokka-danger-ink),0_0_0_4px_rgb(185_28_28/0.14)]'
    : cn(
        livre ? 'border-bokka-success-ink' : 'border-bokka-field-edge hover:border-bokka-ink-3',
        'focus:border-bokka-primary focus:shadow-[0_0_0_1px_var(--color-bokka-primary),0_0_0_4px_rgb(42_107_242/0.18)]',
      );

export const ErroCampo = ({ id, texto }: { id: string; texto?: string }) =>
  texto ? (
    <p id={id} className="flex items-start gap-1.5 m-0 text-sm font-semibold leading-[1.45] text-bokka-danger-ink">
      <AlertCircle className="w-[17px] h-[17px] mt-px shrink-0" strokeWidth={2.2} aria-hidden="true" />
      <span>{texto}</span>
    </p>
  ) : null;

type InputNativo = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'name' | 'value' | 'onChange' | 'onBlur' | 'className' | 'style'
>;

export interface CampoTextoProps extends InputNativo {
  campo: Campo;
  rotulo: string;
  valor: string;
  erro?: string;
  onValor: (el: HTMLInputElement) => void;
  onSair: () => void;
  registrar: (el: HTMLInputElement | null) => void;
  dica?: ReactNode;
  /** Esconde a dica enquanto outra linha (status do código) ocupa o lugar dela. */
  ocultarDica?: boolean;
  /** Linha extra abaixo do campo, antes da dica (status do código). */
  status?: ReactNode;
  /** Ícone ou botão posicionado dentro do campo. */
  adorno?: ReactNode;
  /** Espaço à direita reservado para o adorno. */
  recuoDireita?: string;
  livre?: boolean;
  primeiro?: boolean;
}

/** Rótulo, campo, dica e erro no padrão do cadastro (esboço cadastro.html). */
export const CampoTexto = ({
  campo,
  rotulo,
  valor,
  erro,
  onValor,
  onSair,
  registrar,
  dica,
  ocultarDica = false,
  status,
  adorno,
  recuoDireita,
  livre = false,
  primeiro = false,
  ...nativo
}: CampoTextoProps) => {
  const descricao = [dica ? `${campo}-dica` : '', erro ? `${campo}-erro` : ''].filter(Boolean).join(' ');
  return (
    <div className={cn('grid gap-1.5', !primeiro && 'mt-[18px] sm:mt-4')}>
      <label htmlFor={campo} className="text-[15px] font-semibold text-bokka-ink">
        {rotulo}
      </label>
      <div className="relative text-base text-bokka-ink">
        <input
          {...nativo}
          id={campo}
          name={campo}
          ref={registrar}
          value={valor}
          required
          onChange={(e) => onValor(e.target)}
          onBlur={onSair}
          aria-invalid={erro ? true : undefined}
          aria-describedby={descricao || undefined}
          style={{ outline: 'none' }}
          className={cn(campoInput, recuoDireita, bordaInput(!!erro, livre))}
        />
        {adorno}
      </div>
      {status}
      {dica && (
        <p id={`${campo}-dica`} className={cn('m-0 text-sm leading-[1.45] text-bokka-ink-3', ocultarDica && 'hidden')}>
          {dica}
        </p>
      )}
      <ErroCampo id={`${campo}-erro`} texto={erro} />
    </div>
  );
};

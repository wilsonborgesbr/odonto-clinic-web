import { AlertCircle, Check } from 'lucide-react';
import { CampoTexto } from './CampoTexto';
import { MSG_CODIGO_OCUPADO } from './validacaoRegistro';
import type { EstadoCodigo } from './validacaoRegistro';

interface CampoCodigoProps {
  valor: string;
  erro?: string;
  estado: EstadoCodigo;
  onValor: (el: HTMLInputElement) => void;
  onSair: () => void;
  registrar: (el: HTMLInputElement | null) => void;
}

/** Código da clínica com a checagem ao vivo: ícone dentro do campo e uma linha para dica, status ou erro. */
export const CampoCodigo = ({ valor, erro, estado, onValor, onSair, registrar }: CampoCodigoProps) => {
  const ocupaLinha = !!erro || estado === 'verificando' || estado === 'livre';
  return (
    <CampoTexto
      campo="codigo"
      rotulo="Código da clínica ou consultório"
      valor={valor}
      erro={erro}
      onValor={onValor}
      onSair={onSair}
      registrar={registrar}
      type="text"
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      maxLength={40}
      recuoDireita="pr-[46px]"
      livre={estado === 'livre'}
      dica="Identifica a clínica no Bokka. De 4 a 40 letras, números ou hífens."
      ocultarDica={ocupaLinha}
      adorno={
        <span className="absolute top-1/2 right-3.5 w-5 h-5 -translate-y-1/2 pointer-events-none" aria-hidden="true">
          {erro ? (
            <AlertCircle className="w-5 h-5 text-bokka-danger-ink" strokeWidth={2.2} />
          ) : estado === 'verificando' ? (
            <i className="block w-5 h-5 rounded-full border-[2.5px] border-bokka-border-strong border-t-bokka-primary animate-spin motion-reduce:animate-none" />
          ) : estado === 'livre' ? (
            <Check className="w-5 h-5 text-bokka-success-ink" strokeWidth={2.6} />
          ) : null}
        </span>
      }
      status={
        <>
          {!erro && estado === 'verificando' && (
            <p className="m-0 text-sm font-semibold leading-[1.45] text-bokka-ink-2" aria-hidden="true">
              Verificando…
            </p>
          )}
          {!erro && estado === 'livre' && (
            <p className="m-0 text-sm font-semibold leading-[1.45] text-bokka-success-ink" aria-hidden="true">
              Disponível
            </p>
          )}
          <span className="sr-only" role="status">
            {estado === 'livre' ? `Código ${valor} disponível.` : estado === 'ocupado' ? MSG_CODIGO_OCUPADO : ''}
          </span>
        </>
      }
    />
  );
};

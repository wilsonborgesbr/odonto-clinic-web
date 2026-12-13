import { useEffect, useId, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '../../components/ui/Button';

interface CopiarCodigoProps {
  rotulo: string;
  /** O que vai para a área de transferência (Pix copia e cola, linha digitável só com dígitos). */
  valor: string;
  /** Como aparece na tela, se diferente do copiado (linha digitável com os pontos). */
  exibido?: string;
  textoBotao: string;
  /** Aviso depois de copiar. */
  textoCopiado?: string;
}

type Estado = 'livre' | 'copiado' | 'selecionado';

/** Código longo com botão de copiar. Sem acesso à área de transferência, seleciona o texto para o Ctrl+C. */
export const CopiarCodigo = ({
  rotulo,
  valor,
  exibido,
  textoBotao,
  textoCopiado = 'Código copiado. Cole-o no aplicativo do banco.',
}: CopiarCodigoProps) => {
  const id = useId();
  const campoRef = useRef<HTMLTextAreaElement>(null);
  const [estado, setEstado] = useState<Estado>('livre');

  useEffect(() => {
    if (estado === 'livre') return;
    const t = window.setTimeout(() => setEstado('livre'), 4000);
    return () => window.clearTimeout(t);
  }, [estado]);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(valor);
      setEstado('copiado');
    } catch {
      campoRef.current?.focus();
      campoRef.current?.select();
      setEstado('selecionado');
    }
  };

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-bokka-ink">
        {rotulo}
      </label>
      <textarea
        id={id}
        ref={campoRef}
        readOnly
        rows={exibido ? 2 : 3}
        value={exibido ?? valor}
        onFocus={(e) => e.currentTarget.select()}
        className="block w-full resize-none rounded-lg border border-bokka-field-edge bg-bokka-surface-2 px-3 py-2 font-mono text-[13px] leading-relaxed text-bokka-ink break-all"
      />
      <Button
        type="button"
        variant={estado === 'copiado' ? 'secondary' : 'primary'}
        fullWidth
        icon={
          estado === 'copiado' ? (
            <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Copy className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          )
        }
        onClick={() => void copiar()}
      >
        {estado === 'copiado' ? 'Copiado' : textoBotao}
      </Button>
      <p aria-live="polite" className="min-h-4 text-xs text-bokka-ink-3">
        {estado === 'copiado' && textoCopiado}
        {estado === 'selecionado' && 'Não foi possível copiar automaticamente. O texto está selecionado: use Ctrl+C.'}
      </p>
    </div>
  );
};

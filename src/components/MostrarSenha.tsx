import { Eye, EyeOff } from 'lucide-react';

interface MostrarSenhaProps {
  visivel: boolean;
  onToggle: () => void;
  /** O que o campo guarda, para o leitor de tela ("Mostrar chave"). */
  oQue?: string;
}

/** Botão de olho dos campos de senha (e de outros segredos, como a chave de API do Asaas). */
export const MostrarSenha = ({ visivel, onToggle, oQue = 'senha' }: MostrarSenhaProps) => (
  <button
    type="button"
    onClick={onToggle}
    aria-label={visivel ? `Ocultar ${oQue}` : `Mostrar ${oQue}`}
    aria-pressed={visivel}
    className="-m-2 p-2 text-bokka-ink-3 hover:text-bokka-ink rounded-md"
  >
    {visivel ? (
      <EyeOff className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
    ) : (
      <Eye className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
    )}
  </button>
);

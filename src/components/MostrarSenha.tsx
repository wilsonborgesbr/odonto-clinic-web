import { Eye, EyeOff } from 'lucide-react';

/** Botão de olho dos campos de senha das telas públicas. */
export const MostrarSenha = ({ visivel, onToggle }: { visivel: boolean; onToggle: () => void }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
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

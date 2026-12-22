import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/** Link discreto de volta ao login. */
export const VoltarLogin = () => (
  <div className="flex justify-center">
    <Link
      to="/login"
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover"
    >
      <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      Voltar para o login
    </Link>
  </div>
);

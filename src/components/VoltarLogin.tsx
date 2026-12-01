import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { comCodigo } from '../lib/clinicaStorage';

/** Link discreto de volta ao login, com o código da clínica quando se sabe qual é. */
export const VoltarLogin = ({ codigo }: { codigo: string }) => (
  <div className="flex justify-center">
    <Link
      to={comCodigo('/login', codigo)}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover"
    >
      <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      Voltar para o login
    </Link>
  </div>
);

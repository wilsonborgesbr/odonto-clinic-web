import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, User, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BokkaMark } from '../components/BokkaMark';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { applyApiError } from '../lib/formErrors';
import { normalizeEmail } from '../lib/utils';
import { bokkaToast } from '../components/ui/Toast';

export const Registro = () => {
  const { registerClinica } = useAuth();
  const navigate = useNavigate();
  const [clinicaCodigo, setClinicaCodigo] = useState('');
  const [clinicaNome, setClinicaNome] = useState('');
  const [adminNome, setAdminNome] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);
    try {
      await registerClinica({
        clinicaCodigo: clinicaCodigo.trim().toLowerCase(),
        clinicaNome: clinicaNome.trim(),
        adminNome: adminNome.trim(),
        adminEmail: normalizeEmail(adminEmail),
        adminPassword,
      });
      bokkaToast.success('Conta criada. Boas-vindas ao Bokka!');
      navigate('/', { replace: true });
    } catch (err) {
      applyApiError(err, {
        campos: ['clinicaCodigo', 'clinicaNome', 'adminNome', 'adminEmail', 'adminPassword'],
        setErrors: setFieldErrors,
        setGlobalError: setError,
        fallback: 'Não foi possível criar a conta.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bokka-page flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[480px]">
        <div className="flex flex-col items-center mb-8">
          <BokkaMark size={44} />
          <h1 className="text-2xl font-bold tracking-tight text-bokka-ink mt-4">
            Criar sua conta no Bokka
          </h1>
          <p className="text-sm text-bokka-ink-3 mt-1 text-center max-w-xs">
            Para clínicas, consultórios e dentistas autônomos. Você terá acesso total e poderá
            criar o acesso da equipe depois, em Usuários e permissões.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-bokka-surface border border-bokka-border rounded-2xl p-6 shadow-sm space-y-5"
        >
          {error && (
            <div className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-bokka-ink-3 mb-3">
              Sobre a clínica ou consultório
            </h2>
            <div className="space-y-4">
              <Input
                label="Código da clínica"
                required
                value={clinicaCodigo}
                onChange={(e) => setClinicaCodigo(e.target.value)}
                placeholder="minhaclinica"
                hint="Sua equipe usa este código para entrar no sistema. De 4 a 40 letras minúsculas e números."
                leadingIcon={<Building2 className="w-4 h-4" strokeWidth={1.75} />}
                error={fieldErrors.clinicaCodigo}
                minLength={4}
                maxLength={40}
              />
              <Input
                label="Nome da clínica ou consultório"
                required
                value={clinicaNome}
                onChange={(e) => setClinicaNome(e.target.value)}
                placeholder="Ex.: Odonto Socorro ou Consultório Silva"
                error={fieldErrors.clinicaNome}
              />
            </div>
          </div>

          <div className="border-t border-bokka-border pt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-bokka-ink-3 mb-3">
              Seus dados de acesso
            </h2>
            <div className="space-y-4">
              <Input
                label="Nome completo"
                required
                autoComplete="name"
                value={adminNome}
                onChange={(e) => setAdminNome(e.target.value)}
                placeholder="Ex.: Ana Souza"
                leadingIcon={<User className="w-4 h-4" strokeWidth={1.75} />}
                error={fieldErrors.adminNome}
              />
              <Input
                label="E-mail"
                type="email"
                required
                autoComplete="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="voce@email.com"
                leadingIcon={<Mail className="w-4 h-4" strokeWidth={1.75} />}
                error={fieldErrors.adminEmail}
              />
              <Input
                label="Senha"
                type="password"
                required
                autoComplete="new-password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                leadingIcon={<Lock className="w-4 h-4" strokeWidth={1.75} />}
                error={fieldErrors.adminPassword}
                minLength={6}
              />
            </div>
          </div>

          <Button type="submit" loading={loading} fullWidth size="lg">
            Criar minha conta
          </Button>

          <p className="text-xs text-bokka-ink-3 text-center leading-relaxed">
            Ao criar a conta, você concorda com os{' '}
            <Link
              to="/termos"
              target="_blank"
              rel="noopener noreferrer"
              className="text-bokka-primary-text font-semibold hover:text-bokka-primary-text-hover"
            >
              Termos de Serviço
            </Link>{' '}
            e a{' '}
            <Link
              to="/privacidade"
              target="_blank"
              rel="noopener noreferrer"
              className="text-bokka-primary-text font-semibold hover:text-bokka-primary-text-hover"
            >
              Política de Privacidade
            </Link>
            .
          </p>

          <p className="text-sm text-bokka-ink-3 text-center">
            Já tem conta?{' '}
            <Link
              to="/login"
              className="text-bokka-primary-text font-semibold hover:text-bokka-primary-text-hover"
            >
              Entrar
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

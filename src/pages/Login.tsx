import { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Building2, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthShell, PainelEstado } from '../components/AuthShell';
import { EscolhaClinica } from '../components/EscolhaClinica';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { ApiError } from '../lib/api';
import { lerUltimaClinica } from '../lib/clinicaStorage';
import { normalizeEmail, validateEmail } from '../lib/utils';
import { loginTemToken } from '../services/authService';
import type { SelecaoClinicaDTO } from '../types';

const MSG_SELECAO_EXPIRADA = 'A seleção expirou. Digite sua senha novamente.';
const MSG_SELECAO_FALHOU = 'Não foi possível entrar neste local.';
const MSG_SEM_ACESSO = 'Você não tem acesso ativo a nenhuma clínica.';

/**
 * Login da conta única (docs/contrato-conta-unica.md): só e-mail e senha. Com 1 clínica entra direto; com 2 ou mais,
 * tela cheia "Escolha onde deseja entrar"; sem vínculo ativo, aviso com o caminho para criar a própria clínica.
 * Links antigos com ?c= continuam abrindo esta tela: o código é ignorado.
 */
export const Login = () => {
  const { login, selecionarClinica } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [semAcesso, setSemAcesso] = useState(false);

  // Escolha da clínica (conta com 2 ou mais clínicas)
  const [selecao, setSelecao] = useState<SelecaoClinicaDTO | null>(null);
  const [escolhendoId, setEscolhendoId] = useState<string | null>(null);
  const [erroSeletor, setErroSeletor] = useState<string | null>(null);

  const [erros, setErros] = useState<{ email?: string; senha?: string }>({});
  const emailRef = useRef<HTMLInputElement>(null);
  const senhaRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const novos = {
      email: validateEmail(email, { required: true }),
      senha: password ? undefined : 'Informe sua senha.',
    };
    setErros(novos);
    if (novos.email || novos.senha) {
      (novos.email ? emailRef : senhaRef).current?.focus();
      return;
    }

    setLoading(true);
    try {
      const resultado = await login({ email: normalizeEmail(email), password });
      if (!loginTemToken(resultado)) {
        setErroSeletor(null);
        setSelecao(resultado);
        return;
      }
      navigate('/', { replace: true });
    } catch (err) {
      // 403 com mensagem: senha certa, mas nenhum vínculo ativo (o de sessão inválida não tem mensagem)
      if (err instanceof ApiError && err.status === 403 && typeof err.payload?.mensagem === 'string') {
        setPassword('');
        setSemAcesso(true);
        return;
      }
      setError(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível entrar. Confira o e-mail e a senha.');
    } finally {
      setLoading(false);
    }
  };

  const escolherClinica = async (clinicaId: string) => {
    if (!selecao) return;
    setErroSeletor(null);
    setEscolhendoId(clinicaId);
    try {
      await selecionarClinica(selecao.ticket, clinicaId);
      navigate('/', { replace: true });
    } catch (err) {
      // Ticket vencido ou inválido: volta para a senha. Outras falhas deixam a lista clicável.
      const expirou = err instanceof ApiError && [400, 401, 410].includes(err.status);
      if (expirou) {
        setSelecao(null);
        setPassword('');
        setError(MSG_SELECAO_EXPIRADA);
      } else {
        setErroSeletor(MSG_SELECAO_FALHOU);
      }
    } finally {
      setEscolhendoId(null);
    }
  };

  const sairDaSelecao = () => {
    setSelecao(null);
    setPassword('');
  };

  if (semAcesso) {
    return (
      <AuthShell title="Sem acesso ativo" focusKey="sem-acesso">
        <PainelEstado
          tom="info"
          icone={Building2}
          acoes={
            <div className="space-y-3">
              <Button
                type="button"
                fullWidth
                size="lg"
                onClick={() => navigate('/registro', { state: { email: normalizeEmail(email), contaExistente: true } })}
              >
                Criar minha clínica
              </Button>
              <Button type="button" variant="ghost" fullWidth onClick={() => setSemAcesso(false)}>
                Voltar para o login
              </Button>
            </div>
          }
        >
          <p className="font-semibold text-bokka-ink">{MSG_SEM_ACESSO}</p>
          <p className="mt-2">
            O seu acesso às clínicas foi encerrado ou desativado. Se isso não era esperado, fale com o responsável pela
            clínica. Você também pode criar a sua própria clínica com este mesmo e-mail e senha.
          </p>
        </PainelEstado>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Entrar no Bokka" subtitle="Gerencie a rotina da sua clínica ou consultório.">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error && (
          <div
            role="alert"
            className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2"
          >
            {error}
          </div>
        )}

        <Input
          ref={emailRef}
          label="E-mail"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErros((a) => ({ ...a, email: undefined }));
          }}
          placeholder="voce@email.com"
          error={erros.email}
          aria-invalid={!!erros.email}
          leadingIcon={<Mail className="w-4 h-4" strokeWidth={1.75} />}
        />

        <Input
          ref={senhaRef}
          label="Senha"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setErros((a) => ({ ...a, senha: undefined }));
          }}
          placeholder="••••••••"
          error={erros.senha}
          aria-invalid={!!erros.senha}
          leadingIcon={<Lock className="w-4 h-4" strokeWidth={1.75} />}
        />

        <div className="flex justify-end -mt-2">
          <Link
            to="/recuperar-senha"
            className="text-sm text-bokka-primary-text font-semibold hover:text-bokka-primary-text-hover"
          >
            Esqueci minha senha
          </Link>
        </div>

        <Button type="submit" loading={loading} fullWidth size="lg">
          Entrar
        </Button>

        <p className="text-sm text-bokka-ink-3 text-center">
          Ainda não tem conta?{' '}
          <Link
            to="/registro"
            className="text-bokka-primary-text font-semibold hover:text-bokka-primary-text-hover"
          >
            Cadastre-se agora
          </Link>
        </p>
      </form>

      <EscolhaClinica
        open={!!selecao}
        clinicas={selecao?.clinicas ?? []}
        ultimaId={lerUltimaClinica()}
        ticket={selecao?.ticket}
        escolhendoId={escolhendoId}
        erro={erroSeletor}
        onEscolher={(id) => void escolherClinica(id)}
        onSair={sairDaSelecao}
        rotuloSair="Entrar com outra conta"
        email={normalizeEmail(email)}
      />
    </AuthShell>
  );
};

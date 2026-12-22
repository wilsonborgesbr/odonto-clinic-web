import { useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Building2, Lock, WifiOff } from 'lucide-react';
import { AuthShell, PainelEstado } from '../components/AuthShell';
import { MedidorForcaSenha } from '../components/MedidorForcaSenha';
import { MostrarSenha } from '../components/MostrarSenha';
import { VoltarLogin } from '../components/VoltarLogin';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { Skeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';
import { SENHA_MIN_CARACTERES } from '../lib/utils';
import { useValidarConvite } from '../services/authService';

const SENHA_MAX_CARACTERES = 72;
const MSG_FALHA = 'Não foi possível ativar sua conta. Tente novamente.';

/** Sem resposta ou erro do servidor: o convite pode estar bom, então não é "inválido". */
const falhaDeServidor = (err: unknown) =>
  !(err instanceof ApiError) || err.status === 0 || err.status === 429 || err.status >= 500;

/**
 * Tela pública do convite. Sem conta no Bokka, a pessoa cria a senha; com conta (docs/contrato-conta-unica.md,
 * seção 5), confirma com a senha que já usa e a clínica passa a fazer parte da mesma conta. Em ambos, já entra.
 * Links antigos com ?c= continuam valendo: o código é ignorado.
 */
export const AtivarConta = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, ativarConta } = useAuth();
  const token = params.get('token')?.trim() || null;

  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [verConfirmacao, setVerConfirmacao] = useState(false);
  const [erros, setErros] = useState<{ senha?: string; confirmacao?: string }>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [conviteRejeitado, setConviteRejeitado] = useState(false);
  const idMedidor = useId();

  // Ao ativar, entrar na conta limpa o cache: sem pausar, a consulta refaria com o convite já consumido.
  const conviteQ = useValidarConvite(token, !salvando);
  const convite = conviteQ.data;
  const contaExistente = convite?.contaExistente === true;
  const primeiroNome = convite?.nomeUsuario?.trim().split(/\s+/)[0];
  const conviteValido = !!token && !conviteRejeitado && (salvando || convite?.valido === true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || salvando) return;
    setErroGeral(null);

    // Conta existente: só confere se a senha foi digitada (quem decide se está certa é o servidor)
    const novos = contaExistente
      ? { senha: senha ? undefined : 'Informe a senha da sua conta.', confirmacao: undefined }
      : {
          senha:
            senha.length < SENHA_MIN_CARACTERES
              ? `Use pelo menos ${SENHA_MIN_CARACTERES} caracteres.`
              : senha.length > SENHA_MAX_CARACTERES
                ? `Use no máximo ${SENHA_MAX_CARACTERES} caracteres.`
                : undefined,
          confirmacao: confirmacao !== senha ? 'As senhas não coincidem.' : undefined,
        };
    setErros(novos);
    if (novos.senha || novos.confirmacao) return;

    setSalvando(true);
    try {
      await ativarConta(contaExistente ? { token, senha } : { token, novaSenha: senha });
      // Trocou de conta sem passar pelo login: recarrega para não sobrar em memória nada da pessoa anterior.
      if (isAuthenticated) window.location.replace('/');
      else navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        const porCampo = err.fieldErrors();
        const erroSenha = porCampo.novaSenha ?? porCampo.senha;
        if (erroSenha) {
          setErros({ senha: erroSenha });
        } else {
          // 400 também é "convite já usado/vencido": confere o convite antes de culpar a senha.
          const novamente = await conviteQ.refetch();
          const convitePerdido = novamente.isError
            ? !falhaDeServidor(novamente.error)
            : novamente.data?.valido !== true;
          if (convitePerdido) setConviteRejeitado(true);
          else setErroGeral(err.friendlyMessage());
        }
      } else {
        setErroGeral(err instanceof ApiError ? err.friendlyMessage() : MSG_FALHA);
      }
      setSalvando(false);
    }
  };

  if (token && conviteQ.isLoading && !salvando) {
    return (
      <AuthShell title="Ativar conta" focusKey="formulario">
        <div className="space-y-4" aria-busy="true" role="status">
          <span className="sr-only">Verificando o convite...</span>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </AuthShell>
    );
  }

  // Falha de conexão na primeira checagem: o convite pode estar bom, então oferece tentar de novo.
  if (token && !conviteRejeitado && !conviteValido && conviteQ.isError && falhaDeServidor(conviteQ.error)) {
    return (
      <AuthShell title="Não foi possível abrir o convite" focusKey="falha">
        <PainelEstado
          tom="aviso"
          icone={WifiOff}
          acoes={
            <Button
              type="button"
              fullWidth
              size="lg"
              loading={conviteQ.isFetching}
              onClick={() => void conviteQ.refetch()}
            >
              Tentar novamente
            </Button>
          }
        >
          Não foi possível verificar o convite agora. Confira sua conexão e tente novamente em instantes.
        </PainelEstado>
        <VoltarLogin />
      </AuthShell>
    );
  }

  if (!conviteValido) {
    return (
      <AuthShell title="Convite inválido ou expirado" focusKey="invalido">
        <PainelEstado
          tom="aviso"
          icone={AlertTriangle}
          acoes={
            <Button
              type="button"
              fullWidth
              size="lg"
              onClick={() => navigate('/login')}
            >
              Ir para o login
            </Button>
          }
        >
          Este convite é válido por 72 horas e tem uso único. Se você já definiu sua senha, acesse pela tela de login.
          Caso contrário, solicite um novo convite ao administrador da clínica.
        </PainelEstado>
      </AuthShell>
    );
  }

  const equipe = convite?.clinicaNome ? `a equipe de ${convite.clinicaNome}` : 'a equipe da clínica';
  return (
    <AuthShell
      title={primeiroNome ? `Boas-vindas, ${primeiroNome}!` : 'Boas-vindas ao Bokka!'}
      subtitle={
        convite?.nomeConvidante
          ? `${convite.nomeConvidante} convidou você para ${equipe} no Bokka.`
          : `Você recebeu um convite para ${equipe} no Bokka.`
      }
      focusKey="formulario"
    >
      {convite?.clinicaNome && (
        <div className="flex justify-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-bokka-surface-3 px-3 py-1 text-xs font-medium text-bokka-ink-2 max-w-full">
            <Building2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate font-semibold text-bokka-ink" title={convite.clinicaNome}>
              {convite.clinicaNome}
            </span>
          </span>
        </div>
      )}

      {contaExistente && (
        <p className="rounded-md bg-bokka-primary-soft px-3 py-2 text-sm text-bokka-ink-2">
          Este e-mail já tem uma conta no Bokka. Informe a senha que você já usa para incluir esta clínica na sua conta.
          A senha não será alterada.
        </p>
      )}

      {isAuthenticated && !salvando && (
        <p className="text-sm text-bokka-ink-2 bg-bokka-warning-soft rounded-md px-3 py-2">
          Este navegador está com a conta de {user?.name ?? user?.email ?? 'outra pessoa'} aberta. Ao ativar
          a sua, ela será desconectada.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {erroGeral && (
          <div
            role="alert"
            className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2"
          >
            {erroGeral}
          </div>
        )}

        {contaExistente ? (
          <div>
            <Input
              label="Senha da sua conta Bokka"
              type={verSenha ? 'text' : 'password'}
              required
              autoFocus
              autoComplete="current-password"
              value={senha}
              onChange={(e) => {
                setSenha(e.target.value);
                setErros({});
              }}
              error={erros.senha}
              aria-invalid={!!erros.senha}
              leadingIcon={<Lock className="w-4 h-4" strokeWidth={1.75} />}
              trailingIcon={<MostrarSenha visivel={verSenha} onToggle={() => setVerSenha((v) => !v)} />}
            />
            <div className="mt-2 flex justify-end">
              <Link
                to="/recuperar-senha"
                className="text-sm font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover"
              >
                Esqueci minha senha
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div>
              <Input
                label="Crie sua senha"
                type={verSenha ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                error={erros.senha}
                aria-invalid={!!erros.senha}
                aria-describedby={idMedidor}
                leadingIcon={<Lock className="w-4 h-4" strokeWidth={1.75} />}
                trailingIcon={<MostrarSenha visivel={verSenha} onToggle={() => setVerSenha((v) => !v)} />}
              />
              <MedidorForcaSenha senha={senha} id={idMedidor} />
            </div>

            <Input
              label="Confirme sua senha"
              type={verConfirmacao ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              onBlur={() =>
                setErros((a) => ({
                  ...a,
                  confirmacao: confirmacao && confirmacao !== senha ? 'As senhas não coincidem.' : undefined,
                }))
              }
              error={erros.confirmacao}
              aria-invalid={!!erros.confirmacao}
              leadingIcon={<Lock className="w-4 h-4" strokeWidth={1.75} />}
              trailingIcon={
                <MostrarSenha visivel={verConfirmacao} onToggle={() => setVerConfirmacao((v) => !v)} />
              }
            />
          </>
        )}

        <Button type="submit" loading={salvando} fullWidth size="lg">
          {contaExistente ? 'Confirmar e entrar' : 'Ativar conta e entrar'}
        </Button>
      </form>

      <VoltarLogin />
    </AuthShell>
  );
};

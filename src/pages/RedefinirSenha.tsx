import { useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Lock, Mail } from 'lucide-react';
import { AuthShell, PainelEstado } from '../components/AuthShell';
import { CodigoRecuperacao } from '../components/CodigoRecuperacao';
import { MedidorForcaSenha } from '../components/MedidorForcaSenha';
import { MostrarSenha } from '../components/MostrarSenha';
import { VoltarLogin } from '../components/VoltarLogin';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { Skeleton } from '../components/ui/Skeleton';
import { ApiError } from '../lib/api';
import {
  guardarTicketRecuperacao,
  lerTicketRecuperacao,
  limparTicketRecuperacao,
} from '../lib/ticketRecuperacao';
import type { SessaoRecuperacao } from '../lib/ticketRecuperacao';
import { SENHA_MIN_CARACTERES } from '../lib/utils';
import { useRedefinirSenha, useValidarTokenReset } from '../services/authService';
import type { ValidarCodigoRecuperacaoResponseDTO } from '../types';

const MSG_FALHA = 'Não foi possível salvar a nova senha. Tente novamente.';

/** Conta única: a nova senha vale para todas as clínicas da conta. Links antigos com ?c= abrem normalmente (código ignorado). */
export const RedefinirSenha = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token')?.trim() || null;

  // Sem token na URL a pessoa usa o código de 6 dígitos: o ticket que ele devolve (5 min, uso único) faz o
  // papel do token e vive só em memória. Pode ter vindo da tela "Confira seu e-mail" ou ser digitado aqui.
  const [sessao, setSessao] = useState<SessaoRecuperacao | null>(() => (token ? null : lerTicketRecuperacao()));
  const [emailCodigo, setEmailCodigo] = useState('');
  const [ticketRejeitado, setTicketRejeitado] = useState(false);
  const credencial = token ?? sessao?.ticket ?? null;

  const validarQ = useValidarTokenReset(token);
  const redefinirM = useRedefinirSenha();
  const idMedidor = useId();

  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [verConfirmacao, setVerConfirmacao] = useState(false);
  const [erros, setErros] = useState<{ senha?: string; confirmacao?: string }>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [tokenRejeitado, setTokenRejeitado] = useState(false);
  const [concluido, setConcluido] = useState(false);

  const validando = !!token && validarQ.isLoading;
  const linkValido = !!token && !tokenRejeitado && validarQ.data?.valido === true;

  const erroConfirmacao = (valor: string, base: string) =>
    valor && valor !== base ? 'As senhas não coincidem.' : undefined;

  const codigoAceito = (r: ValidarCodigoRecuperacaoResponseDTO) => {
    guardarTicketRecuperacao({ ticket: r.ticket, nomeUsuario: r.nomeUsuario });
    setTicketRejeitado(false);
    setSessao(lerTicketRecuperacao());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!credencial) return;
    setErroGeral(null);

    // O ticket vale 5 minutos: se já passou, nem tenta (o servidor recusaria de qualquer jeito).
    if (!token && !lerTicketRecuperacao()) {
      setTicketRejeitado(true);
      return;
    }

    const novos = {
      senha: senha.length < SENHA_MIN_CARACTERES
        ? `Use pelo menos ${SENHA_MIN_CARACTERES} caracteres.`
        : undefined,
      confirmacao: confirmacao !== senha ? 'As senhas não coincidem.' : undefined,
    };
    setErros(novos);
    if (novos.senha || novos.confirmacao) return;

    try {
      await redefinirM.mutateAsync({ token: credencial, novaSenha: senha });
      limparTicketRecuperacao();
      setConcluido(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        const porCampo = err.fieldErrors();
        if (porCampo.novaSenha) {
          setErros({ senha: porCampo.novaSenha });
          return;
        }
        // Ticket do código: 400 sem erro de campo = venceu ou já foi usado.
        if (!token) {
          limparTicketRecuperacao();
          setTicketRejeitado(true);
          return;
        }
        // 400 também é "link já usado/expirado": confere o link de novo antes de culpar a senha.
        const novamente = await validarQ.refetch();
        if (novamente.isError || novamente.data?.valido !== true) {
          setTokenRejeitado(true);
          return;
        }
        setErroGeral(err.friendlyMessage() || MSG_FALHA);
        return;
      }
      setErroGeral(MSG_FALHA);
    }
  };

  if (concluido) {
    return (
      <AuthShell title="Senha alterada" focusKey="concluido">
        <PainelEstado
          tom="sucesso"
          icone={CheckCircle2}
          acoes={
            <Button type="button" fullWidth size="lg" onClick={() => navigate('/login')}>
              Ir para o login
            </Button>
          }
        >
          Senha redefinida. Ela vale para todas as suas clínicas, e as sessões abertas foram encerradas. Um aviso de
          segurança foi enviado ao e-mail cadastrado.
        </PainelEstado>
      </AuthShell>
    );
  }

  if (validando) {
    return (
      <AuthShell title="Criar nova senha">
        <div className="space-y-4" aria-busy="true" role="status">
          <span className="sr-only">Verificando o link...</span>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </AuthShell>
    );
  }

  if (!token && (!sessao || ticketRejeitado)) {
    const pedirNovo = () => navigate('/recuperar-senha');

    if (ticketRejeitado) {
      return (
        <AuthShell title="Código vencido ou já usado" focusKey="ticket-vencido">
          <PainelEstado
            tom="aviso"
            icone={AlertTriangle}
            acoes={
              <div className="space-y-3">
                <Button type="button" fullWidth size="lg" onClick={pedirNovo}>
                  Pedir novo código
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  onClick={() => {
                    setTicketRejeitado(false);
                    setSessao(null);
                  }}
                >
                  Digitar outro código
                </Button>
              </div>
            }
          >
            Por segurança, depois de aceito o código vale por 5 minutos e só pode ser usado uma vez. Peça
            um novo para continuar.
          </PainelEstado>
          <VoltarLogin />
        </AuthShell>
      );
    }

    return (
      <AuthShell
        title="Digite o código"
        subtitle="Use o código de 6 dígitos do e-mail de recuperação."
        focusKey="codigo"
      >
        <CodigoRecuperacao
          email={emailCodigo}
          onValidado={codigoAceito}
          campos={
            <>
              <Input
                label="E-mail"
                type="email"
                required
                autoComplete="email"
                value={emailCodigo}
                onChange={(e) => setEmailCodigo(e.target.value)}
                placeholder="voce@email.com"
                leadingIcon={<Mail className="w-4 h-4" strokeWidth={1.75} />}
              />
            </>
          }
          ajudaVencido={<>Se o código venceu ou já foi usado, peça um novo.</>}
        />
        <div className="flex justify-center">
          <Link
            to="/recuperar-senha"
            className="text-sm font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover"
          >
            Não recebeu o código? Pedir novo
          </Link>
        </div>
        <VoltarLogin />
      </AuthShell>
    );
  }

  if (token && !linkValido) {
    return (
      <AuthShell title="Link inválido ou expirado" focusKey="invalido">
        <PainelEstado
          tom="aviso"
          icone={AlertTriangle}
          acoes={
            <Button
              type="button"
              fullWidth
              size="lg"
              onClick={() => navigate('/recuperar-senha')}
            >
              Pedir novo link
            </Button>
          }
        >
          Por segurança, o link de recuperação vale por 30 minutos e só pode ser usado uma vez. Peça um
          novo para continuar.
        </PainelEstado>
        <VoltarLogin />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Criar nova senha"
      subtitle="Defina uma senha exclusiva para o Bokka. Ela valerá para todas as suas clínicas."
      focusKey="formulario"
    >
      {(sessao?.nomeUsuario ?? validarQ.data?.nomeUsuario) && (
        <p className="text-center text-sm font-semibold text-bokka-ink">{sessao?.nomeUsuario ?? validarQ.data?.nomeUsuario}</p>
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

        <div>
          <Input
            label="Nova senha"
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
          label="Confirmar nova senha"
          type={verConfirmacao ? 'text' : 'password'}
          required
          autoComplete="new-password"
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          onBlur={() => setErros((a) => ({ ...a, confirmacao: erroConfirmacao(confirmacao, senha) }))}
          error={erros.confirmacao}
          aria-invalid={!!erros.confirmacao}
          leadingIcon={<Lock className="w-4 h-4" strokeWidth={1.75} />}
          trailingIcon={
            <MostrarSenha visivel={verConfirmacao} onToggle={() => setVerConfirmacao((v) => !v)} />
          }
        />

        <Button type="submit" loading={redefinirM.isPending} fullWidth size="lg">
          Salvar nova senha
        </Button>
      </form>

      <VoltarLogin />
    </AuthShell>
  );
};

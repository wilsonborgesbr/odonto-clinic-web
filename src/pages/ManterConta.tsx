import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Check, Loader2, WifiOff } from 'lucide-react';
import { AuthShell, PainelEstado } from '../components/AuthShell';
import { Button } from '../components/ui/Button';
import { ApiError } from '../lib/api';
import { useManterConta } from '../services/authService';

const MSG_MANTIDA = 'Sua conta foi mantida. Ela continua disponível para acessar uma clínica ou cadastrar a sua.';

/** Sem resposta ou erro do servidor: o link pode estar bom, então não é "inválido". */
const falhaDeServidor = (err: unknown) =>
  !(err instanceof ApiError) || err.status === 0 || err.status === 429 || err.status >= 500;

/**
 * Tela pública do botão "Manter minha conta" do aviso de exclusão por inatividade (docs/contrato-conta-unica.md,
 * seção 4). Consome o link ao abrir; o prazo de 12 meses sem vínculo ativo recomeça.
 */
export const ManterConta = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token')?.trim() || null;
  const manterQ = useManterConta(token);

  const acoesConta = (
    <div className="space-y-3">
      <Button type="button" fullWidth size="lg" onClick={() => navigate('/login', { replace: true })}>
        Entrar no Bokka
      </Button>
      <Button type="button" variant="ghost" fullWidth onClick={() => navigate('/registro')}>
        Cadastrar minha clínica
      </Button>
    </div>
  );

  if (token && manterQ.isLoading) {
    return (
      <AuthShell title="Mantendo sua conta">
        <PainelEstado tom="info" icone={Loader2} chipClassName="[&>svg]:animate-spin motion-reduce:[&>svg]:animate-none">
          <span role="status">Confirmando a manutenção da sua conta...</span>
        </PainelEstado>
      </AuthShell>
    );
  }

  if (token && manterQ.isSuccess) {
    return (
      <AuthShell title="Conta mantida" focusKey="mantida">
        <PainelEstado
          tom="sucesso"
          icone={Check}
          grande
          chipClassName="motion-safe:animate-[bokka-eye-pop_300ms_ease-out]"
          acoes={acoesConta}
        >
          <p>{manterQ.data?.mensagem || MSG_MANTIDA}</p>
          <p className="mt-2">
            A exclusão foi cancelada. Se a conta continuar sem acesso a nenhuma clínica, um novo aviso será enviado por
            e-mail daqui a 12 meses.
          </p>
        </PainelEstado>
      </AuthShell>
    );
  }

  // Sem conexão ou servidor fora do ar: o link pode estar bom, então oferece tentar de novo
  if (token && manterQ.isError && falhaDeServidor(manterQ.error)) {
    return (
      <AuthShell title="Não foi possível concluir" focusKey="falha">
        <PainelEstado
          tom="aviso"
          icone={WifiOff}
          acoes={
            <Button
              type="button"
              fullWidth
              size="lg"
              loading={manterQ.isFetching}
              onClick={() => void manterQ.refetch()}
            >
              Tentar novamente
            </Button>
          }
        >
          Não foi possível confirmar a manutenção da sua conta agora. Confira sua conexão e tente novamente em instantes.
        </PainelEstado>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Link inválido ou expirado" focusKey="invalido">
      <PainelEstado
        tom="aviso"
        icone={AlertTriangle}
        acoes={
          <Button type="button" variant="secondary" fullWidth size="lg" onClick={() => navigate('/login')}>
            Ir para o login
          </Button>
        }
      >
        <p>
          Este link vale por 30 dias e só pode ser usado uma vez. Se você já confirmou a manutenção da conta por ele, não
          é necessário fazer mais nada.
        </p>
        <p className="mt-2">
          Caso contrário, escreva para{' '}
          <a
            href="mailto:suporte@bokka.com.br?subject=Manter%20minha%20conta"
            className="font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover"
          >
            suporte@bokka.com.br
          </a>{' '}
          informando o e-mail da sua conta.
        </p>
      </PainelEstado>
    </AuthShell>
  );
};

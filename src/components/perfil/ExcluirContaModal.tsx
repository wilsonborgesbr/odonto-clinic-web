import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Lock } from 'lucide-react';
import { MostrarSenha } from '../MostrarSenha';
import { Button } from '../ui/Button';
import { Input } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { bokkaToast } from '../ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { useExcluirMinhaConta } from '../../services/authService';

const MSG_FALHA = 'Não foi possível excluir a conta. Tente novamente.';
const MSG_SEM_CONEXAO = 'Sem conexão com a internet. Tente novamente quando a conexão voltar.';
// Falha do servidor ou resposta perdida: o pedido pode ter sido registrado, e a rotina diária conclui a exclusão.
const MSG_INCERTA =
  'Não foi possível confirmar a exclusão. Tente novamente: se o pedido já tiver sido registrado, a conta será excluída automaticamente no dia seguinte.';

/**
 * Exclusão da conta a pedido (docs/contrato-conta-unica.md, seção 4). Confirmação forte: explica o efeito, exige marcar
 * a ciência e digitar a senha. O proprietário de clínica ativa recebe 409 com a orientação do suporte.
 */
export const ExcluirContaModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const excluirM = useExcluirMinhaConta();
  const [senha, setSenha] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [ciente, setCiente] = useState(false);
  const [erroSenha, setErroSenha] = useState<string | undefined>();
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [bloqueio, setBloqueio] = useState<string | null>(null);

  const limpar = () => {
    setSenha('');
    setVerSenha(false);
    setCiente(false);
    setErroSenha(undefined);
    setErroGeral(null);
    setBloqueio(null);
    excluirM.reset();
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (excluirM.isPending || !ciente) return;
    setErroGeral(null);
    setErroSenha(undefined);
    if (!senha) {
      setErroSenha('Informe a sua senha atual.');
      return;
    }
    // Sem rede nada é enviado. Sem este corte, o React Query pausaria o envio e o faria sozinho quando a rede voltasse.
    if (!navigator.onLine) {
      setErroGeral(MSG_SEM_CONEXAO);
      return;
    }
    try {
      const r = await excluirM.mutateAsync(senha);
      bokkaToast.success(r?.mensagem || 'Sua conta foi excluída.');
      logout();
      navigate('/login', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setBloqueio(err.friendlyMessage());
        setSenha('');
        return;
      }
      if (err instanceof ApiError && err.fieldErrors().senhaAtual) {
        setErroSenha(err.fieldErrors().senhaAtual);
        return;
      }
      if (!(err instanceof ApiError)) {
        setErroGeral(MSG_FALHA);
        return;
      }
      // Status 0 é resposta perdida ou tempo esgotado; 5xx traz só a mensagem genérica do servidor.
      const incerto = err.status === 0 || err.status >= 500;
      setErroGeral(incerto ? MSG_INCERTA : err.friendlyMessage() || MSG_FALHA);
    }
  };

  if (bloqueio) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        afterLeave={limpar}
        title="Não é possível excluir a conta agora"
        size="sm"
        footer={
          <Button type="button" onClick={onClose}>
            Entendi
          </Button>
        }
      >
        <p role="alert" className="text-sm text-bokka-ink-2">
          {bloqueio}
        </p>
      </Modal>
    );
  }

  const pendente = excluirM.isPending;
  return (
    <Modal
      open={open}
      onClose={pendente ? () => undefined : onClose}
      afterLeave={limpar}
      title="Excluir minha conta"
      size="sm"
      footer={
        <>
          <Button type="button" variant="ghost" onClick={onClose} disabled={pendente}>
            Cancelar
          </Button>
          <Button type="submit" form="form-excluir-conta" variant="danger" loading={pendente} disabled={!ciente}>
            Excluir definitivamente
          </Button>
        </>
      }
    >
      <form id="form-excluir-conta" onSubmit={(e) => void enviar(e)} className="space-y-4" noValidate>
        <div className="flex items-start gap-2.5 rounded-lg border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2.5 text-sm text-bokka-danger-ink">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Esta ação não pode ser desfeita.</span>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-bokka-ink-2">
          <li>O seu e-mail, a sua senha e a sua foto de perfil serão apagados do sistema.</li>
          <li>O seu acesso a todas as clínicas será encerrado.</li>
          <li>Os registros que você criou continuam com cada clínica.</li>
        </ul>
        {erroGeral && (
          <div
            role="alert"
            className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink"
          >
            {erroGeral}
          </div>
        )}
        <Input
          label="Senha atual"
          type={verSenha ? 'text' : 'password'}
          required
          autoComplete="current-password"
          value={senha}
          onChange={(e) => {
            setSenha(e.target.value);
            setErroSenha(undefined);
          }}
          error={erroSenha}
          aria-invalid={!!erroSenha}
          leadingIcon={<Lock className="h-4 w-4" strokeWidth={1.75} />}
          trailingIcon={<MostrarSenha visivel={verSenha} onToggle={() => setVerSenha((v) => !v)} />}
        />
        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-bokka-ink">
          <input
            type="checkbox"
            checked={ciente}
            onChange={(e) => setCiente(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-bokka-danger"
          />
          <span>Entendo que a exclusão é definitiva e que perderei o acesso a todas as clínicas.</span>
        </label>
      </form>
    </Modal>
  );
};

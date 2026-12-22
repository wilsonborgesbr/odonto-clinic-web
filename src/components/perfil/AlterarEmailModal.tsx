import { useState } from 'react';
import type { FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Lock, Mail, MailCheck } from 'lucide-react';
import { MostrarSenha } from '../MostrarSenha';
import { Button } from '../ui/Button';
import { Input } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { normalizeEmail, validateEmail } from '../../lib/utils';
import { usuarioKeys } from '../../services/usuarioService';

const MSG_FALHA = 'Não foi possível alterar o e-mail. Tente novamente.';

/**
 * Troca do e-mail da conta (docs/contrato-conta-unica.md, seção 7): pede a senha atual, vale para todas as clínicas,
 * exige confirmar o novo endereço, avisa o anterior e encerra as outras sessões. A sessão atual segue com o token novo.
 */
export const AlterarEmailModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { user, updateEmail } = useAuth();
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [erros, setErros] = useState<{ email?: string; senha?: string }>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [alterado, setAlterado] = useState<string | null>(null);

  const limpar = () => {
    setEmail('');
    setSenha('');
    setVerSenha(false);
    setErros({});
    setErroGeral(null);
    setAlterado(null);
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (salvando) return;
    setErroGeral(null);
    const novo = normalizeEmail(email);
    const novos = {
      email:
        validateEmail(email, { required: true }) ??
        (novo === user?.email?.toLowerCase() ? 'Informe um e-mail diferente do atual.' : undefined),
      senha: senha ? undefined : 'Informe a sua senha atual.',
    };
    setErros(novos);
    if (novos.email || novos.senha) return;

    setSalvando(true);
    try {
      await updateEmail(novo, senha);
      void qc.invalidateQueries({ queryKey: usuarioKeys.me() });
      setSenha('');
      setAlterado(novo);
    } catch (err) {
      if (err instanceof ApiError) {
        const porCampo = err.fieldErrors();
        if (porCampo.senhaAtual || porCampo.email) {
          setErros({ senha: porCampo.senhaAtual, email: porCampo.email });
        } else {
          setErroGeral(err.friendlyMessage() || MSG_FALHA);
        }
      } else {
        setErroGeral(MSG_FALHA);
      }
    } finally {
      setSalvando(false);
    }
  };

  if (alterado) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        afterLeave={limpar}
        title="E-mail alterado"
        size="sm"
        footer={
          <Button type="button" onClick={onClose}>
            Entendi
          </Button>
        }
      >
        <div className="space-y-3 text-sm text-bokka-ink-2">
          <p className="flex items-start gap-2.5 rounded-lg bg-bokka-primary-soft px-3 py-2.5 text-bokka-ink">
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-bokka-primary-text" strokeWidth={1.75} aria-hidden="true" />
            <span>
              Confirme o novo e-mail: enviamos um link para <b className="[overflow-wrap:anywhere]">{alterado}</b>. Até a
              confirmação, a recuperação de senha não chega a esse endereço.
            </span>
          </p>
          <p>O novo e-mail já vale para entrar em todas as suas clínicas.</p>
          <p>
            Por segurança, as sessões abertas em outros dispositivos e clínicas foram encerradas, e um aviso foi enviado ao
            e-mail anterior.
          </p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={salvando ? () => undefined : onClose}
      afterLeave={limpar}
      title="Alterar e-mail"
      subtitle="O novo e-mail vale para todas as suas clínicas."
      size="sm"
      footer={
        <>
          <Button type="button" variant="ghost" onClick={onClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button type="submit" form="form-alterar-email" loading={salvando}>
            Alterar e-mail
          </Button>
        </>
      }
    >
      <form id="form-alterar-email" onSubmit={(e) => void enviar(e)} className="space-y-4" noValidate>
        {erroGeral && (
          <div
            role="alert"
            className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink"
          >
            {erroGeral}
          </div>
        )}
        <p className="text-sm text-bokka-ink-2">
          E-mail atual: <b className="text-bokka-ink [overflow-wrap:anywhere]">{user?.email}</b>
        </p>
        <Input
          label="Novo e-mail"
          type="email"
          required
          autoFocus
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErros((a) => ({ ...a, email: undefined }));
          }}
          error={erros.email}
          aria-invalid={!!erros.email}
          leadingIcon={<Mail className="h-4 w-4" strokeWidth={1.75} />}
        />
        <Input
          label="Senha atual"
          type={verSenha ? 'text' : 'password'}
          required
          autoComplete="current-password"
          value={senha}
          onChange={(e) => {
            setSenha(e.target.value);
            setErros((a) => ({ ...a, senha: undefined }));
          }}
          error={erros.senha}
          aria-invalid={!!erros.senha}
          hint="Pedimos a senha para confirmar que é você."
          leadingIcon={<Lock className="h-4 w-4" strokeWidth={1.75} />}
          trailingIcon={<MostrarSenha visivel={verSenha} onToggle={() => setVerSenha((v) => !v)} />}
        />
        <p className="text-xs text-bokka-ink-3">
          Depois da troca, será preciso confirmar o novo e-mail pelo link que enviaremos a ele. As sessões em outros
          dispositivos e clínicas serão encerradas, e o e-mail anterior receberá um aviso.
        </p>
      </form>
    </Modal>
  );
};

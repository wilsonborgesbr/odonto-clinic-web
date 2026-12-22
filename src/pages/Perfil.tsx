import { useRef, useState } from 'react';
import { Trash2, Mail, User as UserIcon, Shield, Building2, Lock, LogOut, Pencil, Check, X } from 'lucide-react';
import { AlterarEmailModal } from '../components/perfil/AlterarEmailModal';
import { AlterarSenhaCard } from '../components/perfil/AlterarSenhaCard';
import { ExcluirContaModal } from '../components/perfil/ExcluirContaModal';
import { useTrocaDeClinica } from '../hooks/useTrocaDeClinica';
import { Abas } from '../components/ui/Abas';
import { useTermoClinica } from '../hooks/useTermoClinica';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { ConfirmModal } from '../components/ui/Modal';
import { bokkaToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';
import { NAO_INFORMADO } from '../lib/utils';
import { ACCEPT_FOTO, prepararFoto } from '../lib/fotoPerfil';
import { useEnviarMinhaFoto, useMinhaFoto, useRemoverMinhaFoto } from '../services/fotoPerfilService';
import { useUsuarioMe } from '../services/usuarioService';
import type { RoleEnum } from '../types';

const roleLabel: Record<RoleEnum, string> = {
  PROPRIETARIO: 'Proprietário(a)',
  SOCIO: 'Sócio(a)',
  ADMINISTRADOR: 'Administrador(a)',
  DENTISTA: 'Dentista',
  RECEPCIONISTA: 'Recepcionista',
  FINANCEIRO: 'Financeiro',
  ESTOQUISTA: 'Responsável pelo estoque',
  AUXILIAR_CLINICO: 'Auxiliar clínico (ASB/TSB)',
};

export const Perfil = () => {
  const { user, logout, updateName } = useAuth();
  const { Termo } = useTermoClinica();
  const troca = useTrocaDeClinica();
  const [aba, setAba] = useState<'dados' | 'seguranca'>('dados');
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState('');
  const [savingName, setSavingName] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [alterandoEmail, setAlterandoEmail] = useState(false);
  const [excluindoConta, setExcluindoConta] = useState(false);
  // false = e-mail novo (ou do cadastro) ainda sem confirmação
  const meQ = useUsuarioMe({ auxiliar: true });
  const emailPendente = meQ.data?.emailConfirmado === false;

  const fotoQ = useMinhaFoto();
  const enviarFotoM = useEnviarMinhaFoto();
  const removerFotoM = useRemoverMinhaFoto();
  const [preparando, setPreparando] = useState(false);
  const enviandoFoto = preparando || enviarFotoM.isPending;

  // Confere tipo e tamanho, reduz a imagem e envia ao servidor
  const handleFoto = async (arquivo: File) => {
    setPreparando(true);
    let foto: Blob;
    try {
      foto = await prepararFoto(arquivo);
    } catch (err) {
      bokkaToast.error(err instanceof Error ? err.message : 'Não foi possível ler a imagem. Envie outro arquivo.');
      setPreparando(false);
      return;
    }
    setPreparando(false);
    try {
      await enviarFotoM.mutateAsync(foto);
      bokkaToast.success('Foto atualizada.');
    } catch (err) {
      const msg = err instanceof ApiError ? (err.fieldErrors().arquivo ?? err.friendlyMessage()) : null;
      bokkaToast.error(msg ?? 'Não foi possível enviar a foto. Tente novamente.');
    }
  };

  const handleRemovePhoto = async () => {
    try {
      await removerFotoM.mutateAsync();
      setConfirmRemove(false);
      bokkaToast.success('Foto removida.');
    } catch (err) {
      bokkaToast.error(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível remover a foto. Tente novamente.');
    }
  };

  const startEditingName = () => {
    setNameValue(user?.name || '');
    setEditingName(true);
    setTimeout(() => nameInputRef.current?.focus(), 50);
  };

  const cancelEditingName = () => {
    setEditingName(false);
    setNameValue('');
  };

  const saveName = async () => {
    const trimmed = nameValue.trim();
    if (!trimmed) {
      bokkaToast.error('O nome não pode ficar vazio.');
      return;
    }
    if (trimmed === user?.name) {
      setEditingName(false);
      return;
    }
    setSavingName(true);
    try {
      await updateName(trimmed);
      bokkaToast.success('Nome atualizado.');
      setEditingName(false);
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível atualizar o nome. Tente novamente.',
      );
    } finally {
      setSavingName(false);
    }
  };

  const handleNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') saveName();
    if (e.key === 'Escape') cancelEditingName();
  };

  const papel = roleLabel[user?.role ?? 'DENTISTA'];
  const estabelecimento = user?.clinicaNome || user?.clinicaCodigo;

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-bokka-ink tracking-tight">Meu perfil</h1>
        <p className="text-sm text-bokka-ink-3 mt-1">
          Atualize sua foto, seus dados de acesso e sua senha.
        </p>
      </div>

      {/* Faixa de identificação: foto (clique para trocar), nome, cargo e onde trabalha */}
      <Card>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="shrink-0 self-start sm:self-auto">
            <Avatar
              remoteSrc={fotoQ.data}
              carregando={fotoQ.carregando}
              name={user?.name || user?.email}
              size="2xl"
              editable
              ring
              accept={ACCEPT_FOTO}
              rotuloArquivo={fotoQ.data ? 'Trocar foto de perfil' : 'Enviar foto de perfil'}
              enviando={enviandoFoto}
              onFileSelect={(f) => void handleFoto(f)}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold text-bokka-ink break-words">{user?.name || 'Usuário'}</p>
            <p className="text-sm text-bokka-ink-2 mt-0.5 break-words">
              {papel}
              {/* "Clínica Odonto Sul" já diz o termo: não repete "Clínica Clínica" */}
              {estabelecimento &&
                ` · ${estabelecimento.toLowerCase().startsWith(Termo.toLowerCase()) ? '' : `${Termo} `}${estabelecimento}`}
            </p>
            <p className="text-xs text-bokka-ink-3 mt-2">
              {fotoQ.isError
                ? 'Não foi possível carregar a foto. As iniciais são exibidas até a próxima tentativa.'
                : 'Clique na foto para alterar. PNG, JPEG ou WebP; a imagem é reduzida automaticamente antes do envio.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" icon={<Trash2 />} onClick={() => setConfirmRemove(true)} disabled={!fotoQ.temFoto || enviandoFoto}>
              Remover foto
            </Button>
            <Button variant="secondary" size="sm" icon={<LogOut />} onClick={() => setConfirmLogout(true)}>
              Sair da conta
            </Button>
          </div>
        </div>
      </Card>

      <Abas
        itens={[
          { id: 'dados', rotulo: 'Dados pessoais', icone: <UserIcon className="h-4 w-4" strokeWidth={1.75} /> },
          { id: 'seguranca', rotulo: 'Segurança', icone: <Lock className="h-4 w-4" strokeWidth={1.75} /> },
        ]}
        valor={aba}
        onValor={setAba}
        rotulo="Seções do perfil"
        prefixo="perfil"
      />

      <div id={`perfil-painel-${aba}`} role="tabpanel" aria-labelledby={`perfil-aba-${aba}`}>
      {aba === 'seguranca' && (
        <>
          <AlterarSenhaCard />
          <div className="flex flex-col gap-1 border-t border-bokka-border pt-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-bokka-ink-3">Não pretende mais usar o Bokka? A exclusão apaga a sua conta em todas as clínicas.</p>
            <button
              type="button"
              onClick={() => setExcluindoConta(true)}
              className="self-start rounded-md px-1 font-semibold text-bokka-danger-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-bokka-danger sm:self-auto"
            >
              <span className="text-sm">Excluir minha conta</span>
            </button>
          </div>
        </>
      )}
      {aba === 'dados' && (
      <Card>
        <CardHeader
          title="Dados pessoais"
          subtitle="Nome e e-mail da sua conta no Bokka. O e-mail e a senha valem para todas as suas clínicas."
        />
        <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          <li className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-lg bg-bokka-primary-soft text-bokka-primary-text flex items-center justify-center shrink-0">
              <UserIcon className="w-4 h-4" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase font-semibold text-bokka-ink-3 tracking-wider">
                Nome
              </p>
              {editingName ? (
                <div className="flex items-center gap-2 mt-1">
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={nameValue}
                    onChange={(e) => setNameValue(e.target.value)}
                    onKeyDown={handleNameKeyDown}
                    disabled={savingName}
                    className="text-sm font-semibold text-bokka-ink bg-bokka-surface border border-bokka-field-edge rounded-md px-3 h-9 flex-1 min-w-0 outline-none focus:border-bokka-primary-ring"
                    placeholder="Seu nome completo"
                  />
                  <button
                    type="button"
                    onClick={saveName}
                    disabled={savingName}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-success-ink hover:bg-bokka-success-soft transition-colors"
                    title="Salvar"
                  >
                    <Check className="w-4 h-4" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={cancelEditingName}
                    disabled={savingName}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-surface-3 transition-colors"
                    title="Cancelar"
                  >
                    <X className="w-4 h-4" strokeWidth={2} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-sm font-semibold text-bokka-ink break-words">
                    {user?.name || NAO_INFORMADO}
                  </p>
                  <button
                    type="button"
                    onClick={startEditingName}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-primary-soft hover:text-bokka-primary-text transition-colors"
                    title="Editar nome"
                  >
                    <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              )}
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-lg bg-bokka-primary-soft text-bokka-primary-text flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase font-semibold text-bokka-ink-3 tracking-wider">
                E-mail
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="text-sm font-semibold text-bokka-ink break-words">{user?.email || NAO_INFORMADO}</p>
                <button
                  type="button"
                  onClick={() => setAlterandoEmail(true)}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-bokka-ink-3 hover:bg-bokka-primary-soft hover:text-bokka-primary-text transition-colors"
                  title="Alterar e-mail"
                  aria-label="Alterar e-mail"
                >
                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
              {emailPendente && (
                <p className="text-[11px] text-bokka-warning-ink mt-1.5">
                  Aguardando confirmação. Abra o link que enviamos para este e-mail.
                </p>
              )}
            </div>
          </li>
          <InfoRow
            icon={<Shield className="w-4 h-4" strokeWidth={1.75} />}
            label="Cargo"
            value={roleLabel[user?.role ?? 'DENTISTA']}
          />
          {(user?.clinicaNome || user?.clinicaCodigo) && (
            <InfoRow
              icon={<Building2 className="w-4 h-4" strokeWidth={1.75} />}
              label={troca.disponivel ? `${Termo} atual` : Termo}
              value={user.clinicaNome || user.clinicaCodigo || ''}
              acao={
                troca.disponivel ? (
                  <Button type="button" size="sm" variant="secondary" className="mt-2" onClick={troca.abrir}>
                    Trocar clínica ({troca.total} na sua conta)
                  </Button>
                ) : undefined
              }
            />
          )}
        </ul>
      </Card>
      )}
      </div>

      {troca.tela}
      <AlterarEmailModal open={alterandoEmail} onClose={() => setAlterandoEmail(false)} />
      <ExcluirContaModal open={excluindoConta} onClose={() => setExcluindoConta(false)} />

      <ConfirmModal
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        onConfirm={() => void handleRemovePhoto()}
        loading={removerFotoM.isPending}
        title="Remover foto"
        message="Sua foto voltará a exibir as iniciais do seu nome."
        confirmLabel="Remover"
        danger
      />

      <ConfirmModal
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={logout}
        title="Encerrar sessão"
        message="Será necessário autenticar novamente para acessar o sistema."
        confirmLabel="Sair"
        danger
      />
    </div>
  );
};

const InfoRow = ({
  icon,
  label,
  value,
  acao,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  acao?: React.ReactNode;
}) => (
  <li className="flex items-start gap-3">
    <span className="w-9 h-9 rounded-lg bg-bokka-primary-soft text-bokka-primary-text flex items-center justify-center shrink-0">
      {icon}
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-[11px] uppercase font-semibold text-bokka-ink-3 tracking-wider">
        {label}
      </p>
      <p className="text-sm font-semibold text-bokka-ink mt-0.5 break-words">{value}</p>
      {acao}
    </div>
  </li>
);

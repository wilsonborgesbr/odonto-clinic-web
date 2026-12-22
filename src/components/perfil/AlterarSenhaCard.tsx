import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { MedidorForcaSenha } from '../MedidorForcaSenha';
import { MostrarSenha } from '../MostrarSenha';
import { Button } from '../ui/Button';
import { Card, CardHeader } from '../ui/Card';
import { Input } from '../ui/Field';
import { bokkaToast } from '../ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { SENHA_MIN_CARACTERES } from '../../lib/utils';
import { useAlterarMinhaSenha } from '../../services/authService';

type Campo = 'senhaAtual' | 'novaSenha' | 'confirmacao';

const PROTECOES: [string, string][] = [
  ['Senha atual obrigatória', 'impede que outra pessoa troque a senha em um computador compartilhado.'],
  ['Limite de tentativas', 'após 5 tentativas incorretas em 15 minutos, a alteração fica bloqueada por alguns minutos.'],
  ['Vale para todas as suas clínicas', 'a conta é uma só: as sessões abertas em outros dispositivos e nas outras clínicas são encerradas. Esta sessão continua ativa.'],
  ['Aviso por e-mail', 'enviado assim que a senha muda. Links de redefinição pendentes deixam de valer.'],
  ['Esqueceu a senha atual?', 'saia da conta e use "Esqueci minha senha" na tela de entrada.'],
];

/** Alterar senha com a sessão ativa: senha atual, nova senha (mesmas regras da redefinição) e confirmação. */
export const AlterarSenhaCard = () => {
  const { trocarToken } = useAuth();
  const alterarM = useAlterarMinhaSenha();
  const idMedidor = useId();
  const [valores, setValores] = useState<Record<Campo, string>>({ senhaAtual: '', novaSenha: '', confirmacao: '' });
  const [ver, setVer] = useState<Record<Campo, boolean>>({ senhaAtual: false, novaSenha: false, confirmacao: false });
  const [erros, setErros] = useState<Partial<Record<Campo, string>>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  // Editar um campo tira o erro dele até o próximo envio
  const mudar = (c: Campo, v: string) => {
    setValores((a) => ({ ...a, [c]: v }));
    setErros((a) => (a[c] ? { ...a, [c]: undefined } : a));
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErroGeral(null);
    const novos: Partial<Record<Campo, string>> = {
      senhaAtual: valores.senhaAtual ? undefined : 'Informe a senha atual.',
      novaSenha:
        valores.novaSenha.length < SENHA_MIN_CARACTERES
          ? `Use pelo menos ${SENHA_MIN_CARACTERES} caracteres.`
          : valores.novaSenha === valores.senhaAtual
            ? 'A nova senha deve ser diferente da atual.'
            : undefined,
      confirmacao: valores.confirmacao !== valores.novaSenha ? 'A confirmação não confere com a nova senha.' : undefined,
    };
    setErros(novos);
    if (Object.values(novos).some(Boolean)) return;
    try {
      const { token } = await alterarM.mutateAsync(valores);
      if (token) trocarToken(token);
      setValores({ senhaAtual: '', novaSenha: '', confirmacao: '' });
      bokkaToast.success('Senha alterada. As outras sessões foram encerradas e um aviso foi enviado ao seu e-mail.');
    } catch (err) {
      const fe = err instanceof ApiError ? err.fieldErrors() : {};
      if (Object.keys(fe).length) setErros(fe);
      else setErroGeral(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível alterar a senha. Tente novamente.');
    }
  };

  const campo = (c: Campo, rotulo: string, autoComplete: string, extra?: { descricao?: string }) => (
    <Input
      label={rotulo}
      type={ver[c] ? 'text' : 'password'}
      required
      autoComplete={autoComplete}
      value={valores[c]}
      onChange={(e) => mudar(c, e.target.value)}
      error={erros[c]}
      aria-invalid={!!erros[c]}
      aria-describedby={extra?.descricao}
      leadingIcon={<Lock className="h-4 w-4" strokeWidth={1.75} />}
      trailingIcon={<MostrarSenha visivel={ver[c]} onToggle={() => setVer((a) => ({ ...a, [c]: !a[c] }))} />}
    />
  );

  return (
    <Card>
      <CardHeader title="Alterar senha" subtitle="Informe a senha atual e escolha uma nova senha. Ela vale para todas as suas clínicas." />
      <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={(e) => void enviar(e)} className="space-y-4" noValidate>
        {erroGeral && (
          <div role="alert" className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink">
            {erroGeral}
          </div>
        )}
        {campo('senhaAtual', 'Senha atual', 'current-password')}
        <div>
          {campo('novaSenha', 'Nova senha', 'new-password', { descricao: idMedidor })}
          <MedidorForcaSenha senha={valores.novaSenha} id={idMedidor} />
        </div>
        {campo('confirmacao', 'Confirmar nova senha', 'new-password')}
        <div className="flex justify-end">
          <Button type="submit" loading={alterarM.isPending}>
            Alterar senha
          </Button>
        </div>
      </form>
      <aside aria-labelledby="titulo-protecao-senha" className="rounded-lg border border-bokka-border bg-bokka-surface-2 p-4">
        <h3 id="titulo-protecao-senha" className="flex items-center gap-2 text-sm font-semibold text-bokka-ink">
          <ShieldCheck className="h-4 w-4 text-bokka-primary-text" strokeWidth={1.75} aria-hidden="true" />
          Como o Bokka protege esta alteração
        </h3>
        <ul className="mt-3 space-y-3 text-sm text-bokka-ink-2">
          {PROTECOES.map(([titulo, texto]) => (
            <li key={titulo}>
              <span className="font-semibold text-bokka-ink">{titulo.endsWith('?') ? titulo : `${titulo}:`}</span> {texto}
            </li>
          ))}
        </ul>
      </aside>
      </div>
    </Card>
  );
};

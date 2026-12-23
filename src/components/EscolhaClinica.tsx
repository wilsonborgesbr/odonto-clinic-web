import { Fragment, useMemo, type KeyboardEvent } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { ArrowLeft, UserRound } from 'lucide-react';
import { BokkaMark } from './BokkaMark';
import { SeletorTema } from './SeletorTema';
import { OpcaoLocal, type OpcaoClinica } from './escolha/OpcaoLocal';
import { OpcaoNova } from './escolha/OpcaoNova';
import { cn, compararNomes } from '../lib/utils';

interface EscolhaClinicaProps {
  open: boolean;
  /** Padrão "Escolha onde deseja entrar"; com 1 local só (aberta pelo topo), "Clínicas e consultórios da conta". */
  titulo?: string;
  clinicas: OpcaoClinica[];
  /** Id do último local acessado neste navegador: vem primeiro, com selo. */
  ultimaId?: string | null;
  /** No login, o ticket da seleção autoriza o logotipo; com a sessão, vale o token. */
  ticket?: string;
  /** Local cuja entrada está em andamento (trava os demais). */
  escolhendoId: string | null;
  erro: string | null;
  onEscolher: (clinicaId: string) => void;
  onSair: () => void;
  /** "Entrar com outra conta" no login; "Voltar" na troca pelo topo. */
  rotuloSair: string;
  /** E-mail da conta, discreto no rodapé. */
  email?: string;
  /** Cartão "Cadastrar outra clínica ou consultório" no fim da lista: só pelo topo e só para o proprietário ou sócio. */
  onCadastrar?: () => void;
}

/*
 * Grade (tablet e PC, a partir de sm): quadro com largura mínima e máxima (--tile) e colunas fixas por faixa (--cols):
 * 3 por linha até lg e 5 a partir de lg, então 5 locais quebram em 3+2 ou 5, nunca 4+1. A medida vem do @container
 * interno (sem a barra de rolagem), por isso nunca há rolagem horizontal. No celular (abaixo de sm), lista de linhas.
 */
const GRADE = cn(
  'escolha-vitrine mx-auto flex w-full max-w-[480px] flex-col gap-3',
  '[--cols:3] [--gx:20px] md:[--gx:24px] lg:[--cols:5]',
  '[--tile:min(168px,calc((100cqi_-_64px_-_2_*_var(--gx))_/_3))] lg:[--tile:clamp(160px,12.5cqi,184px)]',
  'sm:max-w-[calc(var(--cols)_*_var(--tile)_+_(var(--cols)_-_1)_*_var(--gx))] sm:flex-row sm:flex-wrap sm:justify-center',
  'sm:gap-x-(--gx) sm:gap-y-6 md:gap-y-8',
);

/** Setas percorrem os locais (além do Tab); Home e End vão ao primeiro e ao último. Enter entra (botão nativo). */
const navegarComSetas = (e: KeyboardEvent<HTMLUListElement>) => {
  const passos: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  const botoes = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
  const i = botoes.findIndex((b) => b === document.activeElement);
  if (i < 0) return;
  let j: number | null = null;
  if (e.key in passos) j = (i + passos[e.key] + botoes.length) % botoes.length;
  if (e.key === 'Home') j = 0;
  if (e.key === 'End') j = botoes.length - 1;
  if (j === null) return;
  e.preventDefault();
  botoes[j].focus();
};

/**
 * Tela cheia "Escolha onde deseja entrar": no login (2 ou mais locais, depois da senha conferida) e pelo topo (troca, ou
 * com 1 local só a vitrine dos locais da conta).
 * Nunca lista locais antes de o servidor validar a senha ou a sessão.
 */
export const EscolhaClinica = ({
  open,
  titulo = 'Escolha onde deseja entrar',
  clinicas,
  ultimaId,
  ticket,
  escolhendoId,
  erro,
  onEscolher,
  onSair,
  rotuloSair,
  email,
  onCadastrar,
}: EscolhaClinicaProps) => {
  const ordenadas = useMemo(() => {
    const porNome = [...clinicas].sort((a, b) => compararNomes(a.nome, b.nome));
    if (!ultimaId) return porNome;
    return [...porNome.filter((c) => c.id === ultimaId), ...porNome.filter((c) => c.id !== ultimaId)];
  }, [clinicas, ultimaId]);
  const ocupado = escolhendoId !== null;
  const nomeEntrando = ordenadas.find((c) => c.id === escolhendoId)?.nome;

  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={ocupado ? () => undefined : onSair} className="relative z-[60]">
        <Transition.Child
          as={Fragment}
          enter="transition-opacity ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="transition-opacity ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <Dialog.Panel className="fixed inset-0 bg-bokka-page">
            <div className="h-full overflow-x-hidden overflow-y-auto bg-[radial-gradient(900px_360px_at_50%_-6%,var(--color-bokka-primary-soft),transparent_72%)]">
              <div className="@container flex min-h-full flex-col">
                <header className="flex items-center justify-between px-4 py-4 sm:px-8 sm:py-6">
                  <BokkaMark size={36} withWordmark />
                  <SeletorTema className="alvo-toque" />
                </header>

                <main className="flex flex-1 flex-col items-center px-4 pb-10 pt-4 sm:justify-center sm:px-8 sm:pb-16 sm:pt-2">
                  <Dialog.Title className="text-center text-2xl font-bold tracking-tight text-bokka-ink md:text-3xl">
                    {titulo}
                  </Dialog.Title>

                  {erro && (
                    <div
                      role="alert"
                      className="mx-auto mt-5 max-w-md rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-center text-sm text-bokka-danger-ink"
                    >
                      {erro}
                    </div>
                  )}

                  <ul
                    aria-label="Locais disponíveis"
                    aria-busy={ocupado}
                    onKeyDown={navegarComSetas}
                    className={cn(GRADE, 'mt-6 sm:mt-8 md:mt-10')}
                  >
                    {ordenadas.map((c) => (
                      <OpcaoLocal
                        key={c.id}
                        clinica={c}
                        ticket={ticket}
                        entrando={escolhendoId === c.id}
                        ocupado={ocupado}
                        ultima={!c.atual && c.id === ultimaId}
                        onEscolher={onEscolher}
                      />
                    ))}
                    {onCadastrar && <OpcaoNova ocupado={ocupado} onCadastrar={onCadastrar} />}
                  </ul>
                  <p className="sr-only" aria-live="polite">
                    {nomeEntrando ? `Entrando em ${nomeEntrando}.` : ''}
                  </p>

                  <div className="mt-8 flex max-w-full flex-col items-center gap-2 md:mt-10">
                    {email && (
                      <p className="inline-flex max-w-full items-center gap-1.5 text-xs text-bokka-ink-3">
                        <UserRound className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span className="truncate">{email}</span>
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={onSair}
                      disabled={ocupado}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-bokka-border px-4 transition-colors hover:border-bokka-border-strong hover:bg-bokka-surface-3 disabled:opacity-50"
                    >
                      <ArrowLeft className="size-4 text-bokka-primary-text" strokeWidth={1.75} aria-hidden="true" />
                      <span className="text-sm font-semibold text-bokka-primary-text">{rotuloSair}</span>
                    </button>
                  </div>
                </main>
              </div>
            </div>
          </Dialog.Panel>
        </Transition.Child>
      </Dialog>
    </Transition>
  );
};

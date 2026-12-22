import { Fragment, useMemo } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { ArrowLeft, Check, Loader2 } from 'lucide-react';
import { BokkaMark } from './BokkaMark';
import { SeletorTema } from './SeletorTema';
import { cn, compararNomes } from '../lib/utils';
import { useLogotipoClinica } from '../services/contaClinicaService';
import type { ClinicaOpcaoDTO } from '../types';

export interface OpcaoClinica extends ClinicaOpcaoDTO {
  /** Clínica da sessão atual (troca pelo topo): aparece marcada e não é clicável. */
  atual?: boolean;
}

interface EscolhaClinicaProps {
  open: boolean;
  clinicas: OpcaoClinica[];
  /** Id da última clínica acessada neste navegador: vem primeiro, com selo. */
  ultimaId?: string | null;
  /** No login, o ticket da seleção autoriza o logotipo; com a sessão, vale o token. */
  ticket?: string;
  /** Clínica cuja entrada está em andamento (trava as demais). */
  escolhendoId: string | null;
  erro: string | null;
  onEscolher: (clinicaId: string) => void;
  onSair: () => void;
  /** "Entrar com outra conta" no login; "Voltar" na troca pelo topo. */
  rotuloSair: string;
}

const TONS = [
  'bg-bokka-tone-1 text-bokka-tone-1-ink',
  'bg-bokka-tone-2 text-bokka-tone-2-ink',
  'bg-bokka-tone-3 text-bokka-tone-3-ink',
  'bg-bokka-tone-4 text-bokka-tone-4-ink',
  'bg-bokka-tone-5 text-bokka-tone-5-ink',
  'bg-bokka-tone-6 text-bokka-tone-6-ink',
];
// Palavras que não distinguem uma clínica da outra (e conectivos): ficam fora das iniciais do cartão
const GENERICAS = new Set([
  'clinica', 'clinicas', 'consultorio', 'consultorios', 'odontologia', 'odontologica', 'odontologico', 'odonto',
  'centro', 'dr', 'dra', 'de', 'da', 'do', 'das', 'dos', 'e',
]);
const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Até duas iniciais das palavras que identificam a clínica, sem o que está entre parênteses. */
const iniciaisDaClinica = (nome: string) => {
  const palavras = nome
    .replace(/\([^)]*\)/g, ' ')
    .split(/[\s.\-·]+/)
    .filter((p) => /\p{L}/u.test(p));
  const significativas = palavras.filter((p) => !GENERICAS.has(semAcento(p)));
  const base = significativas.length ? significativas : palavras;
  return base
    .slice(0, 2)
    .map((p) => p.match(/\p{L}/u)?.[0] ?? '')
    .join('')
    .toLocaleUpperCase('pt-BR');
};

const tom = (id: string) => TONS[([...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0) >>> 0) % TONS.length];

/** Quadro do cartão: logotipo sobre branco (como no PDF), ou as iniciais em cor fixa por clínica. */
const ImagemClinica = ({ clinica, ticket }: { clinica: OpcaoClinica; ticket?: string }) => {
  const logoQ = useLogotipoClinica(clinica.id, clinica.logotipoAtualizadoEm, ticket);
  if (logoQ.data) {
    return (
      <span className="flex h-full w-full items-center justify-center bg-white p-4">
        <img src={logoQ.data} alt="" className="max-h-full max-w-full object-contain" />
      </span>
    );
  }
  if (clinica.logotipoAtualizadoEm && logoQ.isPending) {
    return <span className="block h-full w-full bg-bokka-surface-3 motion-safe:animate-pulse" aria-hidden="true" />;
  }
  return (
    <span className={cn('flex h-full w-full items-center justify-center text-3xl font-bold tracking-tight sm:text-4xl', tom(clinica.id))}>
      {iniciaisDaClinica(clinica.nome)}
    </span>
  );
};

/**
 * Tela cheia "Escolha a clínica": no login (2 ou mais clínicas, depois da senha conferida) e na troca pelo topo.
 * Nunca lista clínicas antes de o servidor validar a senha ou a sessão.
 */
export const EscolhaClinica = ({
  open,
  clinicas,
  ultimaId,
  ticket,
  escolhendoId,
  erro,
  onEscolher,
  onSair,
  rotuloSair,
}: EscolhaClinicaProps) => {
  const ordenadas = useMemo(() => {
    const porNome = [...clinicas].sort((a, b) => compararNomes(a.nome, b.nome));
    if (!ultimaId) return porNome;
    return [...porNome.filter((c) => c.id === ultimaId), ...porNome.filter((c) => c.id !== ultimaId)];
  }, [clinicas, ultimaId]);
  const ocupado = escolhendoId !== null;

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
          <Dialog.Panel className="fixed inset-0 overflow-y-auto bg-bokka-page">
            <div className="flex min-h-full flex-col">
              <header className="flex items-center justify-between px-4 py-4 sm:px-8 sm:py-6">
                <BokkaMark size={36} withWordmark />
                <SeletorTema />
              </header>

              <main className="flex flex-1 flex-col items-center px-4 pb-10 pt-4 sm:justify-center sm:px-8 sm:pb-16">
                <div className="w-full max-w-4xl">
                  <div className="text-center">
                    <Dialog.Title className="text-2xl font-bold tracking-tight text-bokka-ink sm:text-3xl">
                      Escolha a clínica
                    </Dialog.Title>
                    <p className="mx-auto mt-2 max-w-md text-sm text-bokka-ink-3">
                      Sua conta tem acesso a {clinicas.length} clínicas. Selecione onde deseja trabalhar agora.
                    </p>
                  </div>

                  {erro && (
                    <div
                      role="alert"
                      className="mx-auto mt-6 max-w-md rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-center text-sm text-bokka-danger-ink"
                    >
                      {erro}
                    </div>
                  )}

                  <ul
                    className="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-3 sm:mt-10 sm:grid-cols-3 sm:gap-5"
                    aria-busy={ocupado}
                  >
                    {ordenadas.map((c) => {
                      const entrando = escolhendoId === c.id;
                      const ultima = !c.atual && c.id === ultimaId;
                      return (
                        <li key={c.id}>
                          <button
                            type="button"
                            disabled={ocupado || c.atual}
                            onClick={() => onEscolher(c.id)}
                            aria-current={c.atual ? 'true' : undefined}
                            className={cn(
                              'group flex w-full flex-col overflow-hidden rounded-2xl border bg-bokka-surface text-left shadow-sm transition',
                              'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bokka-primary-ring',
                              c.atual
                                ? 'border-bokka-primary cursor-default'
                                : 'border-bokka-border hover:-translate-y-0.5 hover:border-bokka-primary hover:shadow-md motion-reduce:hover:translate-y-0',
                              ocupado && !entrando && !c.atual && 'opacity-50',
                            )}
                          >
                            <span className="relative block aspect-[4/3] w-full overflow-hidden border-b border-bokka-border">
                              <ImagemClinica clinica={c} ticket={ticket} />
                              {entrando && (
                                <span className="absolute inset-0 flex items-center justify-center bg-bokka-surface/70">
                                  <Loader2 className="h-6 w-6 animate-spin text-bokka-primary-text" aria-hidden="true" />
                                </span>
                              )}
                            </span>
                            <span className="flex min-h-[4.25rem] flex-col justify-center gap-1 px-3 py-2.5 sm:px-4 sm:py-3">
                              <span className="line-clamp-2 text-sm font-semibold leading-snug text-bokka-ink">{c.nome}</span>
                              {c.atual ? (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-bokka-primary-text">
                                  <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                                  Clínica atual
                                </span>
                              ) : entrando ? (
                                <span className="text-xs font-semibold text-bokka-primary-text">Entrando…</span>
                              ) : ultima ? (
                                <span className="text-xs font-medium text-bokka-ink-3">Último acesso</span>
                              ) : null}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-10 flex justify-center">
                    <button
                      type="button"
                      onClick={onSair}
                      disabled={ocupado}
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-bokka-primary-text hover:text-bokka-primary-text-hover disabled:opacity-50"
                    >
                      <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span className="text-sm font-semibold">{rotuloSair}</span>
                    </button>
                  </div>
                </div>
              </main>
            </div>
          </Dialog.Panel>
        </Transition.Child>
      </Dialog>
    </Transition>
  );
};

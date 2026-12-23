import { Building2, ChevronsUpDown } from 'lucide-react';

interface LocalAtualProps {
  nome?: string;
  /** Abre a vitrine dos locais da conta (com 1 local ou mais). Sem ela (lista ainda não carregada), só o nome. */
  abrir?: () => void;
  /** Dica e rótulo acessível: "Trocar de clínica ou consultório" com 2 ou mais locais; com 1, os locais da conta. */
  rotulo: string;
}

/**
 * Topo: nome do local atual (clínica ou consultório), que é o botão da vitrine de locais. No celular (abaixo de sm) é
 * só o ícone, de 40px com toque de 44px, e não encolhe; o nome vai no rótulo acessível.
 */
export const LocalAtual = ({ nome, abrir, rotulo }: LocalAtualProps) => {
  if (!abrir) {
    if (!nome) return null;
    return (
      <span className="hidden min-w-0 items-center gap-2 px-1 sm:flex md:hidden xl:flex" title={nome}>
        <Building2 className="h-4 w-4 shrink-0 text-bokka-ink-3" strokeWidth={1.75} aria-hidden="true" />
        <span className="max-w-[240px] truncate text-xs font-semibold text-bokka-ink-2">{nome}</span>
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={abrir}
      title={rotulo}
      aria-label={nome ? `${rotulo}. Local atual: ${nome}` : rotulo}
      className="alvo-toque flex size-10 shrink-0 items-center justify-center gap-2 rounded-full border border-bokka-border bg-bokka-surface transition-colors hover:border-bokka-primary sm:w-auto sm:min-w-0 sm:shrink sm:justify-start sm:px-3"
    >
      <Building2 className="h-4 w-4 shrink-0 text-bokka-primary-text" strokeWidth={1.75} aria-hidden="true" />
      {/* O nome aparece onde cabe: de sm a md (a busca ainda não aparece) e a partir de xl. Entre md e xl a busca e o
          menu lateral deixam poucos pixels e o nome viraria reticências: fica só o ícone, com o nome no aria-label. */}
      {nome && (
        <span className="hidden max-w-[200px] truncate text-xs font-semibold text-bokka-ink sm:inline md:hidden xl:inline xl:max-w-[240px]">
          {nome}
        </span>
      )}
      <ChevronsUpDown className="hidden h-3.5 w-3.5 shrink-0 text-bokka-ink-3 sm:block" strokeWidth={2} aria-hidden="true" />
    </button>
  );
};

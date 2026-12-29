import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

type Size = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  size?: Size;
  children: ReactNode;
  footer?: ReactNode;
  /** Depois da animação de saída: para abrir outra janela sem que as duas fiquem juntas na tela. */
  afterLeave?: () => void;
  /** Cabeçalho próprio no lugar do título (o botão Fechar fica à direita dele). */
  header?: ReactNode;
  /** Abaixo de `sm`, gaveta presa ao rodapé da tela, com altura do conteúdo (cartões curtos). */
  sheet?: boolean;
  bodyClassName?: string;
  footerClassName?: string;
}

const sizeMap: Record<Size, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  '2xl': 'max-w-6xl',
};

/** Vive dentro do painel: desmonta quando a animação de saída termina. */
const AvisoDeSaida = ({ aberto, aoSair }: { aberto: RefObject<boolean>; aoSair: RefObject<(() => void) | undefined> }) => {
  useEffect(
    () => () => {
      // O StrictMode desmonta e remonta ao abrir: só conta a saída de um modal que fechou
      if (!aberto.current) aoSair.current?.();
    },
    [aberto, aoSair],
  );
  return null;
};

export const Modal = ({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  children,
  footer,
  afterLeave,
  header,
  sheet,
  bodyClassName,
  footerClassName,
}: ModalProps) => {
  // Modais grandes viram bottom sheet full-screen abaixo de `sm` — ganha área útil
  // em telas de 375px, onde o padding lateral do modal centralizado custa ~10% da largura.
  // Modais pequenos (sm) continuam centralizados: são curtos e não sofrem com isso.
  const isBottomSheet = size === 'lg' || size === 'xl' || size === '2xl';

  // O Headless UI só identifica a raiz da página, para deixá-la inerte, se o Dialog montar fechado. Quem monta o
  // modal já aberto ({x && <Modal open />}) passa por um ciclo fechado antes
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  const aberto = useRef(open);
  const aoSair = useRef(afterLeave);
  useLayoutEffect(() => {
    aberto.current = open;
    aoSair.current = afterLeave;
  });

  const closeButton = (
    <button
      type="button"
      onClick={onClose}
      className="text-bokka-ink-3 hover:text-bokka-ink hover:bg-bokka-surface-3 rounded-md p-1 transition-colors -mr-1 -mt-1"
      aria-label="Fechar"
    >
      <X className="w-5 h-5" />
    </button>
  );

  // `open` direto no Dialog (padrão v2): é o que deixa o resto da página inerte e fora do leitor de tela
  return (
    <Dialog open={open && montado} onClose={onClose} transition className="relative z-50">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-bokka-scrim backdrop-blur-sm transition-opacity duration-200 ease-out data-closed:opacity-0 data-leave:duration-150 data-leave:ease-in"
      />

      <div className="fixed inset-0 overflow-y-auto">
        <div
          className={cn(
            'flex min-h-full items-center justify-center p-4',
            isBottomSheet && 'max-sm:block max-sm:p-0',
            sheet && 'max-sm:items-end max-sm:p-0',
          )}
        >
            <DialogPanel
              transition
              className={cn(
                'w-full bg-bokka-surface rounded-2xl shadow-md border border-bokka-border',
                'transition duration-200 ease-out data-closed:scale-[0.98] data-closed:opacity-0 data-leave:duration-150 data-leave:ease-in',
                sizeMap[size],
                'flex flex-col max-h-[calc(100vh-2rem)]',
                isBottomSheet &&
                  'max-sm:fixed max-sm:inset-x-0 max-sm:top-0 max-sm:bottom-0 max-sm:max-w-none max-sm:max-h-none max-sm:rounded-none max-sm:rounded-t-2xl max-sm:border-0',
                sheet &&
                  'max-sm:max-w-none max-sm:max-h-[calc(100dvh-1rem)] max-sm:rounded-b-none max-sm:rounded-t-[18px] max-sm:border-b-0',
              )}
            >
              <AvisoDeSaida aberto={aberto} aoSair={aoSair} />
              {sheet && <div className="mx-auto mt-2.5 mb-0.5 h-1 w-9 shrink-0 rounded-full bg-bokka-border-strong sm:hidden" aria-hidden="true" />}
              {header ? (
                <div className="flex items-start justify-between gap-3 px-4 pt-3 pb-3.5 sm:px-[22px] sm:pt-5 sm:pb-4 border-b border-bokka-border">
                  <div className="min-w-0 flex-1">{header}</div>
                  {closeButton}
                </div>
              ) : title ? (
                <div className="flex items-start justify-between gap-4 p-6 pb-4 border-b border-bokka-border">
                  <div className="min-w-0">
                    <DialogTitle className="text-lg font-semibold text-bokka-ink">
                      {title}
                    </DialogTitle>
                    {subtitle && (
                      <p className="text-sm text-bokka-ink-3 mt-1">{subtitle}</p>
                    )}
                  </div>
                  {closeButton}
                </div>
              ) : (
                // Sem title: alguns modais (detalhe de paciente/dentista/funcionário) têm
                // cabeçalho próprio dentro do conteúdo, com um cluster de ícones de ação no
                // canto superior direito — um X flutuante colidiria. Faixa compacta em fluxo
                // normal, só com o fechar, sem competir com esse cluster.
                <div className="flex justify-end px-4 pt-3">{closeButton}</div>
              )}
              <div className={cn('p-6 overflow-y-auto flex-1', bodyClassName)}>{children}</div>
              {footer && (
                <div
                  className={cn(
                    'p-6 pt-4 border-t border-bokka-border flex items-center justify-end gap-3 bg-bokka-surface-2 rounded-b-2xl',
                    (isBottomSheet || sheet) && 'max-sm:rounded-b-none',
                    footerClassName,
                  )}
                >
                  {footer}
                </div>
              )}
            </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
};

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
}

export const ConfirmModal = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  danger,
  loading,
}: ConfirmModalProps) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    size="sm"
    footer={
      <>
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          onClick={onConfirm}
          loading={loading}
        >
          {confirmLabel}
        </Button>
      </>
    }
  >
    <p className="text-sm text-bokka-ink-2 leading-relaxed">{message}</p>
  </Modal>
);

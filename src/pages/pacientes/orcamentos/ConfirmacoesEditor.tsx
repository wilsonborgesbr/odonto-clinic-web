import { ConfirmModal } from '../../../components/ui/Modal';

export type Confirmacao = 'enviar' | 'excluir' | 'sobrepor' | 'recarregar';

const TEXTOS: Record<Confirmacao, { title: string; message: string; confirmLabel: string; danger?: boolean }> = {
  enviar: {
    title: 'Enviar orçamento',
    message: 'Confirma o envio? Depois de enviado, o orçamento não muda mais; uma alteração cria uma nova versão.',
    confirmLabel: 'Salvar e enviar',
  },
  excluir: {
    title: 'Excluir rascunho',
    message: 'Confirma a exclusão deste rascunho? Esta ação não pode ser desfeita.',
    confirmLabel: 'Excluir',
    danger: true,
  },
  sobrepor: {
    title: 'Salvar sobre a versão atual',
    message: 'Confirma a gravação do que está na tela? As alterações feitas pela outra pessoa serão substituídas.',
    confirmLabel: 'Salvar',
    danger: true,
  },
  recarregar: {
    title: 'Carregar a versão atual',
    message: 'Confirma a troca? O que foi digitado nesta tela e não foi gravado será descartado.',
    confirmLabel: 'Carregar',
    danger: true,
  },
};

interface Props {
  aberta: Confirmacao | null;
  onFechar: () => void;
  acoes: Record<Confirmacao, () => void>;
  saida: { perguntando: boolean; ficar: () => void; sair: () => void };
}

/** Confirmações do editor, incluindo a de sair com alteração não salva. */
export const ConfirmacoesEditor = ({ aberta, onFechar, acoes, saida }: Props) => (
  <>
    {(Object.keys(TEXTOS) as Confirmacao[]).map((c) => (
      <ConfirmModal
        key={c}
        open={aberta === c}
        onClose={onFechar}
        onConfirm={() => {
          onFechar();
          acoes[c]();
        }}
        {...TEXTOS[c]}
      />
    ))}
    <ConfirmModal
      open={saida.perguntando}
      onClose={saida.ficar}
      onConfirm={saida.sair}
      title="Sair sem salvar"
      message="Confirma a saída? As alterações não salvas serão descartadas."
      confirmLabel="Sair"
      danger
    />
  </>
);

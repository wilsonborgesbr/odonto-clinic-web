import { ACCEPT_FOTO } from '../../lib/fotoPerfil';
import type { EstadoFotoPendente } from '../../hooks/useFotoPendente';
import { Avatar } from '../ui/Avatar';

/** Bloco "Foto" do formulário: clicar troca; a alteração é gravada ao salvar o cadastro. */
export const CampoFotoCadastro = ({ foto, nome }: { foto: EstadoFotoPendente; nome?: string | null }) => {
  const { atual, pendente, preparando, escolher, setPendente } = foto;
  const previa = pendente?.tipo === 'nova' ? pendente.previa : pendente?.tipo === 'remover' ? null : atual;
  const texto =
    pendente?.tipo === 'nova'
      ? 'Nova foto selecionada. Ela será salva junto com o cadastro.'
      : pendente?.tipo === 'remover'
        ? 'A foto será removida ao salvar o cadastro.'
        : 'Clique na foto para trocar. PNG, JPEG ou WebP; a imagem é reduzida automaticamente.';
  return (
    <section className="flex items-center gap-4">
      <Avatar
        name={nome}
        size="xl"
        editable
        ring
        previewSrc={previa}
        remoteSrc={null}
        accept={ACCEPT_FOTO}
        rotuloArquivo="Escolher foto"
        enviando={preparando}
        onFileSelect={(f) => void escolher(f)}
      />
      <div>
        <p className="text-sm font-semibold text-bokka-ink">Foto</p>
        <p className="mt-0.5 text-xs text-bokka-ink-3">{texto}</p>
        {pendente ? (
          // Tamanho e cor no span: o reset global de button (font e color: inherit) vence as classes no próprio botão
          <button type="button" onClick={() => setPendente(null)} className="mt-1 hover:underline">
            <span className="text-xs text-bokka-ink-2">{pendente.tipo === 'nova' ? 'Descartar nova foto' : 'Manter a foto atual'}</span>
          </button>
        ) : (
          atual && (
            <button
              type="button"
              onClick={() => setPendente({ tipo: 'remover' })}
              className="mt-1 hover:underline"
            >
              <span className="text-xs text-bokka-danger-ink">Remover foto</span>
            </button>
          )
        )}
      </div>
    </section>
  );
};

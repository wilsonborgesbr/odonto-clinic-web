import { useRef, useState } from 'react';
import { ImageUp, Trash2 } from 'lucide-react';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import { ApiError } from '../../lib/api';
import { cn } from '../../lib/utils';
import { useEnviarLogoClinica, useLogoClinica, useRemoverLogoClinica } from '../../services/logoClinicaService';
import { Button } from '../ui/Button';
import { ConfirmModal } from '../ui/Modal';
import { Skeleton } from '../ui/Skeleton';
import { bokkaToast } from '../ui/Toast';

const LADO_MAXIMO = 600;
const TAMANHO_MAXIMO = 500 * 1024;

/** Reduz a imagem (lado maior até 600 px), mantendo PNG (transparência) ou JPEG. */
const reduzir = (arquivo: File): Promise<Blob> =>
  new Promise((ok, falha) => {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const escala = Math.min(1, LADO_MAXIMO / Math.max(img.naturalWidth, img.naturalHeight));
      if (escala === 1) return ok(arquivo);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * escala);
      canvas.height = Math.round(img.naturalHeight * escala);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => (b ? ok(b) : falha(new Error('logotipo'))), arquivo.type, 0.9);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      falha(new Error('logotipo'));
    };
    img.src = url;
  });

/** Logotipo no cabeçalho dos PDFs de relatório, dentro dos dados da clínica. Só proprietário ou sócio. */
export const LogoClinicaPainel = () => {
  const { doTermo } = useTermoClinica();
  const logoQ = useLogoClinica();
  const enviarM = useEnviarLogoClinica();
  const removerM = useRemoverLogoClinica();
  const entrada = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmarRemocao, setConfirmarRemocao] = useState(false);

  const escolher = async (arquivo: File | undefined) => {
    if (entrada.current) entrada.current.value = '';
    if (!arquivo) return;
    setErro(null);
    if (arquivo.type !== 'image/png' && arquivo.type !== 'image/jpeg') {
      setErro('Formato não aceito. Envie uma imagem PNG ou JPEG.');
      return;
    }
    try {
      const imagem = await reduzir(arquivo);
      if (imagem.size > TAMANHO_MAXIMO) {
        setErro('O logotipo deve ter no máximo 500 KB.');
        return;
      }
      await enviarM.mutateAsync(imagem);
      bokkaToast.success(`Logotipo ${doTermo} salvo.`);
    } catch (err) {
      setErro(
        err instanceof ApiError
          ? (err.fieldErrors().arquivo ?? err.friendlyMessage())
          : 'Não foi possível ler a imagem. Envie outro arquivo PNG ou JPEG.',
      );
    }
  };

  const remover = async () => {
    try {
      await removerM.mutateAsync();
      setConfirmarRemocao(false);
      bokkaToast.success(`Logotipo ${doTermo} removido.`);
    } catch (err) {
      setConfirmarRemocao(false);
      setErro(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível remover o logotipo. Tente novamente.');
    }
  };

  const logo = logoQ.data;
  return (
    <section aria-labelledby="titulo-logotipo" className="rounded-lg border border-bokka-border bg-bokka-surface-2 p-4">
      <div className="flex flex-wrap items-center gap-4">
        {/* Com logotipo, fundo branco como a folha do PDF (também no tema escuro); sem ele, o fundo do tema */}
        <div
          className={cn(
            'flex h-24 w-48 items-center justify-center rounded-lg border border-bokka-border p-2',
            logoQ.data ? 'bg-white' : 'bg-bokka-surface',
          )}
        >
          {logoQ.isLoading ? (
            <Skeleton className="h-full w-full" />
          ) : logo ? (
            <img src={logo.dataUrl} alt={`Logotipo atual ${doTermo}`} className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="text-xs text-bokka-ink-3">Nenhum logotipo enviado</span>
          )}
        </div>
        <div className="min-w-[14rem] flex-1 space-y-2">
          <div>
            <h3 id="titulo-logotipo" className="text-sm font-semibold text-bokka-ink">
              Logotipo {doTermo}
            </h3>
            <p className="mt-0.5 text-xs text-bokka-ink-3">
              Exibido no cabeçalho dos relatórios em PDF. Sem logotipo, os relatórios usam a marca do Bokka.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={<ImageUp className="h-4 w-4" />}
              loading={enviarM.isPending}
              disabled={logoQ.isError || removerM.isPending}
              onClick={() => entrada.current?.click()}
            >
              {logo ? 'Trocar logotipo' : 'Enviar logotipo'}
            </Button>
            {logo && (
              <Button
                size="sm"
                variant="secondary"
                icon={<Trash2 className="h-4 w-4" />}
                disabled={enviarM.isPending}
                onClick={() => setConfirmarRemocao(true)}
              >
                Remover
              </Button>
            )}
          </div>
          <p className="text-xs text-bokka-ink-3">PNG ou JPEG, até 500 KB. Imagens grandes são reduzidas antes do envio.</p>
          {logoQ.isError && <p className="text-xs font-medium text-bokka-danger-ink">Não foi possível carregar o logotipo atual.</p>}
          {erro && <p className="text-xs font-medium text-bokka-danger-ink">{erro}</p>}
        </div>
        <input
          ref={entrada}
          type="file"
          accept="image/png,image/jpeg"
          className="hidden"
          aria-label="Arquivo do logotipo"
          onChange={(e) => void escolher(e.target.files?.[0])}
        />
      </div>
      <ConfirmModal
        open={confirmarRemocao}
        onClose={() => setConfirmarRemocao(false)}
        onConfirm={() => void remover()}
        title="Remover logotipo"
        message="Os próximos relatórios em PDF voltarão a exibir o logotipo do Bokka."
        confirmLabel="Remover"
        danger
        loading={removerM.isPending}
      />
    </section>
  );
};

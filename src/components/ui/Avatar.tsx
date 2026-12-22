import { useEffect, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { getPhoto, setPhoto, subscribeToPhotos, processImageFile } from '../../lib/profilePhotos';
import { cn, initials } from '../../lib/utils';
import { bokkaToast } from './Toast';

type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

const sizeClasses: Record<Size, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-16 h-16 text-lg',
  '2xl': 'w-24 h-24 text-2xl',
};

const cameraSize: Record<Size, string> = {
  xs: 'w-3 h-3',
  sm: 'w-3 h-3',
  md: 'w-3.5 h-3.5',
  lg: 'w-4 h-4',
  xl: 'w-4 h-4',
  '2xl': 'w-5 h-5',
};

const cameraBoxSize: Record<Size, string> = {
  xs: 'w-4 h-4 -right-0.5 -bottom-0.5',
  sm: 'w-5 h-5 -right-0.5 -bottom-0.5',
  md: 'w-6 h-6 -right-0.5 -bottom-0.5',
  lg: 'w-6 h-6 right-0 bottom-0',
  xl: 'w-7 h-7 right-0 bottom-0',
  '2xl': 'w-9 h-9 right-0 bottom-0',
};

// Anel de separação do avatar: borda sólida (não box-shadow, que serrilha em curva) compensada por margem negativa,
// então ocupa o mesmo espaço de antes e continua vazando 2 px para fora, por cima do vizinho da pilha.
const RING_CLASSES = 'box-content -m-0.5 border-2 border-bokka-surface';

const toneVariants = [
  'bg-bokka-tone-1 text-bokka-tone-1-ink',
  'bg-bokka-tone-2 text-bokka-tone-2-ink',
  'bg-bokka-tone-3 text-bokka-tone-3-ink',
  'bg-bokka-tone-4 text-bokka-tone-4-ink',
  'bg-bokka-tone-5 text-bokka-tone-5-ink',
  'bg-bokka-tone-6 text-bokka-tone-6-ink',
];

const hashTone = (seed: string): string => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return toneVariants[Math.abs(h) % toneVariants.length];
};

export const usePhoto = (key: string | null | undefined): string | null => {
  const [photo, setPhotoState] = useState<string | null>(() => getPhoto(key));

  useEffect(() => {
    setPhotoState(getPhoto(key));
    const unsub = subscribeToPhotos(() => {
      setPhotoState(getPhoto(key));
    });
    return unsub;
  }, [key]);

  return photo;
};

interface AvatarProps {
  photoKey?: string | null;
  name?: string | null;
  size?: Size;
  className?: string;
  editable?: boolean;
  ring?: boolean;
  previewSrc?: string | null;
  /** Foto vinda do backend (campo fotoUrl da entidade). Tem prioridade sobre o localStorage. */
  remoteSrc?: string | null;
  onFileSelect?: (file: File) => void;
  /** Envio em andamento feito por quem usa onFileSelect (mostra o indicador no botão da câmera). */
  enviando?: boolean;
  /** Tipos aceitos no seletor de arquivo. */
  accept?: string;
  /** Rótulo acessível do seletor de arquivo. */
  rotuloArquivo?: string;
  /** Há foto e ela ainda está chegando: círculo neutro no lugar das iniciais, sem a troca brusca iniciais → foto. */
  carregando?: boolean;
}

export const Avatar = ({
  photoKey,
  name,
  size = 'md',
  className,
  editable,
  ring,
  previewSrc,
  remoteSrc,
  onFileSelect,
  enviando = false,
  accept = 'image/*',
  rotuloArquivo,
  carregando = false,
}: AvatarProps) => {
  const podeEditar = !!editable && (!!photoKey || !!onFileSelect);
  const photo = usePhoto(photoKey);
  const [uploading, setUploading] = useState(false);

  const tone = hashTone(name || photoKey || 'x');

  const displaySrc = previewSrc ?? remoteSrc ?? photo;

  const handleUpload = async (file: File) => {
    if (onFileSelect) {
      onFileSelect(file);
      return;
    }
    if (!photoKey) return;
    setUploading(true);
    try {
      const uri = await processImageFile(file);
      setPhoto(photoKey, uri);
      bokkaToast.success('Foto atualizada.');
    } catch (err) {
      bokkaToast.error(err instanceof Error ? err.message : 'Não foi possível usar esta imagem. Tente outra.');
    } finally {
      setUploading(false);
    }
  };

  const inner = (
    <>
      {displaySrc ? (
        <img
          src={displaySrc}
          alt={name || 'Avatar'}
          className={cn(
            'rounded-full object-cover shrink-0',
            sizeClasses[size],
            ring && RING_CLASSES,
            className,
          )}
        />
      ) : carregando ? (
        <span
          role="img"
          aria-label={name || 'Avatar'}
          className={cn('block rounded-full shrink-0 bg-bokka-surface-3 motion-safe:animate-pulse', sizeClasses[size], ring && RING_CLASSES, className)}
        />
      ) : (
        <span
          className={cn(
            'rounded-full flex items-center justify-center font-bold shrink-0',
            sizeClasses[size],
            tone,
            ring && RING_CLASSES,
            className,
          )}
        >
          {initials(name)}
        </span>
      )}
      {podeEditar && (
        <span
          className={cn(
            'absolute rounded-full bg-bokka-primary text-white flex items-center justify-center border-2 border-bokka-surface',
            cameraBoxSize[size],
          )}
        >
          {uploading || enviando ? (
            <Loader2 className={cn(cameraSize[size], 'animate-spin')} />
          ) : (
            <Camera className={cameraSize[size]} strokeWidth={2} />
          )}
        </span>
      )}
    </>
  );

  if (podeEditar) {
    return (
      <label className={cn('relative inline-block cursor-pointer group')}>
        {inner}
        <input
          type="file"
          accept={accept}
          aria-label={rotuloArquivo}
          disabled={enviando}
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleUpload(f);
            e.target.value = '';
          }}
        />
      </label>
    );
  }

  return <span className="relative inline-block">{inner}</span>;
};

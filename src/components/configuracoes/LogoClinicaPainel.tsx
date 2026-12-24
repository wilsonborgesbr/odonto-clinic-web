import { useRef, useState, type DragEvent } from 'react';
import { Crop, ImageUp, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import { ApiError } from '../../lib/api';
import { carregarImagem, gerarArquivo, prepararImagem, TAMANHO_MAXIMO, type Recorte, type TipoLogotipo } from '../../lib/logotipoAjuste';
import { cn } from '../../lib/utils';
import { useEnviarLogoClinica, useLogoClinica, useRemoverLogoClinica } from '../../services/logoClinicaService';
import { Button } from '../ui/Button';
import { ConfirmModal } from '../ui/Modal';
import { Skeleton } from '../ui/Skeleton';
import { bokkaToast } from '../ui/Toast';
import { AjusteLogotipoModal, type ImagemParaAjuste } from './AjusteLogotipoModal';

// Limite do arquivo escolhido: a imagem é reduzida no navegador antes do envio (o servidor aceita até 500 KB)
const ARQUIVO_MAXIMO = 20 * 1024 * 1024;

/** Tipo pelo informado pelo navegador ou, se vier vazio, pela extensão. */
const tipoDoArquivo = (arquivo: File): TipoLogotipo | null => {
  const tipo = arquivo.type || (/\.png$/i.test(arquivo.name) ? 'image/png' : /\.jpe?g$/i.test(arquivo.name) ? 'image/jpeg' : '');
  return tipo === 'image/png' || tipo === 'image/jpeg' ? tipo : null;
};

const mensagemDoServidor = (err: ApiError): string =>
  err.status === 413
    ? 'O arquivo é grande demais para o envio. Envie uma imagem PNG ou JPEG menor.'
    : (err.fieldErrors().arquivo ?? err.friendlyMessage());

/** Abre a imagem (arquivo escolhido ou logotipo salvo) para o ajuste. */
const abrirParaAjuste = async (src: string, tipo: TipoLogotipo): Promise<ImagemParaAjuste> => {
  const img = await carregarImagem(src);
  return { ...prepararImagem(img), tipo };
};

/**
 * Logotipo do local, dentro dos dados. Só proprietário ou sócio. Ao escolher o arquivo, abre o ajuste (apara das
 * margens, recorte e prévias); "Ajustar" reabre com a imagem salva.
 */
export const LogoClinicaPainel = () => {
  const { doTermo } = useTermoClinica();
  const { user } = useAuth();
  const logoQ = useLogoClinica();
  const enviarM = useEnviarLogoClinica();
  const removerM = useRemoverLogoClinica();
  const entrada = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [erroAjuste, setErroAjuste] = useState<string | null>(null);
  const [confirmarRemocao, setConfirmarRemocao] = useState(false);
  const [ajuste, setAjuste] = useState<ImagemParaAjuste | null>(null);
  const [abrindo, setAbrindo] = useState(false);
  const [arrastando, setArrastando] = useState(false);

  const falhar = (mensagem: string) => {
    setErro(mensagem);
    bokkaToast.error(mensagem);
  };

  const abrir = async (src: string, tipo: TipoLogotipo) => {
    setAbrindo(true);
    try {
      setErroAjuste(null);
      setAjuste(await abrirParaAjuste(src, tipo));
    } finally {
      setAbrindo(false);
    }
  };

  const escolher = async (arquivo: File | undefined) => {
    // Limpa o campo para que escolher o mesmo arquivo de novo também abra o ajuste
    if (entrada.current) entrada.current.value = '';
    if (!arquivo) return;
    setErro(null);
    const tipo = tipoDoArquivo(arquivo);
    if (!tipo) return falhar('Formato não aceito. Envie uma imagem PNG ou JPEG.');
    if (arquivo.size > ARQUIVO_MAXIMO) return falhar('O arquivo deve ter no máximo 20 MB. Envie uma imagem menor.');
    const url = URL.createObjectURL(arquivo);
    try {
      await abrir(url, tipo);
    } catch {
      falhar('Não foi possível ler a imagem. Envie outro arquivo PNG ou JPEG.');
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const ajustarSalvo = async () => {
    const logo = logoQ.data;
    if (!logo) return;
    setErro(null);
    try {
      await abrir(logo.dataUrl, logo.formato === 'JPEG' ? 'image/jpeg' : 'image/png');
    } catch {
      falhar('Não foi possível abrir o logotipo atual. Envie o arquivo de novo.');
    }
  };

  const salvar = async (recorte: Recorte) => {
    if (!ajuste) return;
    setErroAjuste(null);
    let imagem: Blob;
    try {
      imagem = await gerarArquivo(ajuste, recorte, ajuste.tipo);
    } catch {
      return setErroAjuste('Não foi possível preparar a imagem. Envie outro arquivo PNG ou JPEG.');
    }
    if (imagem.size > TAMANHO_MAXIMO) return setErroAjuste('A imagem ficou acima de 500 KB. Envie um arquivo mais simples ou em JPEG.');
    try {
      await enviarM.mutateAsync(imagem);
      setAjuste(null);
      setErro(null);
      bokkaToast.success(`Logotipo ${doTermo} salvo.`);
    } catch (err) {
      const mensagem = err instanceof ApiError ? mensagemDoServidor(err) : 'Não foi possível enviar o logotipo. Tente novamente.';
      setErroAjuste(mensagem);
      bokkaToast.error(mensagem);
    }
  };

  const remover = async () => {
    try {
      await removerM.mutateAsync();
      setConfirmarRemocao(false);
      bokkaToast.success(`Logotipo ${doTermo} removido.`);
    } catch (err) {
      setConfirmarRemocao(false);
      falhar(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível remover o logotipo. Tente novamente.');
    }
  };

  // Arrastar o arquivo sobre o painel também envia (computador)
  const podeSoltar = !logoQ.isError && !enviarM.isPending && !removerM.isPending;
  const arrastar = (e: DragEvent<HTMLElement>) => {
    if (!podeSoltar || !e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    setArrastando(true);
  };
  const soltar = (e: DragEvent<HTMLElement>) => {
    if (!podeSoltar) return;
    e.preventDefault();
    setArrastando(false);
    void escolher(e.dataTransfer.files?.[0]);
  };

  const logo = logoQ.data;
  const ocupado = enviarM.isPending || removerM.isPending || abrindo;
  return (
    <>
      <section
        aria-labelledby="titulo-logotipo"
        onDragOver={arrastar}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setArrastando(false)}
        onDrop={soltar}
        className={cn(
          'rounded-lg border bg-bokka-surface-2 p-4 transition-colors',
          arrastando ? 'border-bokka-primary bg-bokka-primary-soft' : 'border-bokka-border',
        )}
      >
        <div className="flex flex-wrap items-center gap-4">
          {/* Com logotipo, fundo branco como a folha do PDF (também no tema escuro); sem ele, o fundo do tema */}
          <div
            className={cn(
              'flex h-24 w-48 items-center justify-center rounded-lg border border-bokka-border p-2',
              logo ? 'bg-white' : 'bg-bokka-surface',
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
                Aparece no cabeçalho dos relatórios em PDF e na tela de escolha do local. Sem logotipo, os relatórios usam a
                marca do Bokka.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {/* type="button": o painel fica dentro do formulário dos dados e não pode enviá-lo */}
              <Button
                type="button"
                size="sm"
                icon={<ImageUp className="h-4 w-4" />}
                loading={abrindo && !ajuste}
                disabled={logoQ.isError || ocupado}
                onClick={() => entrada.current?.click()}
              >
                {logo ? 'Trocar logotipo' : 'Enviar logotipo'}
              </Button>
              {logo && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={<Crop className="h-4 w-4" />}
                    disabled={ocupado}
                    onClick={() => void ajustarSalvo()}
                  >
                    Ajustar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={<Trash2 className="h-4 w-4" />}
                    disabled={ocupado}
                    onClick={() => setConfirmarRemocao(true)}
                  >
                    Remover
                  </Button>
                </>
              )}
            </div>
            <p className="text-xs leading-relaxed text-bokka-ink-2">
              <b className="font-semibold text-bokka-ink">Recomendado:</b> PNG com fundo transparente, horizontal ou
              quadrado, com pelo menos 600 px de largura. Também aceita JPEG. Margens em branco são removidas e o tamanho é
              ajustado automaticamente.
            </p>
            {arrastando && <p className="text-xs font-medium text-bokka-primary-text">Solte a imagem para enviar.</p>}
            {logoQ.isError && <p className="text-xs font-medium text-bokka-danger-ink">Não foi possível carregar o logotipo atual.</p>}
            {erro && (
              <p role="alert" className="text-xs font-medium text-bokka-danger-ink">
                {erro}
              </p>
            )}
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
      </section>
      <AjusteLogotipoModal
        imagem={ajuste}
        onClose={() => setAjuste(null)}
        onSalvar={(r) => void salvar(r)}
        salvando={enviarM.isPending}
        erro={erroAjuste}
        doTermo={doTermo}
        nomeLocal={user?.clinicaNome || `Nome ${doTermo}`}
        idLocal={user?.clinicaId ?? ''}
      />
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
    </>
  );
};

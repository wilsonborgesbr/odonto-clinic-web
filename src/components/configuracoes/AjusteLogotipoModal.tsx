import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import { useMedidaElemento } from '../../hooks/useMedidaElemento';
import {
  aparar,
  desenharRecorte,
  imagemInteira,
  mesmoRecorte,
  moverCanto,
  moverRecorte,
  verificar,
  type ImagemAjuste,
  type Recorte,
  type TipoLogotipo,
} from '../../lib/logotipoAjuste';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { PreviasLogotipo } from './PreviasLogotipo';

export interface ImagemParaAjuste extends ImagemAjuste {
  tipo: TipoLogotipo;
}

interface Props {
  imagem: ImagemParaAjuste | null;
  onClose: () => void;
  onSalvar: (recorte: Recorte) => void;
  salvando: boolean;
  erro: string | null;
  doTermo: string;
  nomeLocal: string;
  idLocal: string;
}

const CANTOS = [
  { c: 'nw', rotulo: 'superior esquerdo', classe: '-left-2 -top-2 cursor-nwse-resize max-sm:-left-2.5 max-sm:-top-2.5' },
  { c: 'ne', rotulo: 'superior direito', classe: '-right-2 -top-2 cursor-nesw-resize max-sm:-right-2.5 max-sm:-top-2.5' },
  { c: 'sw', rotulo: 'inferior esquerdo', classe: '-bottom-2 -left-2 cursor-nesw-resize max-sm:-bottom-2.5 max-sm:-left-2.5' },
  { c: 'se', rotulo: 'inferior direito', classe: '-bottom-2 -right-2 cursor-nwse-resize max-sm:-bottom-2.5 max-sm:-right-2.5' },
] as const;

// Atalhos do recorte: links compactos na cor primária; o que já está aplicado fica apagado (aria-disabled, para o foco
// não se perder ao acioná-lo). Tamanho e cor no <span>: o reset global de <button> (font e color: inherit, fora de
// camada) vence as classes de texto no próprio botão.
const ATALHO =
  'group inline-flex h-8 items-center rounded-md px-2.5 transition-colors hover:bg-bokka-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bokka-focus aria-disabled:cursor-default aria-disabled:hover:bg-transparent';
const ATALHO_TEXTO = 'text-xs font-semibold text-bokka-primary-text group-aria-disabled:text-bokka-ink-3';

const SETAS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

// Xadrez atrás da imagem: mostra o que é transparente
const XADREZ = {
  backgroundColor: 'var(--color-bokka-surface)',
  backgroundImage:
    'linear-gradient(45deg, var(--color-bokka-surface-3) 25%, transparent 25%, transparent 75%, var(--color-bokka-surface-3) 75%), linear-gradient(45deg, var(--color-bokka-surface-3) 25%, transparent 25%, transparent 75%, var(--color-bokka-surface-3) 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 8px 8px',
};

/** Ajuste do logotipo antes do envio: recorte com apara automática, prévias ao vivo e quatro verificações. */
export const AjusteLogotipoModal = ({ imagem, onClose, onSalvar, salvando, erro, doTermo, nomeLocal, idLocal }: Props) => {
  // Recorte atual do editor; sem <form> aqui: na árvore do React o diálogo fica dentro do formulário dos dados, e um
  // envio subiria até ele
  const atual = useRef<Recorte | null>(null);
  return (
    <Modal
      open={!!imagem}
      onClose={() => !salvando && onClose()}
      title={`Ajustar logotipo ${doTermo}`}
      size="xl"
      bodyClassName="p-4 sm:p-6"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={salvando} className="max-sm:h-11 max-sm:flex-1">
            Cancelar
          </Button>
          <Button type="button" loading={salvando} className="max-sm:h-11 max-sm:flex-1" onClick={() => atual.current && onSalvar(atual.current)}>
            Salvar logotipo
          </Button>
        </>
      }
    >
      {imagem && <Editor imagem={imagem} atual={atual} erro={erro} nomeLocal={nomeLocal} idLocal={idLocal} />}
    </Modal>
  );
};

interface EditorProps {
  imagem: ImagemParaAjuste;
  atual: RefObject<Recorte | null>;
  erro: string | null;
  nomeLocal: string;
  idLocal: string;
}

const Editor = ({ imagem, atual, erro, nomeLocal, idLocal }: EditorProps) => {
  const { analise: fonte, tipo } = imagem;
  const auto = useMemo(() => aparar(fonte), [fonte]);
  const [recorte, setRecorte] = useState<Recorte>(auto);
  // As verificações e o anúncio para leitores de tela mudam ao terminar o movimento, não a cada passo do arrasto
  const [recorteFinal, setRecorteFinal] = useState<Recorte>(auto);
  const [mexendo, setMexendo] = useState(false);
  useEffect(() => {
    atual.current = recorte;
  }, [atual, recorte]);
  const definir = (r: Recorte, final = true) => {
    setRecorte(r);
    if (final) setRecorteFinal(r);
  };

  // Palco: a imagem inteira cabe nele com 20 px de folga
  const [refPalco, palco] = useMedidaElemento<HTMLDivElement>();
  const vis = useMemo(() => {
    const folga = 20;
    const s = palco.w ? Math.min((palco.w - folga * 2) / fonte.width, (palco.h - folga * 2) / fonte.height) : 0;
    return { s, ox: (palco.w - fonte.width * s) / 2, oy: (palco.h - fonte.height * s) / 2 };
  }, [palco, fonte]);
  const refCanvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = refCanvas.current;
    if (!cv || !vis.s) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.max(1, Math.round(fonte.width * vis.s * dpr));
    cv.height = Math.max(1, Math.round(fonte.height * vis.s * dpr));
    const g = cv.getContext('2d');
    if (!g) return;
    g.imageSmoothingQuality = 'high';
    g.drawImage(fonte, 0, 0, cv.width, cv.height);
  }, [fonte, vis]);

  // Arrasto: um canto muda o tamanho; o miolo move o recorte inteiro. Só o primeiro ponteiro conta: um segundo dedo
  // durante o arrasto é ignorado, para o recorte não saltar.
  const arrasto = useRef<{ id: number; canto: string | null; px: number; py: number; base: Recorte } | null>(null);
  const iniciar = (e: PointerEvent<HTMLDivElement>) => {
    if (arrasto.current) return;
    const canto = (e.target as HTMLElement).dataset.canto ?? null;
    arrasto.current = { id: e.pointerId, canto, px: e.clientX, py: e.clientY, base: recorte };
    e.currentTarget.setPointerCapture(e.pointerId);
    setMexendo(true);
    e.preventDefault();
  };
  const mover = (e: PointerEvent<HTMLDivElement>) => {
    const a = arrasto.current;
    if (!a || e.pointerId !== a.id || !vis.s) return;
    const dx = (e.clientX - a.px) / vis.s;
    const dy = (e.clientY - a.py) / vis.s;
    definir(a.canto ? moverCanto(a.base, a.canto, dx, dy, fonte.width, fonte.height) : moverRecorte(a.base, dx, dy, fonte.width, fonte.height), false);
  };
  const soltar = (e: PointerEvent<HTMLDivElement>) => {
    if (!arrasto.current || e.pointerId !== arrasto.current.id) return;
    arrasto.current = null;
    setMexendo(false);
    setRecorteFinal(recorte);
  };
  // Teclado: setas movem o canto em foco (1% do lado maior; com Shift, 5%)
  const teclar = (canto: string) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const seta = SETAS[e.key];
    if (!seta) return;
    e.preventDefault();
    const passo = (e.shiftKey ? 0.05 : 0.01) * Math.max(fonte.width, fonte.height);
    definir(moverCanto(recorte, canto, seta[0] * passo, seta[1] * passo, fonte.width, fonte.height));
  };

  // Resultado ao vivo (da original, lado maior até 600 px) e verificações do recorte solto
  const resultado = useMemo(() => {
    const out = desenharRecorte(imagem, recorte, tipo);
    return { url: out.toDataURL(tipo === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.9), w: out.width, h: out.height };
  }, [imagem, recorte, tipo]);
  const final = useMemo(() => {
    const out = desenharRecorte(imagem, recorteFinal, tipo);
    return { w: out.width, h: out.height, verificacoes: verificar(fonte, auto, recorteFinal, out) };
  }, [imagem, fonte, auto, recorteFinal, tipo]);
  const avisos = final.verificacoes.filter((v) => !v.ok).map((v) => v.titulo);
  const anuncio = `Recorte com ${final.w} × ${final.h} px no envio. ${avisos.length ? `Atenção: ${avisos.join('; ').toLowerCase()}.` : 'Sem avisos.'}`;

  const automatico = mesmoRecorte(recorte, auto);
  const inteira = mesmoRecorte(recorte, imagemInteira(fonte));
  const margemRemovida = automatico && 1 - (auto.w * auto.h) / (fonte.width * fonte.height) > 0.03;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <p className="mb-3 text-sm text-bokka-ink-3">
          {margemRemovida ? 'As margens em branco já foram removidas. ' : ''}
          Arraste os cantos para ajustar o recorte, se necessário. Pelo teclado, selecione um canto e use as setas.
        </p>
        <div role="status" className="sr-only" data-testid="anuncio">
          {anuncio}
        </div>
        <p className="mb-2 text-xs font-semibold text-bokka-ink-2">Recorte</p>
        <div
          ref={refPalco}
          className="relative h-60 touch-none select-none overflow-hidden rounded-xl border border-bokka-border sm:h-[300px]"
          style={XADREZ}
        >
          <canvas
            ref={refCanvas}
            aria-hidden="true"
            className="absolute block"
            style={{ left: vis.ox, top: vis.oy, width: fonte.width * vis.s, height: fonte.height * vis.s }}
          />
          {vis.s > 0 && (
            <div
              data-testid="recorte"
              onPointerDown={iniciar}
              onPointerMove={mover}
              onPointerUp={soltar}
              onPointerCancel={soltar}
              className="absolute cursor-move outline-[1.5px] outline-bokka-primary outline-solid shadow-[0_0_0_9999px_rgb(11_18_32/0.42)]"
              style={{ left: vis.ox + recorte.x * vis.s, top: vis.oy + recorte.y * vis.s, width: recorte.w * vis.s, height: recorte.h * vis.s }}
            >
              {/* Terços durante o arrasto, para alinhar o desenho */}
              <span
                aria-hidden="true"
                className={cn('pointer-events-none absolute inset-0 transition-opacity', mexendo ? 'opacity-100' : 'opacity-0')}
                style={{
                  backgroundImage: 'linear-gradient(to right, rgb(255 255 255 / 0.5) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.5) 1px, transparent 1px)',
                  backgroundSize: '33.33% 33.33%',
                  backgroundPosition: '-1px -1px',
                }}
              />
              {CANTOS.map((k) => (
                <button
                  key={k.c}
                  type="button"
                  data-canto={k.c}
                  aria-label={`Canto ${k.rotulo} do recorte. Use as setas para mover; com Shift, o passo é maior.`}
                  onKeyDown={teclar(k.c)}
                  className={cn(
                    'absolute size-4 rounded-[4px] border-2 border-bokka-primary bg-white p-0 max-sm:size-5',
                    "after:absolute after:-inset-3.5 after:content-['']",
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bokka-focus',
                    k.classe,
                  )}
                />
              ))}
            </div>
          )}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <small className="text-xs text-bokka-ink-3" data-testid="medidas">
            Original {imagem.original.naturalWidth} × {imagem.original.naturalHeight} px · enviado {resultado.w} × {resultado.h} px
          </small>
          <div className="flex flex-wrap gap-1">
            <button type="button" className={ATALHO} aria-disabled={automatico} onClick={() => !automatico && definir(auto)}>
              <span className={ATALHO_TEXTO}>Recorte automático</span>
            </button>
            <button type="button" className={ATALHO} aria-disabled={inteira} onClick={() => !inteira && definir(imagemInteira(fonte))}>
              <span className={ATALHO_TEXTO}>Imagem inteira</span>
            </button>
          </div>
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2" data-testid="verificacoes">
          {final.verificacoes.map((v) => (
            <li
              key={v.titulo}
              data-ok={v.ok}
              className={cn(
                'flex items-start gap-2 rounded-lg px-3 py-2.5 text-xs leading-snug',
                v.ok ? 'bg-bokka-success-soft text-bokka-success-ink' : 'bg-bokka-warning-soft text-bokka-warning-ink',
              )}
            >
              {v.ok ? <CircleCheck className="mt-px size-4 shrink-0" aria-hidden="true" /> : <TriangleAlert className="mt-px size-4 shrink-0" aria-hidden="true" />}
              <span>
                <b className="block font-semibold">{v.ok ? v.titulo : `Atenção: ${v.titulo.toLowerCase()}`}</b>
                {v.detalhe}
              </span>
            </li>
          ))}
        </ul>
        {erro && (
          <p role="alert" className="mt-3 rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink">
            {erro}
          </p>
        )}
      </div>
      <PreviasLogotipo url={resultado.url} w={resultado.w} h={resultado.h} nomeLocal={nomeLocal} idLocal={idLocal} />
    </div>
  );
};

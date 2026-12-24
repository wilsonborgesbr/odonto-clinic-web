import { useMemo } from 'react';
import { useMedidaElemento } from '../../hooks/useMedidaElemento';
import { dataHoraBrasil } from '../../lib/fusoBrasil';
import { medidaNoPdf } from '../../lib/logotipoAjuste';
import { iniciaisDaClinica, logotipoCabeNaPlacaDoCelular, tomDaClinica } from '../../lib/placaClinica';
import { cn } from '../../lib/utils';
import { LogotipoNoQuadro } from '../escolha/LogotipoNoQuadro';

const MES_ANO = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });

interface Props {
  url: string;
  /** Medidas da imagem que vai para o servidor. */
  w: number;
  h: number;
  nomeLocal: string;
  idLocal: string;
}

/**
 * Prévias do ajuste do logotipo: cabeçalho do PDF em escala (A4, com o espaço de 50 x 10 mm tracejado, nas mesmas
 * medidas de lib/exportacao.ts) e a escolha do local no computador e no celular (regra 2:1 da placa).
 */
export const PreviasLogotipo = ({ url, w, h, nomeLocal, idLocal }: Props) => {
  const [refFolha, folha] = useMedidaElemento<HTMLDivElement>();
  // k: pixels por milímetro da folha (210 mm de largura)
  const k = Math.max(1.2, (folha.w - 24) / 210);
  const pdf = medidaNoPdf(w, h);
  const agora = useMemo(() => new Date(), []);
  const cor = tomDaClinica(idLocal);
  const cabeNoCelular = logotipoCabeNaPlacaDoCelular(w, h);
  // Quadro e placa como na escolha do local (LogotipoNoQuadro); o PDF continua branco
  const medida = useMemo(() => ({ w, h }), [w, h]);
  const mm = (v: number) => `${v * k}px`;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div>
        <p className="mb-2 text-xs font-semibold text-bokka-ink-2">Cabeçalho do relatório em PDF</p>
        <div ref={refFolha} className="overflow-hidden rounded-xl border border-bokka-border bg-bokka-surface-3 p-3">
          <div
            data-testid="previa-pdf"
            className="relative mx-auto overflow-hidden rounded-t bg-white text-[#0F172A] shadow-sm"
            style={{ width: mm(210), height: mm(50), fontFamily: 'Helvetica, Arial, sans-serif' }}
          >
            <img
              src={url}
              alt=""
              className="absolute block"
              style={{ left: mm(16), top: mm(15.5 - pdf.altura / 2), width: mm(pdf.largura), height: mm(pdf.altura) }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute outline-1 outline-dashed outline-[rgb(42_107_242/0.55)]"
              style={{ left: mm(16), top: mm(10.5), width: mm(50), height: mm(10) }}
            />
            <span className="absolute whitespace-nowrap text-[#64748B]" style={{ right: mm(16), top: mm(13.9), fontSize: mm(3.18) }}>
              Gerado em {dataHoraBrasil(agora)}
            </span>
            <span className="absolute bg-[#E2E8F0]" style={{ left: mm(16), right: mm(16), top: mm(22), height: Math.max(1, 0.3 * k) }} />
            <span className="absolute whitespace-nowrap font-bold" style={{ left: mm(16), top: mm(25.5), fontSize: mm(4.23) }}>
              {nomeLocal}
            </span>
            <span className="absolute whitespace-nowrap font-bold" style={{ left: mm(16), top: mm(33.8), fontSize: mm(6.35) }}>
              Produtividade dos dentistas
            </span>
            <span className="absolute whitespace-nowrap text-[#334155]" style={{ left: mm(16), top: mm(42.3), fontSize: mm(3.88) }}>
              Período: {MES_ANO.format(agora)}
            </span>
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-white/0 to-white" style={{ height: mm(10) }} />
          </div>
          <small className="mt-2 block text-xs text-bokka-ink-3">Folha A4 em escala. O tracejado é o espaço máximo do logotipo: 50 × 10 mm.</small>
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold text-bokka-ink-2">Escolha do local: computador e celular</p>
        <div className="grid items-start gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
          <div className="mx-auto flex w-[152px] flex-col items-center gap-2">
            <div
              data-testid="previa-quadro"
              className="relative aspect-square w-[152px] overflow-hidden rounded-2xl shadow-sm ring-1 ring-bokka-moldura-logo"
            >
              <LogotipoNoQuadro src={url} tamanho="quadro" medida={medida} previa />
            </div>
            <span className="text-center text-sm font-semibold leading-tight text-bokka-ink">{nomeLocal}</span>
          </div>
          <div className="min-w-0">
            <div className="flex min-h-[72px] items-center gap-3 overflow-hidden rounded-xl border border-bokka-border bg-bokka-surface pr-3">
              <span className={cn('grid w-[72px] shrink-0 place-items-center self-stretch', cor.fundo)}>
                {cabeNoCelular ? (
                  <span
                    data-testid="previa-placa"
                    className="relative size-12 overflow-hidden rounded-xl shadow-md ring-1 ring-bokka-moldura-logo"
                  >
                    <LogotipoNoQuadro src={url} tamanho="placa" medida={medida} previa />
                  </span>
                ) : (
                  <span
                    data-testid="previa-placa"
                    className={cn('grid size-12 place-items-center rounded-xl bg-bokka-surface text-lg font-bold leading-none tracking-tight shadow-md ring-1 ring-bokka-border', cor.tinta)}
                  >
                    {iniciaisDaClinica(nomeLocal)}
                  </span>
                )}
              </span>
              <span className="min-w-0">
                <b className="block truncate text-sm font-semibold text-bokka-ink">{nomeLocal}</b>
                <span className="text-xs text-bokka-ink-3">Celular</span>
              </span>
            </div>
            {!cabeNoCelular && (
              <p className="mt-2 text-xs text-bokka-ink-3" data-testid="aviso-celular">
                No celular, logotipos mais largos que 2:1 dão lugar às iniciais, para continuarem legíveis.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

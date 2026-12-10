import { qrPixBase64 } from '../../lib/pagamento';
import type { PixFaturaDTO } from '../../types';
import { CopiarCodigo } from './CopiarCodigo';

/** Pix na própria tela: QR Code (quando vem) e copia e cola. A confirmação chega pelo webhook, não por aqui. */
export const PagamentoPix = ({ pix }: { pix: PixFaturaDTO }) => {
  const qr = qrPixBase64(pix.encodedImage);
  return (
    <div className="space-y-4">
      <ol className="list-decimal pl-5 space-y-1 text-sm text-bokka-ink-2 marker:text-bokka-ink-3">
        <li>Abra o app do seu banco e escolha pagar com Pix.</li>
        <li>{qr ? 'Leia o QR Code ou cole o código abaixo.' : 'Escolha "Pix copia e cola" e cole o código abaixo.'}</li>
        <li>Confira o valor e o recebedor, e confirme.</li>
      </ol>
      {qr && (
        <div className="flex justify-center">
          <img
            src={`data:image/png;base64,${qr}`}
            alt="QR Code do Pix desta fatura"
            width={208}
            height={208}
            className="w-52 h-52 rounded-xl border border-bokka-border bg-white p-2"
          />
        </div>
      )}
      <CopiarCodigo rotulo="Pix copia e cola" valor={pix.payload} textoBotao="Copiar código Pix" />
    </div>
  );
};

import { Download } from 'lucide-react';
import { linkDeFaturaSeguro } from '../../lib/assinatura';
import { formatarLinhaDigitavel } from '../../lib/pagamento';
import type { BoletoFaturaDTO } from '../../types';
import { CopiarCodigo } from './CopiarCodigo';

/** Boleto na própria tela: linha digitável para copiar e, quando o Asaas manda, o PDF. */
export const PagamentoBoleto = ({ boleto }: { boleto: BoletoFaturaDTO }) => {
  const pdf = linkDeFaturaSeguro(boleto.bankSlipUrl) ? boleto.bankSlipUrl : null;
  return (
    <div className="space-y-4">
      <p className="text-sm text-bokka-ink-2 text-pretty">
        Pague no app do banco, no internet banking ou em uma lotérica. O boleto pode levar até 3 dias úteis para ser
        compensado; o plano é ativado assim que o banco confirmar.
      </p>
      <CopiarCodigo
        rotulo="Linha digitável"
        valor={boleto.identificationField}
        exibido={formatarLinhaDigitavel(boleto.identificationField)}
        textoBotao="Copiar linha digitável"
      />
      {pdf && (
        <a
          href={pdf}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 h-10 px-4 rounded-md border border-bokka-border-strong bg-bokka-surface text-sm text-bokka-ink hover:bg-bokka-surface-3 transition-colors"
        >
          <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span className="font-semibold">Baixar boleto em PDF</span>
          <span className="sr-only"> (abre em nova aba)</span>
        </a>
      )}
    </div>
  );
};

import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { cn, formatDate, NAO_INFORMADO } from '../../lib/utils';
import { hojeBrasilIso } from '../../lib/fusoBrasil';
import type { Paciente } from '../../types';

interface CartaoAtendimentoPacienteProps {
  paciente: Paciente;
  convenioNome?: string;
  className?: string;
}

const prontuarioFormatado = (n?: string) =>
  n ? n.padStart(12, '0').replace(/(.{4})/g, '$1 ').trim() : '•••• •••• ••••';

/**
 * Card colorido do tipo de atendimento, o mesmo na ficha completa e na visualização rápida.
 * Particular: tipo, Nº do prontuário em destaque, Código e Status. Convênio ou misto: convênio e plano em destaque,
 * carteirinha (número, validade e titular) e, no rodapé, prontuário, Código e Status.
 */
export const CartaoAtendimentoPaciente = ({ paciente, convenioNome, className }: CartaoAtendimentoPacienteProps) => {
  const comConvenio = paciente.tipoPaciente === 'CONVENIO' || paciente.tipoPaciente === 'MISTO';
  const codigo = `#${(paciente.id || '').slice(-6).toUpperCase()}`;
  const status = paciente.ativo ? 'Ativo' : 'Inativo';
  const validade = paciente.validadeCarteirinha;
  // AAAA-MM-DD compara como texto; vence no dia seguinte ao da validade, pelo dia de Brasília.
  const vencida = Boolean(validade) && validade! < hojeBrasilIso();

  return (
    <div
      className={cn('rounded-2xl p-5 text-white relative overflow-hidden flex flex-col', className)}
      style={{ background: 'var(--grad-atendimento)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wider font-semibold text-white/70">
            {comConvenio ? (paciente.tipoPaciente === 'MISTO' ? 'Atendimento misto' : 'Convênio') : 'Tipo de atendimento'}
          </p>
          {comConvenio ? (
            <>
              <p className="text-lg font-bold leading-tight mt-1 break-words">{convenioNome || 'Convênio não informado'}</p>
              {paciente.planoConvenio && (
                <p className="text-sm font-semibold text-white/85 mt-0.5 break-words">{paciente.planoConvenio}</p>
              )}
            </>
          ) : (
            <p className="text-base font-bold mt-1 truncate">Particular</p>
          )}
        </div>
        <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
        </div>
      </div>

      {comConvenio ? (
        <>
          <div className="mt-6">
            <Rotulo>Nº da carteirinha</Rotulo>
            <p className="text-xl font-bold tabular-nums tracking-wider mt-0.5 break-all">
              {paciente.numeroCarteirinha || NAO_INFORMADO}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-4 mt-4">
            <div>
              <Rotulo>Validade</Rotulo>
              <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-0.5">
                <p className="text-sm font-semibold tabular-nums">{validade ? formatDate(validade) : NAO_INFORMADO}</p>
                {vencida && (
                  <span className="rounded-full bg-white/20 ring-1 ring-white/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                    Vencida
                  </span>
                )}
              </div>
            </div>
            {paciente.titularConvenio && (
              <div className="min-w-0">
                <Rotulo>Titular</Rotulo>
                <p className="text-sm font-semibold mt-0.5 break-words">{paciente.titularConvenio}</p>
              </div>
            )}
          </div>
          <div className="mt-auto pt-6">
            {/* Prontuário numa linha própria (o número inteiro cabe mesmo em card estreito); Código e Status embaixo. */}
            <div className="border-t border-white/20 pt-4 space-y-3">
              <div>
                <Rotulo>Nº do prontuário</Rotulo>
                <p className="text-sm font-semibold mt-0.5 tabular-nums whitespace-nowrap">
                  {prontuarioFormatado(paciente.numeroProntuario)}
                </p>
              </div>
              <div className="flex justify-between items-end gap-4">
                <Campo rotulo="Código" valor={codigo} />
                <Campo rotulo="Situação" valor={status} />
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <Rotulo className="mt-6">Nº do prontuário</Rotulo>
          <p className="text-2xl font-bold tabular-nums tracking-wider mt-0.5">
            {prontuarioFormatado(paciente.numeroProntuario)}
          </p>
          <div className="flex justify-between items-end mt-6">
            <Campo rotulo="Código" valor={codigo} />
            <Campo rotulo="Situação" valor={status} />
          </div>
        </>
      )}
    </div>
  );
};

const Rotulo = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn('text-[10px] uppercase tracking-wider text-white/70 font-semibold', className)}>{children}</p>
);

const Campo = ({ rotulo, valor }: { rotulo: string; valor: string }) => (
  <div className="min-w-0">
    <Rotulo>{rotulo}</Rotulo>
    <p className="text-sm font-semibold mt-0.5 tabular-nums truncate">{valor}</p>
  </div>
);

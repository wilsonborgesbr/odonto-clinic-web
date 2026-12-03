import { CheckCircle2 } from 'lucide-react';
import type { ContaRecemCriada } from '../../lib/assinatura';

/**
 * Vindo do cadastro com "Assinar agora", a pessoa pula o cartão "Conta criada": o que ele dizia (e-mail de confirmação e
 * código da clínica, que ela usa para entrar) aparece aqui, ao lado dos dados de cobrança.
 */
export const ContaCriadaAviso = ({ conta }: { conta: ContaRecemCriada }) => (
  <section
    aria-labelledby="conta-criada-titulo"
    className="rounded-2xl border border-bokka-border bg-bokka-surface-2 px-5 py-4 text-sm text-bokka-ink-2"
  >
    <h2 id="conta-criada-titulo" className="flex items-center gap-2 text-[15px] font-semibold text-bokka-ink">
      <CheckCircle2 className="w-5 h-5 shrink-0 text-bokka-success-ink" strokeWidth={1.75} aria-hidden="true" />
      Conta criada. Boas-vindas ao Bokka!
    </h2>
    <p className="mt-2 text-pretty">
      Enviamos um e-mail para <b className="text-bokka-ink [overflow-wrap:anywhere]">{conta.email}</b>. Abra a mensagem e
      confirme seu e-mail.
    </p>
    <div className="mt-3 rounded-xl border border-bokka-border bg-bokka-surface px-3.5 py-2.5">
      <p className="text-xs font-semibold text-bokka-ink-3">Código da sua clínica</p>
      <p className="font-mono text-base font-semibold text-bokka-ink [overflow-wrap:anywhere]">{conta.codigo}</p>
      <p className="mt-0.5 text-xs text-bokka-ink-3">Anote: você usa esse código para entrar, junto com o e-mail e a senha.</p>
    </div>
  </section>
);

import { CheckCircle2 } from 'lucide-react';
import type { ContaRecemCriada } from '../../lib/assinatura';

/**
 * Vindo do cadastro com "Assinar agora", a pessoa pula o cartão "Conta criada": o que ele dizia (e-mail de confirmação)
 * aparece aqui, ao lado dos dados de cobrança.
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
  </section>
);

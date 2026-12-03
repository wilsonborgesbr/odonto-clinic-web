import { Check } from 'lucide-react';
import { NOME_PLANO } from '../../lib/assinatura';
import { Segmentado } from '../../components/Segmentado';
import { TITULO_FONTE } from './estiloRegistro';
import type { Modo } from './validacaoRegistro';
import type { CicloAssinatura, PlanoAssinatura } from '../../types';

const GARANTIAS: Record<Modo, string[]> = {
  teste: ['Sem cartão de crédito', 'Cancele quando quiser'],
  assinar: ['Pix, boleto ou cartão', 'Cancele quando quiser'],
};

/** Faixa azul do topo do cartão: título em duas cores e as duas garantias, conforme o modo escolhido. */
export const FaixaTeste = ({ modo }: { modo: Modo }) => (
  <div className="-mx-4 -mt-6 px-4 pt-[22px] pb-5 sm:m-0 sm:px-11 sm:pt-[30px] sm:pb-6 sm:rounded-t-[15px] text-white bg-[linear-gradient(120deg,#2A6BF2_0%,#2A6BF2_45%,#1747B0_100%)]">
    <h1
      id="cad-titulo"
      style={TITULO_FONTE}
      className="m-0 text-[25px] sm:text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-white text-balance"
    >
      {modo === 'assinar' ? (
        <>
          Assine o Bokka <span className="text-[#FFF6D9] whitespace-nowrap">e comece hoje,</span> com tudo liberado.
        </>
      ) : (
        <>
          Teste o Bokka <span className="text-[#FFF6D9] whitespace-nowrap">7 dias grátis,</span> com tudo liberado.
        </>
      )}
    </h1>
    <ul className="list-none mt-3 sm:mt-3.5 mb-0 p-0 flex flex-wrap gap-x-3.5 sm:gap-x-4 gap-y-1.5">
      {GARANTIAS[modo].map((g) => (
        <li key={g} className="flex items-center gap-1.5 text-sm sm:text-[14.5px] font-medium text-white">
          <span className="grid place-items-center w-[18px] h-[18px] rounded-full bg-white text-bokka-link shrink-0">
            <Check className="w-[11px] h-[11px]" strokeWidth={2.6} aria-hidden="true" />
          </span>
          {g}
        </li>
      ))}
    </ul>
  </div>
);

/** Como começar: teste grátis de 7 dias ou assinar já (cria a conta e segue para o pagamento). */
export const ModoInicio = ({ modo, onModo }: { modo: Modo; onModo: (m: Modo) => void }) => (
  <Segmentado
    nome="modo"
    legenda="Como você quer começar?"
    legendaOculta
    valor={modo}
    onValor={onModo}
    className="mb-5"
    opcoes={[
      {
        valor: 'teste',
        rotulo: (
          <>
            <span className="max-[440px]:hidden">Começar 7 dias grátis</span>
            <span className="hidden max-[440px]:inline">7 dias grátis</span>
          </>
        ),
      },
      { valor: 'assinar', rotulo: 'Assinar agora' },
    ]}
  />
);

const PLANOS_DO_CADASTRO: PlanoAssinatura[] = ['START', 'PRO', 'MASTER'];

interface EscolhaPlanoProps {
  plano: PlanoAssinatura;
  onPlano: (p: PlanoAssinatura) => void;
  ciclo: CicloAssinatura;
  onCiclo: (c: CicloAssinatura) => void;
}

/** Plano e ciclo para assinar. O valor não aparece aqui: a próxima tela mostra o do catálogo antes de pagar. */
export const EscolhaPlano = ({ plano, onPlano, ciclo, onCiclo }: EscolhaPlanoProps) => (
  <div className="grid gap-[18px] sm:gap-4 mb-[22px]">
    <Segmentado
      nome="plano"
      legenda="Plano"
      valor={plano}
      onValor={onPlano}
      opcoes={PLANOS_DO_CADASTRO.map((p) => ({ valor: p, rotulo: NOME_PLANO[p] }))}
    />
    <div>
      <Segmentado
        nome="ciclo"
        legenda="Cobrança"
        valor={ciclo}
        onValor={onCiclo}
        opcoes={[
          { valor: 'MENSAL', rotulo: 'Mensal' },
          { valor: 'ANUAL', rotulo: 'Anual' },
        ]}
      />
      <p className="mt-1.5 mb-0 text-sm leading-[1.45] text-bokka-ink-3">
        Você confere o valor na próxima tela, antes de pagar. Até o pagamento ser confirmado, a conta funciona como teste
        grátis.
      </p>
    </div>
  </div>
);

/** Aparece no teste grátis quando a pessoa veio de um card de plano do site (/registro?plano=pro). */
export const PlanoEscolhido = ({ plano }: { plano: string }) => (
  <p className="mt-0 mb-5 px-3.5 py-2.5 rounded-[10px] bg-bokka-primary-soft text-sm leading-normal text-bokka-ink-2">
    Plano escolhido: <b className="text-bokka-link-hover">{plano}</b>. Nos 7 dias de teste, tudo fica liberado.
  </p>
);

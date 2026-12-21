import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Field';
import { bokkaToast } from '../ui/Toast';
import { AvisoForaDoPlano } from '../AvisoForaDoPlano';
import { MostrarSenha } from '../MostrarSenha';
import { Recolhivel } from './Recolhivel';
import { ApiError } from '../../lib/api';
import { ehForaDoPlano } from '../../lib/assinatura';
import { assinaturaKeys } from '../../services/assinaturaService';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import { asaasFinanceiroKeys, useConectarAsaasFinanceiro } from '../../services/asaasFinanceiroService';

const passos = (doTermo: string) => [
  `Entre na conta ${doTermo} em asaas.com.`,
  'No menu, entre em Configurações → Integrações → API.',
  'Gere uma nova chave do Asaas e copie o código inteiro (ele começa com $aact_). Atenção: o Asaas exibe essa chave uma única vez.',
  'Cole a chave no campo abaixo e clique em Conectar.',
];

/**
 * Formulário de conexão. A chave fica só no estado deste formulário: não vai para log, URL nem armazenamento do
 * navegador, e sai da memória da mutação (reset) assim que o envio termina.
 */
export const AsaasConectar = () => {
  const { doTermo, pf } = useTermoClinica();
  const qc = useQueryClient();
  const conectarM = useConectarAsaasFinanceiro();
  const [chave, setChave] = useState('');
  const [ver, setVer] = useState(false);
  const [erroCampo, setErroCampo] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [foraDoPlano, setForaDoPlano] = useState<string | null>(null);
  const enviandoRef = useRef(false);

  const conectar = async (e: FormEvent) => {
    e.preventDefault();
    if (conectarM.isPending || enviandoRef.current) return;
    const apiKey = chave.trim();
    setErro(null);
    if (!apiKey) {
      setErroCampo('Cole a chave de API do Asaas.');
      return;
    }
    setErroCampo(null);
    enviandoRef.current = true;
    try {
      await conectarM.mutateAsync(apiKey);
      setChave('');
      bokkaToast.success('Conta Asaas conectada.');
    } catch (err) {
      if (ehForaDoPlano(err)) {
        // O resumo da assinatura estava velho (rebaixou em outra aba): o card passa a mostrar o aviso de plano
        setForaDoPlano(err.friendlyMessage());
        void qc.invalidateQueries({ queryKey: assinaturaKeys.resumo() });
        return;
      }
      const campo = err instanceof ApiError ? err.fieldErrors().apiKey : undefined;
      if (campo) {
        setErroCampo(campo);
        return;
      }
      if (err instanceof ApiError && err.status === 409) {
        // Conectada em outra aba ou por outro sócio: o status relido troca o formulário pela conexão, então o aviso
        // vai em toast (um alerta aqui sumiria junto com o formulário)
        bokkaToast.warning(err.friendlyMessage(), { duration: 9000 });
      } else if (err instanceof ApiError && err.tempoEsgotado) {
        setErro('O Asaas está demorando para responder. Confira em instantes se a conta foi conectada.');
      } else {
        // 429 (muitas tentativas), 503 (Asaas fora) e os 400 da conta: o backend já explica
        setErro(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível conectar. Tente novamente.');
      }
      // Já conectada ou resposta perdida no caminho: o estado pode ter mudado no servidor
      if (err instanceof ApiError && (err.status === 409 || err.status === 0)) {
        void qc.invalidateQueries({ queryKey: asaasFinanceiroKeys.all });
      }
    } finally {
      enviandoRef.current = false;
      conectarM.reset();
    }
  };

  if (foraDoPlano) return <AvisoForaDoPlano compacto mensagem={foraDoPlano} />;

  return (
    <div className="space-y-4">
      {/* Recolhido de início: quem já tem a chave só cola; quem não tem abre o passo a passo */}
      <Recolhivel titulo="Como funciona">
        <div className="space-y-2 text-xs text-bokka-ink-2 leading-relaxed">
          <p>
            <strong className="font-semibold text-bokka-ink">Para que serve a chave:</strong> ela autoriza o Bokka a gerar
            cobranças (Pix, boleto e cartão) usando a própria conta Asaas {pf ? 'do seu consultório' : 'da sua clínica'}. Sem essa conexão,
            o sistema não consegue emitir cobranças para os pacientes.
          </p>
          <p>
            <strong className="font-semibold text-bokka-ink">Dinheiro e segurança:</strong> os pagamentos caem
            diretamente na sua conta no Asaas. O Bokka nunca retém nem intermedia os valores. A chave fica armazenada de
            forma cifrada e pode ser removida a qualquer momento ao desconectar.
          </p>
          <p className="pt-1 font-semibold text-bokka-ink">Como gerar a chave no Asaas</p>
          <ol className="space-y-1.5">
            {passos(doTermo).map((passo, i) => (
              <li key={passo} className="flex gap-2">
                <span
                  aria-hidden="true"
                  className="mt-px w-5 h-5 shrink-0 rounded-full bg-bokka-primary-soft text-bokka-primary-text text-[11px] font-bold flex items-center justify-center"
                >
                  {i + 1}
                </span>
                <span className="text-pretty">{passo}</span>
              </li>
            ))}
          </ol>
        </div>
      </Recolhivel>

      <form onSubmit={(e) => void conectar(e)} noValidate className="space-y-3">
        <Input
          label="Chave do Asaas"
          type={ver ? 'text' : 'password'}
          value={chave}
          onChange={(e) => setChave(e.target.value)}
          error={erroCampo ?? undefined}
          trailingIcon={<MostrarSenha visivel={ver} onToggle={() => setVer((v) => !v)} oQue="chave" />}
          className="font-mono"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          data-1p-ignore=""
          data-lpignore="true"
          disabled={conectarM.isPending}
          required
        />
        {erro && (
          <p role="alert" className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2">
            {erro}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={conectarM.isPending} icon={<Link2 className="w-4 h-4" aria-hidden="true" />}>
            Conectar
          </Button>
          <p aria-live="polite" className="text-xs text-bokka-ink-3">
            {conectarM.isPending && 'Conferindo a chave no Asaas. Pode levar alguns segundos.'}
          </p>
        </div>
      </form>
    </div>
  );
};

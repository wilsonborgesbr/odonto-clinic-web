import type { ReactNode } from 'react';
import { AlertTriangle, Check, CircleHelp, FileText, Minus, RefreshCw, X } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { AvisoForaDoPlano } from '../AvisoForaDoPlano';
import { ApiError } from '../../lib/api';
import { ehForaDoPlano } from '../../lib/assinatura';
import { cn } from '../../lib/utils';
import { useAssinatura, usePlanosAssinatura, useRecursoForaDoPlano } from '../../services/assinaturaService';
import { useStatusAsaasFinanceiro } from '../../services/asaasFinanceiroService';
import { useSituacaoFiscal } from '../../services/notaFiscalAsaasService';
import type { SituacaoFiscalDTO } from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import { AsaasFiscalPadroes } from './AsaasFiscalPadroes';

/** Lado do Asaas que a clínica configura no painel deles; o Bokka só lê os indicadores. */
const passosAsaas = (doTermo: string) => [
  `Acesse a conta ${doTermo} em asaas.com.`,
  'No painel do Asaas, abra a área de notas fiscais e entre nas configurações fiscais.',
  `Informe a inscrição municipal e o regime tributário ${doTermo}.`,
  'Envie o certificado digital A1 ou os dados de acesso ao portal da prefeitura, conforme o Asaas solicitar para o seu município.',
  'Volte a esta tela e clique em Verificar novamente.',
];

/**
 * Card da NFS-e em Configurações, abaixo do card do Asaas. Só proprietário e sócio (quem renderiza decide) e só com a
 * conta Asaas conectada e ativa. A situação vem do Asaas a cada consulta; os padrões de emissão ficam no Bokka.
 */
export const AsaasFiscalCard = () => {
  const { doTermo } = useTermoClinica();
  const status = useStatusAsaasFinanceiro().data;
  const ativo = !!status?.conectado && status.syncStatus === 'ATIVO';
  // Só consulta depois de saber o plano: no Start a consulta levaria 403 (mesmo padrão de useSaldoAsaas)
  const assinaturaQ = useAssinatura({ auxiliar: true });
  const planosQ = usePlanosAssinatura();
  const planoConhecido = (!!assinaturaQ.data && !!planosQ.data) || assinaturaQ.isError || planosQ.isError;
  const foraDoPlano = useRecursoForaDoPlano('notaFiscal');
  const situacaoQ = useSituacaoFiscal(ativo && planoConhecido && !foraDoPlano);

  if (!ativo) return null;

  const erro = situacaoQ.error;
  const avisoPlano = foraDoPlano ?? (ehForaDoPlano(erro) ? erro.friendlyMessage() : null);

  return (
    <Card>
      <div className="flex items-start gap-4">
        <span className="w-11 h-11 rounded-xl bg-bokka-surface-2 border border-bokka-border text-bokka-primary-text flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-semibold text-bokka-ink">Notas fiscais</h2>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-bokka-primary-soft text-bokka-primary-text">
              Fiscal
            </span>
          </div>
          <p className="text-xs text-bokka-ink-3 mt-1 text-pretty">
            Emissão da nota fiscal de serviço pela conta Asaas {doTermo}. O certificado digital e a
            senha da prefeitura ficam somente no painel do Asaas: o Bokka não recebe nem armazena esses dados.
          </p>
        </div>
      </div>

      {/* text-sm aqui: o reset global `button { font: inherit }` faz os botões herdarem o tamanho do contêiner. */}
      <div className="mt-4 text-sm space-y-4">
        {avisoPlano ? (
          <AvisoForaDoPlano compacto mensagem={avisoPlano} />
        ) : situacaoQ.isLoading ? (
          <div className="space-y-2" aria-busy="true" aria-label="Consultando a situação fiscal no Asaas">
            <Skeleton className="h-5 w-56" />
            <Skeleton className="h-28 w-full" rounded="xl" />
          </div>
        ) : situacaoQ.isError || !situacaoQ.data ? (
          <div role="alert" className="rounded-xl border border-bokka-danger/30 bg-bokka-danger-soft p-4">
            <p className="text-bokka-danger-ink text-pretty">
              {erro instanceof ApiError && erro.status !== 0
                ? erro.friendlyMessage()
                : 'Não foi possível consultar a situação fiscal agora. Verifique a conexão.'}
            </p>
            <Button
              size="sm"
              variant="secondary"
              className="mt-3"
              icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
              onClick={() => void situacaoQ.refetch()}
              loading={situacaoQ.isFetching}
            >
              Tentar novamente
            </Button>
          </div>
        ) : (
          <SituacaoFiscal
            situacao={situacaoQ.data}
            verificando={situacaoQ.isFetching}
            onVerificar={() => void situacaoQ.refetch()}
          />
        )}
      </div>
    </Card>
  );
};

// ============ Situação lida no Asaas ============

type Tom = 'ok' | 'pendente' | 'neutro' | 'desconhecido';

const ICONE_TOM: Record<Tom, { icone: ReactNode; classe: string }> = {
  ok: { icone: <Check className="w-3.5 h-3.5" strokeWidth={2.5} />, classe: 'bg-bokka-success-soft text-bokka-success-ink' },
  pendente: { icone: <X className="w-3.5 h-3.5" strokeWidth={2.5} />, classe: 'bg-bokka-danger-soft text-bokka-danger-ink' },
  neutro: { icone: <Minus className="w-3.5 h-3.5" strokeWidth={2.5} />, classe: 'bg-bokka-neutral-soft text-bokka-neutral-ink' },
  desconhecido: {
    icone: <CircleHelp className="w-3.5 h-3.5" strokeWidth={2.25} />,
    classe: 'bg-bokka-neutral-soft text-bokka-neutral-ink',
  },
};

interface ItemSituacao {
  rotulo: string;
  tom: Tom;
  detalhe: string;
}

const NAO_VERIFICADO = 'Não foi possível verificar agora.';

const itensSituacao = (s: SituacaoFiscalDTO): ItemSituacao[] => {
  // Conta de pessoa física: o Asaas não emite NFS-e e não informa o resto, então só o tipo de conta importa
  if (s.contaPessoaJuridica === false) {
    return [{ rotulo: 'Tipo de conta', tom: 'pendente', detalhe: 'Pessoa física (exige CNPJ).' }];
  }
  // Município integrado e sem tipo de autenticação: a prefeitura não exige credencial
  const credencialExigida = s.tipoAutenticacao != null;
  const credencial: ItemSituacao =
    s.municipioIntegrado === false
      ? { rotulo: 'Credencial da prefeitura', tom: 'neutro', detalhe: 'Não se aplica enquanto o município não tiver emissão pelo Asaas.' }
      : s.credencialPrefeituraEnviada === true
      ? { rotulo: 'Credencial da prefeitura', tom: 'ok', detalhe: 'Enviada ao Asaas.' }
      : s.municipioIntegrado === true && !credencialExigida && s.credencialPrefeituraEnviada === false
        ? { rotulo: 'Credencial da prefeitura', tom: 'neutro', detalhe: 'Não exigida pelo município.' }
        : s.credencialPrefeituraEnviada === false
          ? { rotulo: 'Credencial da prefeitura', tom: 'pendente', detalhe: 'Ainda não enviada ao Asaas.' }
          : { rotulo: 'Credencial da prefeitura', tom: 'desconhecido', detalhe: NAO_VERIFICADO };

  return [
    s.municipioIntegrado === true
      ? { rotulo: 'Município', tom: 'ok', detalhe: 'Integrado ao Asaas para emissão de notas.' }
      : s.municipioIntegrado === false
        ? { rotulo: 'Município', tom: 'pendente', detalhe: 'Sem emissão de notas pelo Asaas.' }
        : { rotulo: 'Município', tom: 'desconhecido', detalhe: NAO_VERIFICADO },
    s.dadosFiscaisConfigurados === true
      ? { rotulo: 'Dados fiscais', tom: 'ok', detalhe: 'Configurados no Asaas.' }
      : s.dadosFiscaisConfigurados === false
        ? { rotulo: 'Dados fiscais', tom: 'pendente', detalhe: 'Ainda não configurados no Asaas.' }
        : { rotulo: 'Dados fiscais', tom: 'desconhecido', detalhe: NAO_VERIFICADO },
    credencial,
    s.suportaCancelamento === true
      ? { rotulo: 'Cancelamento de notas', tom: 'ok', detalhe: 'Aceito pela prefeitura por meio do Asaas.' }
      : s.suportaCancelamento === false
        ? { rotulo: 'Cancelamento de notas', tom: 'neutro', detalhe: 'Somente no portal da prefeitura.' }
        : { rotulo: 'Cancelamento de notas', tom: 'desconhecido', detalhe: NAO_VERIFICADO },
  ];
};

const SituacaoFiscal = ({
  situacao: s,
  verificando,
  onVerificar,
}: {
  situacao: SituacaoFiscalDTO;
  verificando: boolean;
  onVerificar: () => void;
}) => {
  const { doTermo } = useTermoClinica();
  // O que falta é do lado do Asaas (painel deles) e o município permite emitir: o passo a passo resolve
  const semCredencial = s.tipoAutenticacao != null && s.credencialPrefeituraEnviada === false;
  // Conta de pessoa física: nenhum passo no painel resolve (precisa de uma conta com CNPJ), então o passo a passo some
  const pessoaFisica = s.contaPessoaJuridica === false;
  const pendenteNoAsaas =
    !pessoaFisica && s.municipioIntegrado !== false && (s.dadosFiscaisConfigurados === false || semCredencial);
  const ladoAsaasPronto = !pessoaFisica && s.municipioIntegrado === true && s.dadosFiscaisConfigurados === true && !semCredencial;

  return (
    <>
      {s.aviso && (
        <div
          role="alert"
          className="rounded-xl border border-bokka-warning/30 bg-bokka-warning-soft p-4 flex gap-3 text-bokka-warning-ink leading-relaxed"
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <p className="text-pretty">{s.aviso}</p>
        </div>
      )}

      {s.asaasConectado && (
        <section aria-labelledby="situacao-fiscal-titulo" className="rounded-xl border border-bokka-border">
          <div className="flex items-center justify-between gap-3 flex-wrap px-4 py-3 border-b border-bokka-border">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 id="situacao-fiscal-titulo" className="font-semibold text-bokka-ink">
                Situação no Asaas
              </h3>
              {s.aptaParaEmitir ? (
                <Badge tone="success" dot>
                  Pronta para emitir
                </Badge>
              ) : !s.asaasRespondeu ? (
                <Badge tone="neutral" dot>
                  Situação não verificada
                </Badge>
              ) : (
                <Badge tone="warning" dot>
                  Configuração pendente
                </Badge>
              )}
            </div>
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
              onClick={onVerificar}
              loading={verificando}
            >
              Verificar novamente
            </Button>
          </div>
          <ul className="divide-y divide-bokka-border">
            {itensSituacao(s).map((item) => (
              <li key={item.rotulo} className="flex items-start gap-3 px-4 py-2.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-px w-5 h-5 rounded-full flex items-center justify-center shrink-0',
                    ICONE_TOM[item.tom].classe,
                  )}
                >
                  {ICONE_TOM[item.tom].icone}
                </span>
                <p className="min-w-0 text-pretty">
                  <span className="font-medium text-bokka-ink">{item.rotulo}:</span>{' '}
                  <span className="text-bokka-ink-2">{item.detalhe}</span>
                </p>
              </li>
            ))}
          </ul>
          <p aria-live="polite" className="sr-only">
            {verificando ? 'Consultando o Asaas.' : ''}
          </p>
        </section>
      )}

      {pendenteNoAsaas && (
        <section aria-labelledby="passos-fiscais-titulo" className="rounded-xl border border-bokka-border bg-bokka-surface-2 p-4">
          <h3 id="passos-fiscais-titulo" className="font-semibold text-bokka-ink">
            Como concluir a configuração no Asaas
          </h3>
          <ol className="mt-3 space-y-2 text-bokka-ink-2 leading-relaxed">
            {passosAsaas(doTermo).map((passo, i) => (
              <li key={passo} className="flex gap-2">
                <span
                  aria-hidden="true"
                  className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-bokka-primary-soft text-bokka-primary-text text-[11px] font-bold flex items-center justify-center"
                >
                  {i + 1}
                </span>
                <span className="text-pretty">{passo}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {ladoAsaasPronto && (
        <AsaasFiscalPadroes
          // Remonta o formulário com o que o servidor gravou depois de salvar
          key={s.padroes?.atualizadoEm ?? 'novo'}
          padroes={s.padroes}
          ajudaCodigoServico={s.ajudaCodigoServico}
        />
      )}
    </>
  );
};

import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../ui/Button';
import { Card, CardHeader } from '../ui/Card';
import { Input, Textarea } from '../ui/Field';
import { Skeleton } from '../ui/Skeleton';
import { bokkaToast } from '../ui/Toast';
import { ApiError } from '../../lib/api';
import { useConfiguracaoOrcamento, useSalvarConfiguracaoOrcamento } from '../../services/orcamentoService';
import type { ConfiguracaoOrcamento } from '../../types';

/** Validade e observação iniciais de cada orçamento. Só proprietário ou sócio. */
export const OrcamentosCard = () => {
  const q = useConfiguracaoOrcamento();
  return (
    <Card>
      <CardHeader title="Orçamentos" subtitle="Valores iniciais de cada novo orçamento." />
      {q.isLoading ? (
        <Skeleton className="h-40 w-full" rounded="lg" />
      ) : !q.data ? (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-bokka-danger-ink">
            Não foi possível carregar a configuração.
          </p>
          <Button type="button" variant="secondary" onClick={() => void q.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <Formulario inicial={q.data} />
      )}
    </Card>
  );
};

const Formulario = ({ inicial }: { inicial: ConfiguracaoOrcamento }) => {
  const salvarM = useSalvarConfiguracaoOrcamento();
  const [dias, setDias] = useState(String(inicial.validadeDias ?? 30));
  const [observacao, setObservacao] = useState(inicial.observacaoPadrao ?? '');
  const [erros, setErros] = useState<Record<string, string>>({});

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(dias);
    if (!Number.isInteger(n) || n < 1 || n > 365) {
      setErros({ validadeDias: 'A validade deve ficar entre 1 e 365 dias.' });
      return;
    }
    setErros({});
    try {
      await salvarM.mutateAsync({ validadeDias: n, observacaoPadrao: observacao.trim() || null });
      bokkaToast.success('Configuração salva.');
    } catch (err) {
      const campos = err instanceof ApiError ? err.fieldErrors() : {};
      setErros(campos);
      if (!Object.keys(campos).length) {
        bokkaToast.error(err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível salvar. Tente novamente.');
      }
    }
  };

  return (
    <form onSubmit={(e) => void salvar(e)} className="space-y-4" noValidate>
      <Input
        label="Validade padrão (dias)"
        required
        inputMode="numeric"
        value={dias}
        onChange={(e) => setDias(e.target.value)}
        error={erros.validadeDias}
        hint="A validade também pode ser alterada em cada orçamento."
        containerClassName="sm:max-w-xs"
      />
      <Textarea
        label="Observação padrão"
        value={observacao}
        maxLength={1000}
        onChange={(e) => setObservacao(e.target.value)}
        placeholder="Opcional"
        hint="Preenchida em cada novo orçamento. O texto aparece no documento entregue ao paciente."
        error={erros.observacaoPadrao}
      />
      <div className="flex justify-end">
        <Button type="submit" loading={salvarM.isPending}>
          Salvar
        </Button>
      </div>
    </form>
  );
};

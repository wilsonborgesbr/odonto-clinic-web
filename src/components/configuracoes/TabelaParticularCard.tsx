import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { camposParaItens, errosPorProcedimento, mesmaTabela, tabelaParaCampos, type CamposTabela } from '../../lib/tabelaConvenio';
import { AcoesTabelaValores } from '../convenios/AcoesTabelaValores';
import { useRecarregarTabelaParticular, useSalvarTabelaParticular, useTabelaParticular } from '../../services/tabelaParticularService';
import type { TabelaParticularDTO } from '../../types';
import { TabelaValoresConvenio } from '../convenios/TabelaValoresConvenio';
import { Button } from '../ui/Button';
import { Card, CardHeader } from '../ui/Card';
import { SkeletonTableRows } from '../ui/Skeleton';
import { bokkaToast } from '../ui/Toast';

/** Tabela de preços particular da clínica (seção 8): valor sugerido ao lançar procedimento sem convênio. */
export const TabelaParticularCard = () => {
  const tabelaQ = useTabelaParticular();
  return (
    <Card>
      <CardHeader
        title="Tabela de preços particular"
        subtitle="Valores sugeridos ao lançar procedimentos de pacientes particulares. O valor continua editável na ficha."
      />
      {tabelaQ.isLoading ? (
        <SkeletonTableRows rows={3} />
      ) : tabelaQ.isError || !tabelaQ.data ? (
        <div className="flex items-center justify-between gap-3 text-sm text-bokka-ink-2">
          Não foi possível carregar a tabela de preços particular.
          <Button size="sm" variant="secondary" onClick={() => void tabelaQ.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <Formulario key={tabelaQ.dataUpdatedAt} tabela={tabelaQ.data} />
      )}
    </Card>
  );
};

const Formulario = ({ tabela }: { tabela: TabelaParticularDTO }) => {
  const podeAlterar = useAuth().hasPermissao('TABELA_PRECOS');
  const salvarM = useSalvarTabelaParticular();
  const recarregar = useRecarregarTabelaParticular();
  const [campos, setCampos] = useState<CamposTabela>(() => tabelaParaCampos(tabela.itens));
  const [vigencia, setVigencia] = useState(tabela.tabelaVigenteDesde ?? '');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const salvar = async () => {
    setErroGeral(null);
    const { itens, erros: errosItens } = camposParaItens(campos);
    setErros(errosItens);
    if (Object.keys(errosItens).length) {
      setErroGeral('Confira os valores destacados.');
      return;
    }
    try {
      await salvarM.mutateAsync({ tabelaVigenteDesde: vigencia || null, itens });
      bokkaToast.success('Tabela de preços particular salva.');
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Alteração simultânea: mensagem do servidor e a tabela recarregada
        bokkaToast.error(err.friendlyMessage());
        void recarregar();
        return;
      }
      const fe = err instanceof ApiError ? err.fieldErrors() : {};
      const { porProcedimento, outros } = errosPorProcedimento(fe, itens);
      setErros({ ...porProcedimento, ...(fe.tabelaVigenteDesde ? { tabelaVigenteDesde: fe.tabelaVigenteDesde } : {}) });
      setErroGeral(
        outros[0] ??
          (err instanceof ApiError && !Object.keys(fe).length
            ? err.friendlyMessage()
            : Object.keys(fe).length
              ? 'Confira os valores destacados.'
              : 'Não foi possível salvar a tabela. Tente novamente.'),
      );
    }
  };

  return (
    <div className="max-w-5xl space-y-3">
      {erroGeral && (
        <div className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink">{erroGeral}</div>
      )}
      <TabelaValoresConvenio
        abertoInicial
        campos={campos}
        onCampos={setCampos}
        vigencia={vigencia}
        onVigencia={setVigencia}
        erros={erros}
        origens={[]}
        desabilitado={salvarM.isPending}
        somenteLeitura={!podeAlterar}
        titulo="Valores por procedimento"
        ajuda="Informe apenas os procedimentos com preço definido. Os demais terão o valor informado na ficha do paciente."
        acoes={
          // Depois do reajuste a consulta da tabela é recarregada e o formulário remonta com os valores novos
          <AcoesTabelaValores
            alvo={{ tipo: 'particular' }}
            itensGravados={tabela.itens}
            vigenciaAtual={tabela.tabelaVigenteDesde}
            alteradaPor={tabela.tabelaAlteradaPor}
            alteradaEm={tabela.tabelaAlteradaEm}
            pendente={!mesmaTabela(camposParaItens(campos).itens, tabela.itens) || vigencia !== (tabela.tabelaVigenteDesde ?? '')}
            onReajustado={() => undefined}
            onConflito={() => void recarregar()}
            podeAlterar={podeAlterar}
          />
        }
      />
      {podeAlterar && (
        <div className="flex justify-end">
          <Button onClick={() => void salvar()} loading={salvarM.isPending}>
            Salvar tabela
          </Button>
        </div>
      )}
    </div>
  );
};

import { Segmentado } from '../../../components/Segmentado';
import { Skeleton } from '../../../components/ui/Skeleton';
import { useDadosClinica } from '../../../services/dadosClinicaService';
import { documentoDoCadastro, identificacaoDe } from './dadosPdf';

const ROTULO = 'Identificação do estabelecimento (CPF/CNPJ)';

/** Escolha, no rascunho, de o CPF ou CNPJ do estabelecimento sair ou não no PDF. */
export const IdentificacaoDocumento = ({ exibir, onExibir }: { exibir: boolean; onExibir: (v: boolean) => void }) => {
  const q = useDadosClinica(true, { semDerrubarPagina: true });

  if (q.isLoading) {
    return (
      <div role="status" aria-label="Carregando o cadastro">
        <Skeleton className="h-20 w-full sm:max-w-sm" rounded="lg" />
      </div>
    );
  }

  const documento = q.data ? identificacaoDe(documentoDoCadastro(q.data)) : null;
  if (q.data && !documento) {
    return (
      <div>
        <p className="mb-1 text-[15px] font-semibold text-bokka-ink">{ROTULO}</p>
        <p className="text-xs text-bokka-ink-3">Não há CPF ou CNPJ no cadastro. O PDF será gerado sem essa informação.</p>
      </div>
    );
  }

  // Sem a leitura do cadastro, a escolha continua valendo; só o número deixa de ser mostrado
  const sigla = documento?.sigla ?? 'CPF ou CNPJ';
  return (
    <div>
      <Segmentado
        nome="documento-estabelecimento"
        legenda={ROTULO}
        descritoPor="documento-estabelecimento-apoio"
        className="sm:max-w-sm"
        opcoes={[
          { valor: 'exibir', rotulo: 'Exibir' },
          { valor: 'ocultar', rotulo: 'Ocultar' },
        ]}
        valor={exibir ? 'exibir' : 'ocultar'}
        onValor={(v) => onExibir(v === 'exibir')}
      />
      <p id="documento-estabelecimento-apoio" aria-live="polite" className="mt-1 text-xs text-bokka-ink-3">
        {!exibir
          ? `O PDF não mostrará o ${sigla}.`
          : documento
            ? `O PDF mostrará o ${sigla} ${documento.numero}.`
            : `O PDF mostrará o ${sigla} do cadastro.`}
      </p>
    </div>
  );
};

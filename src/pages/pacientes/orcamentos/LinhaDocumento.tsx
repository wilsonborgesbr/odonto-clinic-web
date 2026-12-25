import { useDadosClinica } from '../../../services/dadosClinicaService';
import type { Orcamento } from '../../../types';
import { documentoDoCadastro, identificacaoDe } from './dadosPdf';

/** Só informa: a escolha é feita no editor e congela no envio. */
export const LinhaDocumento = ({ orcamento: o, className }: { orcamento: Orcamento; className?: string }) => {
  const q = useDadosClinica(true, { semDerrubarPagina: true });
  // Oculto, o número não é copiado para o orçamento: a sigla vem do tipo de pessoa do cadastro
  const doCadastro = q.data ? documentoDoCadastro(q.data) : null;
  const documento = identificacaoDe(o.retrato ? o.retrato.clinicaDocumento : doCadastro);
  const sigla = documento?.sigla ?? (q.data ? (q.data.tipoPessoa === 'PF' ? 'CPF' : 'CNPJ') : 'CPF/CNPJ');
  return (
    <p className={className}>
      {sigla} do estabelecimento: {o.exibirDocumentoClinica && documento ? 'visível no PDF' : 'não aparece no PDF'}
    </p>
  );
};

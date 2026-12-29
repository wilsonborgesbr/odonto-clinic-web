import { useState } from 'react';
import { bokkaToast } from '../../../components/ui/Toast';
import { gerarEvolucaoPdf } from '../../../lib/evolucaoPdf';
import { baixarBlob, ErroCarregarGerador, slugArquivo } from '../../../lib/exportacao';
import { formatPhone } from '../../../lib/utils';
import { buscarDadosClinica } from '../../../services/dadosClinicaService';
import { traduzirErroEvolucao, useDocumentoEvolucao } from '../../../services/evolucaoService';
import { useBuscarLogoParaPdf } from '../../../services/logoClinicaService';
import { linhaDoEndereco } from '../orcamentos/dadosPdf';

/** Lê o documento no servidor, monta o PDF no navegador e baixa. O arquivo não é enviado nem guardado. */
export const useBaixarEvolucaoPdf = (pacienteId: string) => {
  const documentoM = useDocumentoEvolucao();
  const buscarLogo = useBuscarLogoParaPdf();
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  /** true quando o arquivo foi baixado. */
  const baixar = async ({ de, ate }: { de: string; ate: string }): Promise<boolean> => {
    setErro(null);
    setGerando(true);
    try {
      let documento;
      try {
        documento = await documentoM.mutateAsync({ pacienteId, de, ate });
      } catch (e) {
        const t = traduzirErroEvolucao(e);
        // Os erros de período vêm nos campos `de` e `ate`, fora do formulário de registro
        setErro(t.mensagem || Object.values(t.campos).join(' '));
        return false;
      }
      if (documento.registros.length === 0) {
        setErro('Não há registros neste período.');
        return false;
      }
      const [clinica, logo] = await Promise.all([buscarDadosClinica(), buscarLogo()]);
      const telefone = clinica.telefone ? formatPhone(clinica.telefone) : '';
      const blob = await gerarEvolucaoPdf(
        documento,
        { nome: clinica.nome, linhas: [linhaDoEndereco(clinica.endereco ?? null), telefone].filter(Boolean) },
        logo,
      );
      baixarBlob(blob, `evolucao-${slugArquivo(documento.paciente.nome) || 'paciente'}.pdf`);
      bokkaToast.success('PDF baixado.');
      return true;
    } catch (e) {
      setErro(
        e instanceof ErroCarregarGerador
          ? 'Não foi possível carregar o gerador de PDF. Verifique a conexão e tente novamente.'
          : 'Não foi possível gerar o PDF. Tente novamente.',
      );
      return false;
    } finally {
      setGerando(false);
    }
  };

  return { baixar, gerando, erro, limparErro: () => setErro(null) };
};

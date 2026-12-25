import { useState } from 'react';
import { bokkaToast } from '../../../components/ui/Toast';
import { baixarBlob, ErroCarregarGerador } from '../../../lib/exportacao';
import { gerarOrcamentoPdf, nomeArquivoOrcamento } from '../../../lib/orcamentoPdf';
import { convenioService } from '../../../services/convenioService';
import { buscarDadosClinica } from '../../../services/dadosClinicaService';
import { dentistaService } from '../../../services/dentistaService';
import { useBuscarLogoParaPdf } from '../../../services/logoClinicaService';
import { orcamentoService } from '../../../services/orcamentoService';
import { pacienteService } from '../../../services/pacienteService';
import type { Orcamento } from '../../../types';
import { modeloDoPdf, type CadastrosDoRascunho, documentoDoCadastro } from './dadosPdf';

const unicos = (ids: (string | null)[]): string[] => [...new Set(ids.filter((id): id is string => !!id))];

/** Lê o orçamento de novo, monta o PDF no navegador e baixa. Nada é enviado a servidor. */
export const useBaixarPdf = () => {
  const buscarLogo = useBuscarLogoParaPdf();
  const [gerando, setGerando] = useState<string | null>(null);

  const lerCadastros = async (o: Orcamento): Promise<CadastrosDoRascunho> => {
    // Leituras direto do serviço: uma falha aqui só avisa, sem marcar erro na consulta que a página está usando
    const [paciente, clinica] = await Promise.all([pacienteService.buscarPorId(o.pacienteId), buscarDadosClinica()]);
    // A lista atende quem tem Dentistas ou Agenda; a leitura por id é só de quem tem Dentistas
    const dentistas: CadastrosDoRascunho['dentistas'] = new Map();
    const convenios: CadastrosDoRascunho['convenios'] = new Map();
    await Promise.allSettled([
      dentistaService.listar({ tamanho: 200 }).then((pagina) => {
        for (const d of pagina.content) dentistas.set(d.id, { nome: d.nomeCompleto, cro: d.cro });
      }),
      ...unicos(o.itens.map((i) => i.convenioId)).map(async (id) => {
        const c = await convenioService.buscarPorId(id);
        if (c.nome) convenios.set(id, c.nome);
      }),
    ]);
    return {
      pacienteNome: paciente.nomeCompleto,
      clinica: {
        nome: clinica.nome,
        documento: o.exibirDocumentoClinica ? documentoDoCadastro(clinica) : null,
        telefone: clinica.telefone ?? null,
        email: clinica.emailContato ?? null,
        endereco: clinica.endereco ?? null,
      },
      dentistas,
      convenios,
    };
  };

  const baixar = async (orcamentoId: string) => {
    if (gerando) return;
    setGerando(orcamentoId);
    try {
      const o = await orcamentoService.buscar(orcamentoId);
      const rascunho = o.status === 'RASCUNHO';
      if (!rascunho && !o.retrato) throw new Error('retrato ausente');
      if (!o.itens.length) {
        bokkaToast.error('Inclua ao menos um item antes de baixar o PDF.');
        return;
      }
      const [cadastros, logo] = await Promise.all([rascunho ? lerCadastros(o) : null, buscarLogo()]);
      const modelo = modeloDoPdf(o, cadastros);
      const blob = await gerarOrcamentoPdf({ ...modelo, logo });
      baixarBlob(blob, nomeArquivoOrcamento(modelo.numero, o.versao));
      if (o.itens.some((i) => i.dentistaId && !modelo.itens[o.itens.indexOf(i)].profissional)) {
        bokkaToast.warning('PDF baixado sem o nome e o CRO de um dos profissionais. Confira o documento antes de entregar.');
      } else {
        bokkaToast.success('PDF baixado.');
      }
    } catch (err) {
      bokkaToast.error(
        err instanceof ErroCarregarGerador
          ? 'Não foi possível carregar o gerador de PDF. Verifique a conexão e tente novamente.'
          : 'Não foi possível gerar o PDF. Tente novamente.',
      );
    } finally {
      setGerando(null);
    }
  };

  return { gerando, baixar };
};

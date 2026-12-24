import { useRef, useState } from 'react';
import { ApiError } from '../../lib/api';
import { deCentavos, paraCentavos } from '../../lib/dinheiro';
import {
  explicacaoModelo,
  MENSAGEM_PERCENTUAL,
  MENSAGEM_VALOR_DIARIA,
  MENSAGEM_VALOR_FIXO,
  NOME_MODELO,
  ORDEM_MODELOS,
  lerPercentual,
  percentualParaCampo,
  regrasValem,
  resumoRemuneracao,
  textoDoErro,
  valorDiariaValido,
  valorFixoValido,
} from '../../lib/relatorioComissoes';
import { useSalvarRemuneracao } from '../../services/comissaoService';
import type { DentistaComissaoDTO, ModeloRemuneracao, TipoCalculoComissao } from '../../types';
import { GrupoOpcoes } from '../relatorios/FiltrosRelatorio';
import { NotaRelatorio } from '../relatorios/NotaRelatorio';
import { Button } from '../ui/Button';
import { CurrencyInput, Input } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { bokkaToast } from '../ui/Toast';
import { BlocoRegrasComissao } from './BlocoRegrasComissao';
import { AlertaAcao } from './PartesComissao';
import { useRegrasEditaveis } from './useRegrasEditaveis';
import { useTermoClinica } from '../../hooks/useTermoClinica';

interface RemuneracaoModalProps {
  /** null fecha o modal. */
  dentista: DentistaComissaoDTO | null;
  onClose: () => void;
}

type Erros = Partial<
  Record<'modeloRemuneracao' | 'percentualComissaoPadrao' | 'valorDiaria' | 'valorFixoPadraoCentavos', string>
>;

const TIPOS_MISTO: { valor: TipoCalculoComissao; rotulo: string }[] = [
  { valor: 'PERCENTUAL', rotulo: 'Percentual' },
  { valor: 'VALOR_FIXO', rotulo: 'Valor fixo' },
];

/** Escolha do modelo de comissão de um dentista, com só os campos do modelo escolhido (seções 25 e 34). */
export const RemuneracaoModal = ({ dentista, onClose }: RemuneracaoModalProps) => {
  const termo = useTermoClinica();
  const [modelo, setModelo] = useState<ModeloRemuneracao>(dentista?.modeloRemuneracao ?? 'NENHUM');
  const [percentual, setPercentual] = useState(() => percentualParaCampo(dentista?.percentualComissaoPadrao));
  const [diaria, setDiaria] = useState<number | undefined>(dentista?.valorDiaria ?? undefined);
  const fixoSalvo = dentista?.valorFixoPadraoCentavos;
  const [valorFixo, setValorFixo] = useState<number | undefined>(fixoSalvo == null ? undefined : deCentavos(fixoSalvo));
  // No Diária mais percentual ou valor fixo, só um dos dois vale (seção 34)
  const [tipoMisto, setTipoMisto] = useState<TipoCalculoComissao>(fixoSalvo == null ? 'PERCENTUAL' : 'VALOR_FIXO');
  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const salvar = useSalvarRemuneracao();
  const regras = useRegrasEditaveis(dentista?.regras);
  const enviando = useRef(false);
  const pendente = salvar.isPending || regras.pendente;

  const usaPercentual = modelo === 'PERCENTUAL' || (modelo === 'MISTO' && tipoMisto === 'PERCENTUAL');
  const usaValorFixo = modelo === 'VALOR_FIXO' || (modelo === 'MISTO' && tipoMisto === 'VALOR_FIXO');
  const usaDiaria = modelo === 'DIARIA' || modelo === 'MISTO';

  const confirmar = async () => {
    if (!dentista || enviando.current) return;
    const lido = lerPercentual(percentual);
    const novos: Erros = {};
    if (usaPercentual && lido.erro) novos.percentualComissaoPadrao = lido.erro;
    if (modelo === 'PERCENTUAL' && !lido.erro && lido.valor == null) novos.percentualComissaoPadrao = MENSAGEM_PERCENTUAL;
    if (usaDiaria && !valorDiariaValido(diaria)) novos.valorDiaria = MENSAGEM_VALOR_DIARIA;
    if (usaValorFixo && (modelo === 'VALOR_FIXO' || valorFixo != null) && !valorFixoValido(valorFixo)) {
      novos.valorFixoPadraoCentavos = MENSAGEM_VALOR_FIXO;
    }
    const novasRegras = regras.validar();
    setErros(novos);
    setErroGeral(null);
    if (Object.keys(novos).length || !novasRegras) return;

    enviando.current = true;
    try {
      const r = await salvar.mutateAsync({
        dentistaId: dentista.dentistaId,
        corpo: {
          modeloRemuneracao: modelo,
          percentualComissaoPadrao: usaPercentual ? lido.valor : null,
          valorDiaria: usaDiaria ? (diaria ?? null) : null,
          valorFixoPadraoCentavos: usaValorFixo && valorFixo != null ? paraCentavos(valorFixo) : null,
        },
      });
      // As regras vão num PUT próprio (seção 31), só quando mudaram
      const gravadas = await regras.gravar(dentista.dentistaId, novasRegras);
      if ('falha' in gravadas) {
        setErroGeral(gravadas.falha);
        return;
      }
      bokkaToast.success(
        `Configuração de comissão de ${r.nome} salva: ${resumoRemuneracao(r.modeloRemuneracao, r.percentualComissaoPadrao, r.valorDiaria, false, gravadas.regras, r.valorFixoPadraoCentavos ?? null)}.`,
      );
      onClose();
    } catch (e) {
      const campos = e instanceof ApiError ? e.fieldErrors() : {};
      if (Object.keys(campos).length) setErros(campos);
      else setErroGeral(textoDoErro(e, 'Não foi possível salvar a configuração de comissão do dentista.'));
    } finally {
      enviando.current = false;
    }
  };

  return (
    <Modal
      open={!!dentista}
      onClose={() => {
        if (!pendente) onClose();
      }}
      size="lg"
      title={dentista ? `Configuração de comissão: ${dentista.nome}` : 'Configuração de comissão'}
      subtitle="Aplica-se aos lançamentos ainda não fechados."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={pendente}>
            Cancelar
          </Button>
          <Button type="submit" form="form-remuneracao" loading={pendente}>
            Salvar
          </Button>
        </>
      }
    >
      <form
        id="form-remuneracao"
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void confirmar();
        }}
      >
        {erroGeral && <AlertaAcao>{erroGeral}</AlertaAcao>}
        {erros.modeloRemuneracao && <AlertaAcao>{erros.modeloRemuneracao}</AlertaAcao>}
        <GrupoOpcoes
          legenda="Modelo de comissão"
          opcoes={ORDEM_MODELOS.map((m) => ({ valor: m, rotulo: NOME_MODELO[m] }))}
          valor={modelo}
          onValor={(m) => {
            setModelo(m);
            setErros({});
          }}
          desabilitado={pendente}
        />
        <p className="text-sm text-bokka-ink-2">{explicacaoModelo(termo)[modelo]}</p>

        {modelo === 'MISTO' && (
          <GrupoOpcoes
            legenda="Comissão sobre os procedimentos"
            opcoes={TIPOS_MISTO}
            valor={tipoMisto}
            onValor={(t) => {
              setTipoMisto(t);
              setErros({});
            }}
            desabilitado={pendente}
          />
        )}

        {(usaDiaria || usaPercentual || usaValorFixo) && (
          <div className="grid gap-3 sm:grid-cols-2">
            {usaDiaria && (
              <CurrencyInput
                label="Valor da diária"
                required
                value={diaria}
                onChange={(v) => {
                  setDiaria(v);
                  setErros((x) => ({ ...x, valorDiaria: undefined }));
                }}
                hint="Meia diária: 50% deste valor."
                error={erros.valorDiaria}
              />
            )}
            {usaPercentual && (
              <Input
                label={modelo === 'MISTO' ? 'Percentual sobre os procedimentos (%)' : 'Percentual padrão (%)'}
                required={modelo === 'PERCENTUAL'}
                inputMode="decimal"
                placeholder={modelo === 'MISTO' ? 'Sem percentual' : undefined}
                value={percentual}
                onChange={(e) => {
                  setPercentual(e.target.value);
                  setErros((x) => ({ ...x, percentualComissaoPadrao: undefined }));
                }}
                hint={modelo === 'MISTO' ? 'Deixe em branco quando a diária cobrir os procedimentos.' : undefined}
                error={erros.percentualComissaoPadrao}
              />
            )}
            {usaValorFixo && (
              <CurrencyInput
                label={modelo === 'MISTO' ? 'Valor fixo por procedimento' : 'Valor fixo padrão por procedimento'}
                required={modelo === 'VALOR_FIXO'}
                value={valorFixo}
                onChange={(v) => {
                  setValorFixo(v);
                  setErros((x) => ({ ...x, valorFixoPadraoCentavos: undefined }));
                }}
                hint={
                  modelo === 'MISTO'
                    ? 'Deixe em branco quando a diária cobrir os procedimentos.'
                    : 'Aplica-se aos procedimentos sem regra própria.'
                }
                error={erros.valorFixoPadraoCentavos}
              />
            )}
          </div>
        )}

        {(regrasValem(modelo) || regras.linhas.length > 0) && (
          <BlocoRegrasComissao
            aberto={regras.aberto}
            onAberto={regras.setAberto}
            linhas={regras.linhas}
            onLinhas={regras.setLinhas}
            modelo={modelo}
            erros={regras.erros}
            desabilitado={pendente}
          />
        )}

        {modelo === 'NENHUM' && dentista?.modeloRemuneracao !== 'NENHUM' && (
          <NotaRelatorio>
            Os valores de comissão e de diária deste dentista serão removidos.
            {regras.linhas.length > 0 ? ' As regras de comissão serão mantidas, sem efeito.' : ''}
          </NotaRelatorio>
        )}
      </form>
    </Modal>
  );
};

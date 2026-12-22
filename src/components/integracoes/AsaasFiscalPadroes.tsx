import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Info, Save, ShieldAlert } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input, Textarea } from '../ui/Field';
import { Skeleton } from '../ui/Skeleton';
import { bokkaToast } from '../ui/Toast';
import { AvisoForaDoPlano } from '../AvisoForaDoPlano';
import { ApiError } from '../../lib/api';
import { ehForaDoPlano } from '../../lib/assinatura';
import { formatDateTime } from '../../lib/utils';
import { assinaturaKeys } from '../../services/assinaturaService';
import { useSalvarPadroesFiscais, useServicosMunicipais } from '../../services/notaFiscalAsaasService';
import type { PadroesFiscaisDTO, PadroesFiscaisPayload, ServicoMunicipalDTO } from '../../types';
import { BuscaServicoMunicipal } from './BuscaServicoMunicipal';

const DESCRICAO_PADRAO = 'Prestação de serviços odontológicos';
const MAX_DESCRICAO = 500;

type CampoAliquota = 'iss' | 'pis' | 'cofins' | 'csll' | 'inss' | 'ir';

const ALIQUOTAS: { campo: CampoAliquota; rotulo: string }[] = [
  { campo: 'iss', rotulo: 'ISS' },
  { campo: 'pis', rotulo: 'PIS' },
  { campo: 'cofins', rotulo: 'COFINS' },
  { campo: 'csll', rotulo: 'CSLL' },
  { campo: 'inss', rotulo: 'INSS' },
  { campo: 'ir', rotulo: 'IR' },
];

/** Serviço da lista da prefeitura (id) ou informado à mão no Portal Nacional (código), nunca os dois. */
interface Servico {
  id: string | null;
  codigo: string | null;
  nome: string;
}

const percentual = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 });

const paraTexto = (n: number | null | undefined) => (n == null ? '' : percentual.format(n).replace(/\./g, ''));

/** "2,5" ou "2.5" viram 2.5; vazio vira null; formato inválido vira NaN. */
const paraNumero = (texto: string): number | null => {
  const t = texto.trim();
  if (!t) return null;
  if (!/^\d{1,3}([.,]\d{1,4})?$/.test(t)) return Number.NaN;
  return Number(t.replace(',', '.'));
};

interface AsaasFiscalPadroesProps {
  padroes: PadroesFiscaisDTO | null;
  /** Orientação do Asaas sobre o código de serviço do município. */
  ajudaCodigoServico: string | null;
}

/**
 * Padrões de emissão da NFS-e: serviço municipal, alíquotas e descrição. Gravar não chama o Asaas. A descrição vai para
 * a prefeitura: o backend recusa procedimento, dente, face, diagnóstico e números de documento, e o erro aparece no
 * campo.
 */
export const AsaasFiscalPadroes = ({ padroes, ajudaCodigoServico }: AsaasFiscalPadroesProps) => {
  const qc = useQueryClient();
  const salvarM = useSalvarPadroesFiscais();
  const enviandoRef = useRef(false);

  const [servico, setServico] = useState<Servico | null>(() =>
    padroes && (padroes.servicoMunicipalId || padroes.servicoMunicipalCodigo)
      ? {
          id: padroes.servicoMunicipalId,
          codigo: padroes.servicoMunicipalCodigo,
          nome: padroes.servicoMunicipalNome ?? '',
        }
      : null,
  );
  const [codigoManual, setCodigoManual] = useState(padroes?.servicoMunicipalCodigo ?? '');
  const [nomeManual, setNomeManual] = useState(padroes?.servicoMunicipalNome ?? '');
  const [aliquotas, setAliquotas] = useState<Record<CampoAliquota, string>>(() => ({
    iss: paraTexto(padroes?.iss),
    pis: paraTexto(padroes?.pis),
    cofins: paraTexto(padroes?.cofins),
    csll: paraTexto(padroes?.csll),
    inss: paraTexto(padroes?.inss),
    ir: paraTexto(padroes?.ir),
  }));
  const [reterIss, setReterIss] = useState(padroes?.reterIss ?? false);
  const [descricao, setDescricao] = useState(padroes?.descricaoPadrao ?? DESCRICAO_PADRAO);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [foraDoPlano, setForaDoPlano] = useState<string | null>(null);

  // Busca na lista da prefeitura: a primeira resposta também diz se a lista existe (Portal Nacional não tem)
  const [trocando, setTrocando] = useState(false);
  const [busca, setBusca] = useState('');
  const [buscaAtiva, setBuscaAtiva] = useState('');
  const [pagina, setPagina] = useState(0);
  useEffect(() => {
    const t = window.setTimeout(() => {
      setBuscaAtiva(busca.trim());
      setPagina(0);
    }, 400);
    return () => window.clearTimeout(t);
  }, [busca]);
  const servicosQ = useServicosMunicipais(buscaAtiva, pagina, true);
  const manual = servicosQ.data?.listaDisponivel === false;
  const escolhendo = !manual && (trocando || !servico);

  const escolher = (s: ServicoMunicipalDTO) => {
    setServico({ id: s.id, codigo: null, nome: s.descricao });
    setTrocando(false);
    setErros((atual) => Object.fromEntries(Object.entries(atual).filter(([k]) => !k.startsWith('servicoMunicipal'))));
  };

  const validar = (): { payload: PadroesFiscaisPayload | null; erros: Record<string, string> } => {
    const e: Record<string, string> = {};
    let id: string | null = null;
    let codigo: string | null = null;
    let nome = '';
    if (manual) {
      codigo = codigoManual.trim() || null;
      nome = nomeManual.trim();
      if (!codigo) e.servicoMunicipalCodigo = 'Informe o código do serviço municipal.';
      else if (!/^[A-Za-z0-9./-]{1,30}$/.test(codigo))
        e.servicoMunicipalCodigo = 'Use até 30 caracteres: letras, números, ponto, barra e hífen.';
      if (!nome) e.servicoMunicipalNome = 'Informe o nome do serviço municipal.';
    } else if (!servico) {
      e.servicoMunicipalId = 'Escolha o serviço municipal da lista.';
    } else {
      id = servico.id;
      codigo = servico.id ? null : servico.codigo;
      nome = servico.nome.trim();
      if (!nome) e.servicoMunicipalNome = 'Informe o nome do serviço municipal.';
    }

    const valores = {} as Record<CampoAliquota, number>;
    for (const { campo, rotulo } of ALIQUOTAS) {
      const n = paraNumero(aliquotas[campo]);
      if (campo === 'iss' && n === null) {
        e.iss = 'Informe a alíquota de ISS.';
      } else if (n !== null && (Number.isNaN(n) || n > (campo === 'iss' ? 5 : 100))) {
        e[campo] =
          campo === 'iss'
            ? 'A alíquota de ISS deve ficar entre 0% e 5%, com até 4 casas decimais.'
            : `A alíquota de ${rotulo} deve ficar entre 0% e 100%, com até 4 casas decimais.`;
      }
      valores[campo] = n ?? 0;
    }
    if (descricao.length > MAX_DESCRICAO) {
      e.descricaoPadrao = `A descrição pode ter no máximo ${MAX_DESCRICAO} caracteres.`;
    }
    if (Object.keys(e).length > 0) return { payload: null, erros: e };
    return {
      payload: {
        servicoMunicipalId: id,
        servicoMunicipalCodigo: codigo,
        servicoMunicipalNome: nome,
        ...valores,
        reterIss,
        descricaoPadrao: descricao.trim(),
      },
      erros: {},
    };
  };

  const salvar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (salvarM.isPending || enviandoRef.current) return;
    setErroGeral(null);
    const { payload, erros: e } = validar();
    setErros(e);
    if (!payload) return;
    enviandoRef.current = true;
    try {
      await salvarM.mutateAsync(payload);
      bokkaToast.success('Padrões de emissão salvos.');
    } catch (err) {
      if (ehForaDoPlano(err)) {
        setForaDoPlano(err.friendlyMessage());
        void qc.invalidateQueries({ queryKey: assinaturaKeys.resumo() });
        return;
      }
      const campos = err instanceof ApiError ? err.fieldErrors() : {};
      if (Object.keys(campos).length > 0) {
        setErros(campos);
        // Campo que este formulário não mostra (ex.: reterIss): a mensagem vai para o alerta geral
        const semLugar = Object.entries(campos).filter(([k]) => !CAMPOS_DO_FORM.has(k));
        if (semLugar.length > 0) setErroGeral(semLugar.map(([, v]) => v).join(' '));
        return;
      }
      setErroGeral(
        err instanceof ApiError && err.tempoEsgotado
          ? 'O servidor demorou para responder. Confira em instantes se os padrões foram salvos.'
          : err instanceof ApiError
            ? err.friendlyMessage()
            : 'Não foi possível salvar os padrões. Tente novamente.',
      );
    } finally {
      enviandoRef.current = false;
    }
  };

  if (foraDoPlano) return <AvisoForaDoPlano compacto mensagem={foraDoPlano} />;

  const erroServico = erros.servicoMunicipalId ?? (manual ? undefined : erros.servicoMunicipalCodigo);

  return (
    <form
      onSubmit={(e) => void salvar(e)}
      noValidate
      aria-labelledby="padroes-fiscais-titulo"
      className="rounded-xl border border-bokka-border p-4 space-y-5"
    >
      <div>
        <h3 id="padroes-fiscais-titulo" className="font-semibold text-bokka-ink">
          Padrões de emissão
        </h3>
        <p className="text-xs text-bokka-ink-3 mt-1 text-pretty">
          Valores usados em todas as notas emitidas pelo Bokka. Confira as alíquotas com o contador responsável.
        </p>
      </div>

      {/* ============ Serviço municipal ============ */}
      <fieldset className="space-y-2 min-w-0">
        <legend className="text-sm font-medium text-bokka-ink-2 mb-1.5">
          Serviço municipal<span className="text-bokka-danger-ink ml-0.5">*</span>
        </legend>

        {manual ? (
          <div className="space-y-3">
            {servicosQ.data?.orientacao && (
              <p className="rounded-lg border border-bokka-info/30 bg-bokka-info-soft text-bokka-info-ink px-3 py-2 flex gap-2 leading-relaxed">
                <Info className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="text-pretty">{servicosQ.data.orientacao}</span>
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] gap-3">
              <Input
                label="Código do serviço"
                value={codigoManual}
                onChange={(e) => setCodigoManual(e.target.value)}
                error={erros.servicoMunicipalCodigo}
                maxLength={30}
                autoComplete="off"
                spellCheck={false}
                required
              />
              <Input
                label="Nome do serviço"
                value={nomeManual}
                onChange={(e) => setNomeManual(e.target.value)}
                error={erros.servicoMunicipalNome}
                maxLength={300}
                autoComplete="off"
                required
              />
            </div>
            {ajudaCodigoServico && <p className="text-xs text-bokka-ink-3 text-pretty">{ajudaCodigoServico}</p>}
          </div>
        ) : escolhendo && servicosQ.isLoading ? (
          // Sem serviço escolhido ainda: o esqueleto só aparece aqui; o serviço salvo fica na tela enquanto a lista chega
          <div className="space-y-2" aria-busy="true" aria-label="Carregando os serviços da prefeitura">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" rounded="xl" />
          </div>
        ) : escolhendo ? (
          <BuscaServicoMunicipal
            busca={busca}
            onBusca={setBusca}
            pagina={pagina}
            onPagina={setPagina}
            servicosQ={servicosQ}
            onEscolher={escolher}
            erro={erroServico}
            onCancelar={servico ? () => setTrocando(false) : undefined}
          />
        ) : servico ? (
          <div className="rounded-lg border border-bokka-border bg-bokka-surface-2 px-3 py-2.5 flex items-center gap-3 flex-wrap">
            <p className="flex-1 min-w-48 text-bokka-ink text-pretty break-words">
              {servico.codigo && !servico.id && <span className="text-bokka-ink-3">Código {servico.codigo}: </span>}
              {servico.nome}
            </p>
            <Button type="button" size="sm" variant="secondary" onClick={() => setTrocando(true)}>
              Trocar serviço
            </Button>
          </div>
        ) : null}
        {!manual && !escolhendo && (erroServico || erros.servicoMunicipalNome) && (
          <p role="alert" className="text-xs text-bokka-danger-ink font-medium">
            {[erroServico, erros.servicoMunicipalNome].filter(Boolean).join(' ')}
          </p>
        )}
      </fieldset>

      {/* ============ Alíquotas ============ */}
      <fieldset className="min-w-0">
        <legend className="text-sm font-medium text-bokka-ink-2 mb-1.5">Alíquotas (%)</legend>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {ALIQUOTAS.map(({ campo, rotulo }) => (
            <Input
              key={campo}
              label={rotulo}
              value={aliquotas[campo]}
              onChange={(e) => setAliquotas((a) => ({ ...a, [campo]: e.target.value }))}
              error={erros[campo]}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              trailingIcon={<span className="text-sm">%</span>}
              required={campo === 'iss'}
            />
          ))}
        </div>
        <p className="text-xs text-bokka-ink-3 mt-2 text-pretty">
          O ISS pode ser de até 5%. Os demais campos vazios são enviados como zero.
        </p>
      </fieldset>

      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={reterIss}
          onChange={(e) => setReterIss(e.target.checked)}
          className="mt-0.5 w-4 h-4 shrink-0 accent-bokka-primary cursor-pointer"
        />
        <span>
          <span className="font-medium text-bokka-ink">ISS retido pelo tomador do serviço</span>
          <span className="block text-xs text-bokka-ink-3 mt-0.5 text-pretty">
            Em atendimentos a pessoas físicas, o ISS normalmente não é retido.
          </span>
        </span>
      </label>

      {/* ============ Descrição ============ */}
      <div className="space-y-2">
        <Textarea
          label="Descrição padrão da nota"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          error={erros.descricaoPadrao}
          placeholder={DESCRICAO_PADRAO}
          maxLength={MAX_DESCRICAO}
          rows={3}
        />
        <div className="flex items-start justify-between gap-3">
          <p className="flex gap-2 text-xs text-bokka-warning-ink leading-relaxed">
            <ShieldAlert className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="text-pretty">
              Não inclua dados clínicos, como procedimento, dente, face ou diagnóstico, nem números de documento. A
              nota é enviada à prefeitura e não deve conter informações de saúde do paciente.
            </span>
          </p>
          <span className="text-xs text-bokka-ink-3 tabular-nums shrink-0">
            {descricao.length}/{MAX_DESCRICAO}
          </span>
        </div>
      </div>

      {erroGeral && (
        <p role="alert" className="text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2 text-pretty">
          {erroGeral}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button type="submit" loading={salvarM.isPending} icon={<Save className="w-4 h-4" aria-hidden="true" />}>
          Salvar padrões
        </Button>
        {padroes?.atualizadoEm && (
          <p className="text-xs text-bokka-ink-3">
            Última alteração{padroes.atualizadoPorNome ? ` por ${padroes.atualizadoPorNome}` : ''} em{' '}
            {formatDateTime(padroes.atualizadoEm)}.
          </p>
        )}
      </div>
    </form>
  );
};

const CAMPOS_DO_FORM = new Set([
  'servicoMunicipalId',
  'servicoMunicipalCodigo',
  'servicoMunicipalNome',
  'iss',
  'pis',
  'cofins',
  'csll',
  'inss',
  'ir',
  'descricaoPadrao',
]);

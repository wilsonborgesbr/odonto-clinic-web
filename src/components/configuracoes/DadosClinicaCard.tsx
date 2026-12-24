import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import { ehConsultorio, frasesDoTermo } from '../../lib/termoClinica';
import { LogoClinicaPainel } from './LogoClinicaPainel';
import { applyApiError } from '../../lib/formErrors';
import { coletarErros, omitirVazios, validateCep, validateCnpj, validateCpf, validateEmail, validatePhone } from '../../lib/utils';
import { useDadosClinica, useSalvarDadosClinica, type DadosClinica, type DenominacaoClinica, type TipoPessoaClinica } from '../../services/dadosClinicaService';
import type { Endereco } from '../../types';
import { GrupoOpcoes } from '../relatorios/FiltrosRelatorio';
import { Button } from '../ui/Button';
import { Card, CardHeader } from '../ui/Card';
import { CnpjInput, CpfInput, EmailInput, Input, PhoneInput } from '../ui/Field';
import { CampoCep } from '../endereco/CampoCep';
import { SkeletonTableRows } from '../ui/Skeleton';
import { bokkaToast } from '../ui/Toast';

const CAMPOS_API = [
  'tipoPessoa', 'denominacao', 'nome', 'razaoSocial', 'cnpj', 'cpf', 'telefone', 'emailContato',
  'endereco.cep', 'endereco.logradouro', 'endereco.numero', 'endereco.complemento', 'endereco.bairro', 'endereco.cidade', 'endereco.estado',
] as const;

const TIPOS: { valor: TipoPessoaClinica; rotulo: string }[] = [
  { valor: 'PJ', rotulo: 'Pessoa jurídica' },
  { valor: 'PF', rotulo: 'Pessoa física' },
];

const DENOMINACOES: { valor: DenominacaoClinica; rotulo: string }[] = [
  { valor: 'CLINICA', rotulo: 'Clínica' },
  { valor: 'CONSULTORIO', rotulo: 'Consultório' },
];

/**
 * Dados cadastrais e logotipo. Pessoa física é sempre consultório; pessoa jurídica escolhe entre clínica e consultório
 * (campo `denominacao`), e o termo escolhido vale nos textos do sistema. Só proprietário ou sócio.
 */
export const DadosClinicaCard = () => {
  const dadosQ = useDadosClinica();
  const { doTermo } = useTermoClinica();
  return (
    <Card>
      <CardHeader title={`Dados ${doTermo}`} subtitle={`Identificação, logotipo dos relatórios em PDF e contato ${doTermo}.`} />
      {dadosQ.isLoading ? (
        <SkeletonTableRows rows={3} />
      ) : dadosQ.isError || !dadosQ.data ? (
        <div className="flex items-center justify-between gap-3 text-sm text-bokka-ink-2">
          Não foi possível carregar os dados {doTermo}.
          <Button size="sm" variant="secondary" onClick={() => void dadosQ.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <Formulario key={dadosQ.dataUpdatedAt} inicial={dadosQ.data} />
      )}
    </Card>
  );
};

const Formulario = ({ inicial }: { inicial: DadosClinica }) => {
  const { atualizarNomeClinica } = useAuth();
  const salvarM = useSalvarDadosClinica();
  const [v, setV] = useState<DadosClinica>(inicial);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const pf = v.tipoPessoa === 'PF';
  // Os textos do formulário seguem a escolha da tela, antes de salvar; o resto do sistema muda ao salvar
  const t = frasesDoTermo(ehConsultorio(v));
  // De PF para PJ: volta à escolha gravada se o cadastro já era PJ (troca desfeita antes de salvar); se era PF, começa
  // em Clínica (em PF o servidor manda CONSULTORIO e apaga a escolha gravada)
  const denominacaoAoVoltarPj: DenominacaoClinica = inicial.tipoPessoa === 'PJ' ? (inicial.denominacao ?? 'CLINICA') : 'CLINICA';
  const mudarTipo = (tipo: TipoPessoaClinica) => {
    setV((a) => ({ ...a, tipoPessoa: tipo, denominacao: tipo === 'PJ' && a.tipoPessoa === 'PF' ? denominacaoAoVoltarPj : a.denominacao }));
    limparErro('tipoPessoa');
  };

  // Editar um campo tira o erro dele até o próximo envio
  const limparErro = (campo: string) =>
    setErros((a) => {
      if (!(campo in a)) return a;
      const { [campo]: _removido, ...resto } = a;
      void _removido;
      return resto;
    });
  const set = <K extends keyof DadosClinica>(k: K, valor: DadosClinica[K]) => {
    setV((a) => ({ ...a, [k]: valor }));
    limparErro(k);
  };
  const refNumero = useRef<HTMLInputElement>(null);
  const setEnd = (k: keyof Endereco, valor: string) => {
    setV((a) => ({ ...a, endereco: { ...(a.endereco ?? {}), [k]: valor } }));
    limparErro(`endereco.${k}`);
  };

  // O botão Salvar fica no fim do formulário, longe de alguns campos: o primeiro erro também vai num toast
  const avisarCampos = (novos: Record<string, string>): boolean => {
    setErros(novos);
    const primeiro = Object.values(novos)[0];
    if (primeiro) bokkaToast.error(`Não foi possível salvar. ${primeiro}`);
    return Boolean(primeiro);
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setErroGeral(null);
    const novos = coletarErros({
      nome: v.nome.trim() ? undefined : `Informe o nome ${t.doTermo}.`,
      cnpj: pf ? undefined : validateCnpj(v.cnpj),
      cpf: pf ? validateCpf(v.cpf) : undefined,
      telefone: validatePhone(v.telefone ?? undefined, { variant: 'servico' }),
      emailContato: validateEmail(v.emailContato ?? undefined),
      'endereco.cep': validateCep(v.endereco?.cep),
    });
    if (avisarCampos(novos)) return;
    // PF não guarda CNPJ, razão social nem a escolha do termo; PJ não guarda CPF
    const corpo: DadosClinica = pf
      ? { ...v, cnpj: null, razaoSocial: null, denominacao: null }
      : { ...v, cpf: null, denominacao: v.denominacao ?? 'CLINICA' };
    try {
      const salvo = await salvarM.mutateAsync(omitirVazios(corpo));
      atualizarNomeClinica(salvo.nome);
      bokkaToast.success(`Dados ${frasesDoTermo(ehConsultorio(salvo)).doTermo} salvos.`);
    } catch (err) {
      applyApiError(err, { campos: CAMPOS_API, setErrors: avisarCampos, setGlobalError: setErroGeral });
    }
  };

  const end = v.endereco ?? {};
  return (
    <form onSubmit={(e) => void salvar(e)} className="max-w-5xl space-y-4" noValidate>
      {erroGeral && (
        <div role="alert" className="rounded-md border border-bokka-danger/20 bg-bokka-danger-soft px-3 py-2 text-sm text-bokka-danger-ink">
          {erroGeral}
        </div>
      )}
      {/* Cada grupo num bloco: o m-0 do fieldset anularia o espaçamento do formulário */}
      <div>
        <GrupoOpcoes legenda="Tipo de cadastro" opcoes={TIPOS} valor={v.tipoPessoa} onValor={mudarTipo} desabilitado={salvarM.isPending} />
        {erros.tipoPessoa && <p className="mt-1 text-xs font-medium text-bokka-danger-ink">{erros.tipoPessoa}</p>}
      </div>
      {!pf && (
        <div>
          <GrupoOpcoes
            legenda="Tipo de estabelecimento"
            opcoes={DENOMINACOES}
            valor={v.denominacao ?? 'CLINICA'}
            onValor={(d) => set('denominacao', d)}
            desabilitado={salvarM.isPending}
          />
          {erros.denominacao && <p className="mt-1 text-xs font-medium text-bokka-danger-ink">{erros.denominacao}</p>}
        </div>
      )}
      <LogoClinicaPainel />
      {/* Fileiras de 6 colunas: PJ = Nome 6 | Razão 4 + CNPJ 2 | Telefone 3 + E-mail 3;
          PF = Nome 6 | CPF 3 + Telefone 3 | E-mail 6; endereço = CEP 2 + Logradouro 4 |
          Número 1 + Complemento 2 + Bairro 3 | Cidade 4 + UF 2.
          O código da clínica fica só no backend. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
        <Input
          label={`Nome ${t.doTermo}`}
          required
          maxLength={120}
          value={v.nome}
          onChange={(e) => set('nome', e.target.value)}
          error={erros.nome}
          containerClassName="sm:col-span-6"
        />
        {pf ? (
          <CpfInput label="CPF" value={v.cpf ?? ''} onChange={(x) => set('cpf', x)} error={erros.cpf} containerClassName="sm:col-span-3" />
        ) : (
          <>
            <Input
              label="Razão social"
              maxLength={150}
              value={v.razaoSocial ?? ''}
              onChange={(e) => set('razaoSocial', e.target.value)}
              error={erros.razaoSocial}
              containerClassName="sm:col-span-4"
            />
            <CnpjInput label="CNPJ" value={v.cnpj ?? ''} onChange={(x) => set('cnpj', x)} error={erros.cnpj} containerClassName="sm:col-span-2" />
          </>
        )}
        <PhoneInput label="Telefone" value={v.telefone ?? ''} onChange={(x) => set('telefone', x)} error={erros.telefone} containerClassName="sm:col-span-3" />
        <EmailInput
          label="E-mail de contato"
          value={v.emailContato ?? ''}
          onChange={(x) => set('emailContato', x)}
          error={erros.emailContato}
          containerClassName={pf ? 'sm:col-span-6' : 'sm:col-span-3'}
        />
        <CampoCep
          value={end.cep ?? ''}
          onChange={(x) => setEnd('cep', x)}
          endereco={end}
          aoPreencher={setEnd}
          refNumero={refNumero}
          error={erros['endereco.cep']}
          containerClassName="sm:col-span-2"
        />
        <Input label="Logradouro" value={end.logradouro ?? ''} onChange={(e) => setEnd('logradouro', e.target.value)} error={erros['endereco.logradouro']} containerClassName="sm:col-span-4" />
        <Input ref={refNumero} label="Número" value={end.numero ?? ''} onChange={(e) => setEnd('numero', e.target.value)} error={erros['endereco.numero']} containerClassName="sm:col-span-1" />
        <Input label="Complemento" value={end.complemento ?? ''} onChange={(e) => setEnd('complemento', e.target.value)} error={erros['endereco.complemento']} containerClassName="sm:col-span-2" />
        <Input label="Bairro" value={end.bairro ?? ''} onChange={(e) => setEnd('bairro', e.target.value)} error={erros['endereco.bairro']} containerClassName="sm:col-span-3" />
        <Input label="Cidade" value={end.cidade ?? ''} onChange={(e) => setEnd('cidade', e.target.value)} error={erros['endereco.cidade']} containerClassName="sm:col-span-4" />
        <Input
          label="UF"
          maxLength={2}
          value={end.estado ?? ''}
          onChange={(e) => setEnd('estado', e.target.value.toUpperCase())}
          error={erros['endereco.estado']}
          containerClassName="sm:col-span-2"
        />
      </div>
      <div className="flex justify-end">
        <Button type="submit" loading={salvarM.isPending}>
          Salvar dados {t.doTermo}
        </Button>
      </div>
    </form>
  );
};

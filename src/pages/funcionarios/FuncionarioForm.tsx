import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { CpfInput, EmailInput, Input, PhoneInput, Select } from '../../components/ui/Field';
import { CampoFotoCadastro } from '../../components/fotos/CampoFotoCadastro';
import { useFotoPendente } from '../../hooks/useFotoPendente';
import { applyApiError } from '../../lib/formErrors';
import {
  coletarErros,
  omitirVazios,
  validateCep,
  validateCpf,
  validateEmail,
  validatePhone,
} from '../../lib/utils';
import { opcoesCargoFuncionario } from '../../lib/cargoLabels';
import type { Funcionario, SexoEnum, CargoFuncionarioEnum } from '../../types';
import { CampoCep } from '../../components/endereco/CampoCep';

interface FuncionarioFormProps {
  initial: Funcionario | null;
  /** Cadastro já gravado: permite trocar ou remover a foto (gravada no servidor ao salvar). */
  fotoId?: string | null;
  /** Cadastro novo devolve o gravado (com id) para a foto ser enviada em seguida. */
  onSubmit: (funcionario: Funcionario) => Promise<Funcionario | void>;
  onCancel: () => void;
}

// Campos do formulário que exibem erro do backend (as demais chaves vão para o aviso geral)
const CAMPOS_API = ['nomeCompleto', 'cpf', 'sexo', 'cargo', 'email', 'telefoneCelular', 'endereco.cep'] as const;

const emptyFuncionario: Funcionario = {
  nomeCompleto: '',
  cpf: '',
  cargo: 'RECEPCIONISTA' as CargoFuncionarioEnum,
  email: '',
  telefoneCelular: '',
  sexo: 'FEMININO' as SexoEnum,
  endereco: {
    cep: '',
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    estado: '',
  },
};

const sexoOptions = [
  { value: 'FEMININO', label: 'Feminino' },
  { value: 'MASCULINO', label: 'Masculino' },
  { value: 'OUTRO', label: 'Outro' },
];

export const FuncionarioForm = ({ initial, fotoId, onSubmit, onCancel }: FuncionarioFormProps) => {
  const [values, setValues] = useState<Funcionario>(() => initial ?? emptyFuncionario);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const foto = useFotoPendente('funcionario', fotoId, initial?.fotoAtualizadaEm);

  const set = <K extends keyof Funcionario>(k: K, v: Funcionario[K]) =>
    setValues((prev) => ({ ...prev, [k]: v }));

  const refNumero = useRef<HTMLInputElement>(null);

  const setEnd = (k: keyof NonNullable<Funcionario['endereco']>, v: string) =>
    setValues((prev) => ({
      ...prev,
      endereco: { ...(prev.endereco ?? {}), [k]: v },
    }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGlobalError(null);

    const errosCliente = coletarErros({
      cpf: validateCpf(values.cpf, { required: true }),
      email: validateEmail(values.email),
      telefoneCelular: validatePhone(values.telefoneCelular, { variant: 'celular' }),
      'endereco.cep': validateCep(values.endereco?.cep),
    });
    setErrors(errosCliente);
    if (Object.keys(errosCliente).length) return;

    setSubmitting(true);
    try {
      if (fotoId) {
        // Edição: foto primeiro (o botão segue em carregamento); o modal fecha só depois de salvar os dados
        if (!(await foto.gravar())) return;
        await onSubmit(omitirVazios(values));
      } else {
        // Cadastro novo: dados primeiro (a rota da foto precisa do id); falha na foto avisa e mantém o cadastro
        const criado = await onSubmit(omitirVazios(values));
        if (criado?.id) await foto.gravar(criado.id);
      }
    } catch (err) {
      applyApiError(err, {
        campos: CAMPOS_API,
        setErrors,
        setGlobalError,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {globalError && (
        <div className="text-sm text-bokka-danger-ink bg-bokka-danger-soft border border-bokka-danger/20 rounded-md px-3 py-2">
          {globalError}
        </div>
      )}

      <CampoFotoCadastro foto={foto} nome={values.nomeCompleto} />

      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">Identificação</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Nome completo"
            required
            value={values.nomeCompleto}
            onChange={(e) => set('nomeCompleto', e.target.value)}
            error={errors.nomeCompleto}
            containerClassName="sm:col-span-2"
          />
          <CpfInput
            label="CPF"
            required
            value={values.cpf}
            onChange={(v) => set('cpf', v)}
            error={errors.cpf}
          />
          <Select
            label="Sexo"
            required
            value={values.sexo}
            onChange={(e) => set('sexo', e.target.value as SexoEnum)}
            options={sexoOptions}
            error={errors.sexo}
          />
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">Cargo</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Cargo"
            required
            value={values.cargo}
            onChange={(e) => set('cargo', e.target.value as CargoFuncionarioEnum)}
            options={opcoesCargoFuncionario}
            error={errors.cargo}
          />
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">Contato</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <EmailInput
            label="E-mail"
            value={values.email ?? ''}
            onChange={(v) => set('email', v)}
            error={errors.email}
          />
          <PhoneInput
            label="Celular"
            variant="celular"
            value={values.telefoneCelular ?? ''}
            onChange={(v) => set('telefoneCelular', v)}
            error={errors.telefoneCelular}
          />
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-bokka-ink mb-3">Endereço</h3>
        <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
          <CampoCep
            value={values.endereco?.cep ?? ''}
            onChange={(v) => setEnd('cep', v)}
            endereco={values.endereco}
            aoPreencher={setEnd}
            refNumero={refNumero}
            error={errors['endereco.cep']}
            containerClassName="sm:col-span-2"
          />
          <Input
            label="Logradouro"
            value={values.endereco?.logradouro ?? ''}
            onChange={(e) => setEnd('logradouro', e.target.value)}
            containerClassName="sm:col-span-4"
          />
          <Input
            ref={refNumero}
            label="Número"
            value={values.endereco?.numero ?? ''}
            onChange={(e) => setEnd('numero', e.target.value)}
            containerClassName="sm:col-span-1"
          />
          <Input
            label="Complemento"
            value={values.endereco?.complemento ?? ''}
            onChange={(e) => setEnd('complemento', e.target.value)}
            containerClassName="sm:col-span-2"
          />
          <Input
            label="Bairro"
            value={values.endereco?.bairro ?? ''}
            onChange={(e) => setEnd('bairro', e.target.value)}
            containerClassName="sm:col-span-3"
          />
          <Input
            label="Cidade"
            value={values.endereco?.cidade ?? ''}
            onChange={(e) => setEnd('cidade', e.target.value)}
            containerClassName="sm:col-span-4"
          />
          <Input
            label="UF"
            maxLength={2}
            value={values.endereco?.estado ?? ''}
            onChange={(e) => setEnd('estado', e.target.value.toUpperCase())}
            containerClassName="sm:col-span-2"
          />
        </div>
      </section>

      <div className="flex justify-end gap-3 border-t border-bokka-border -mx-6 px-6 pt-4 max-sm:sticky max-sm:bottom-0 max-sm:-mb-6 max-sm:pb-4 max-sm:bg-bokka-surface max-sm:z-10">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={submitting}>
          {initial?.id ? 'Salvar alterações' : 'Cadastrar funcionário'}
        </Button>
      </div>
    </form>
  );
};

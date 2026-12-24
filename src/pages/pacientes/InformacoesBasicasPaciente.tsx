import type { ReactNode } from 'react';
import {
  Briefcase,
  Cake,
  Heart,
  IdCard,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  PhoneCall,
  ShieldCheck,
  Smartphone,
  User as UserIcon,
  UserRound,
} from 'lucide-react';
import { calcularIdade, formatCpf, formatNascimento, formatPhone, NAO_INFORMADO } from '../../lib/utils';
import { COMO_CONHECEU_LABEL, ESTADO_CIVIL_LABEL } from '../../lib/pacienteLabels';
import { ResponsavelValor } from './ResponsavelValor';
import type { Paciente } from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';

interface InformacoesBasicasPacienteProps {
  paciente: Paciente;
  /** Nome do convênio, quando o paciente é de convênio ou misto e o convênio já carregou. */
  convenioNome?: string;
}

const icone = (Icone: typeof Mail) => <Icone className="w-4 h-4" strokeWidth={1.75} />;

/**
 * Lista do card "Informações básicas", a mesma na ficha completa e na visualização rápida.
 * Ordem dos sistemas brasileiros, do mais importante ao menos: CPF, nascimento, telefones, e-mail,
 * convênio, sexo, estado civil, profissão, origem, endereço, responsável e contato de emergência.
 */
export const InformacoesBasicasPaciente = ({ paciente, convenioNome }: InformacoesBasicasPacienteProps) => {
  const termo = useTermoClinica();
  const idade = calcularIdade(paciente.dataNascimento);
  const menorDeIdade = idade !== null && idade < 18;
  const temResponsavel = Boolean(paciente.responsavelNome || paciente.responsavelCpf);
  const temConvenio = (paciente.tipoPaciente === 'CONVENIO' || paciente.tipoPaciente === 'MISTO') && Boolean(convenioNome);
  const temEmergencia = Boolean(paciente.nomeContatoEmergencia || paciente.telefoneEmergencia);

  const e = paciente.endereco;
  const enderecoLinha = e ? [e.logradouro, e.numero, e.complemento].filter(Boolean).join(', ') : '';
  const enderecoLinha2 = e ? [e.bairro, e.cidade, e.estado].filter(Boolean).join(' · ') : '';

  return (
    <ul className="space-y-4">
      <Linha icon={icone(IdCard)} label="CPF" value={<span className="tabular-nums">{formatCpf(paciente.cpf)}</span>} />
      <Linha icon={icone(Cake)} label="Nascimento" value={formatNascimento(paciente.dataNascimento, idade)} />
      <Linha icon={icone(Smartphone)} label="Celular" value={formatPhone(paciente.telefoneCelular)} />
      {paciente.telefoneFixo && (
        <Linha icon={icone(Phone)} label="Telefone fixo" value={formatPhone(paciente.telefoneFixo)} />
      )}
      <Linha icon={icone(Mail)} label="E-mail" value={paciente.email || NAO_INFORMADO} />
      {temConvenio && <Linha icon={icone(ShieldCheck)} label="Convênio" value={convenioNome} />}
      <Linha
        icon={icone(UserIcon)}
        label="Sexo"
        value={paciente.sexo === 'FEMININO' ? 'Feminino' : paciente.sexo === 'MASCULINO' ? 'Masculino' : 'Outro'}
      />
      <Linha
        icon={icone(Heart)}
        label="Estado civil"
        value={paciente.estadoCivil ? ESTADO_CIVIL_LABEL[paciente.estadoCivil] : NAO_INFORMADO}
      />
      <Linha icon={icone(Briefcase)} label="Profissão" value={paciente.profissao || NAO_INFORMADO} />
      {paciente.comoConheceu && (
        <Linha icon={icone(Megaphone)} label={`Como conheceu ${termo.aTermo}`} value={COMO_CONHECEU_LABEL[paciente.comoConheceu]} />
      )}
      <Linha
        icon={icone(MapPin)}
        label="Endereço"
        value={
          enderecoLinha || enderecoLinha2 ? (
            <>
              <div>{enderecoLinha || NAO_INFORMADO}</div>
              {enderecoLinha2 && <div className="text-bokka-ink-2 text-xs">{enderecoLinha2}</div>}
            </>
          ) : NAO_INFORMADO
        }
      />
      {(temResponsavel || menorDeIdade) && (
        <Linha
          icon={icone(UserRound)}
          label="Responsável"
          value={<ResponsavelValor nome={paciente.responsavelNome} cpf={paciente.responsavelCpf} />}
        />
      )}
      {temEmergencia && (
        <Linha
          icon={icone(PhoneCall)}
          label="Contato de emergência"
          value={
            <>
              <div>{paciente.nomeContatoEmergencia || NAO_INFORMADO}</div>
              {paciente.telefoneEmergencia && (
                <div className="text-bokka-ink-2 text-xs tabular-nums">{formatPhone(paciente.telefoneEmergencia)}</div>
              )}
            </>
          }
        />
      )}
    </ul>
  );
};

const Linha = ({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) => (
  <li className="flex items-start gap-3">
    <span className="w-8 h-8 rounded-lg bg-bokka-primary-soft text-bokka-primary-text flex items-center justify-center shrink-0 mt-0.5">
      {icon}
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-[11px] uppercase font-semibold text-bokka-ink-3 tracking-wider">{label}</p>
      <div className="text-sm font-semibold text-bokka-ink mt-0.5 break-words">{value}</div>
    </div>
  </li>
);

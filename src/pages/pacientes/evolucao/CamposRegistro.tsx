import { useId, type Ref } from 'react';
import { UserRound } from 'lucide-react';
import { Segmentado } from '../../../components/Segmentado';
import { Input, Select, Textarea } from '../../../components/ui/Field';
import {
  agoraSaoPaulo,
  comConsulta,
  consultasDoSeletor,
  DATA_MINIMA,
  procedimentosDoFormulario,
  rotuloConsulta,
  TEXTO_MAXIMO,
  tipoEvolucaoLabel,
  type ValoresRegistro,
} from '../../../lib/evolucao';
import { cn } from '../../../lib/utils';
import type { CampoRegistroEvolucao, ContextoEvolucao, RegistroEvolucao, TipoEvolucao } from '../../../types';
import { ProcedimentosDoAtendimento } from './ProcedimentosDoAtendimento';

const TIPOS: TipoEvolucao[] = ['ATENDIMENTO', 'FALTA', 'INTERCORRENCIA'];

const AJUDA: Record<TipoEvolucao, { rotulo: string; dica: string }> = {
  ATENDIMENTO: { rotulo: 'O que foi feito neste atendimento', dica: 'Descreva o que foi feito: dentes, faces, técnica e materiais.' },
  FALTA: { rotulo: 'O que ocorreu', dica: 'Informe se houve aviso ou justificativa.' },
  INTERCORRENCIA: { rotulo: 'O que ocorreu', dica: 'Descreva o ocorrido, a conduta adotada e a orientação dada.' },
};

export const CamposRegistro = ({
  contexto,
  registro,
  valores,
  onValores,
  erros,
  textoRef,
}: {
  contexto: ContextoEvolucao;
  /** Na edição, o registro que está sendo alterado. */
  registro?: RegistroEvolucao;
  valores: ValoresRegistro;
  onValores: (v: ValoresRegistro) => void;
  erros: Partial<Record<CampoRegistroEvolucao, string>>;
  textoRef?: Ref<HTMLTextAreaElement>;
}) => {
  const consultas = consultasDoSeletor(contexto, registro);
  const procedimentos = procedimentosDoFormulario(contexto, registro);
  const escolhida = consultas.find((c) => c.id === valores.agendamentoId);
  const pedidaSemRegistro = contexto.consulta && !consultas.some((c) => c.id === contexto.consulta?.id);
  const mudar = (parte: Partial<ValoresRegistro>) => onValores({ ...valores, ...parte });
  const ajuda = AJUDA[valores.tipo];
  const tamanho = valores.texto.trim().length;
  const id = useId();

  return (
    <div className="space-y-4">
      {/* O invólucro recebe o espaçamento: o fieldset do componente zera a própria margem */}
      <div>
        <Segmentado
          nome="tipo"
          legenda="Tipo de registro"
          opcoes={TIPOS.map((t) => ({ valor: t, rotulo: tipoEvolucaoLabel[t] }))}
          valor={valores.tipo}
          onValor={(tipo) => mudar({ tipo })}
        />
      </div>

      {pedidaSemRegistro && (
        <p className="text-sm text-bokka-warning-ink">
          Só é possível registrar a evolução de consulta em atendimento, realizada ou com falta.
        </p>
      )}

      <div className="space-y-4">
        <Select
          label="Consulta"
          value={valores.agendamentoId}
          onChange={(e) => onValores(comConsulta(valores, consultas.find((c) => c.id === e.target.value)))}
          options={[
            { value: '', label: 'Sem consulta vinculada' },
            ...consultas.map((c) => ({ value: c.id, label: rotuloConsulta(c) })),
          ]}
          hint={
            escolhida?.temEvolucao
              ? 'Esta consulta já tem evolução registrada. Um novo registro continua permitido.'
              : 'Consultas dos últimos 30 dias sem evolução.'
          }
          error={erros.agendamentoId}
        />
        <Input
          label="Data e hora do atendimento"
          containerClassName="sm:w-1/2"
          type="datetime-local"
          required
          min={DATA_MINIMA}
          max={agoraSaoPaulo()}
          value={valores.quando}
          onChange={(e) => mudar({ quando: e.target.value })}
          error={erros.atendidoEm}
        />
      </div>

      {valores.tipo !== 'FALTA' && procedimentos.length > 0 && (
        <ProcedimentosDoAtendimento
          procedimentos={procedimentos}
          marcados={valores.procedimentoIds}
          onMarcados={(procedimentoIds) => mudar({ procedimentoIds })}
          erro={erros.procedimentoIds}
        />
      )}

      <div>
        <Textarea
          ref={textoRef}
          aria-describedby={`${id}-dica ${id}-contador`}
          label={ajuda.rotulo}
          required
          rows={6}
          value={valores.texto}
          onChange={(e) => mudar({ texto: e.target.value })}
          error={erros.texto}
        />
        <div className="mt-1.5 flex items-start justify-between gap-3 text-xs">
          <span id={`${id}-dica`} className="min-w-0 text-bokka-ink-3">
            {ajuda.dica}
          </span>
          <span
            id={`${id}-contador`}
            className={cn('shrink-0 tabular-nums', tamanho > TEXTO_MAXIMO ? 'text-bokka-danger-ink' : 'text-bokka-ink-3')}
          >
            {tamanho.toLocaleString('pt-BR')} de 5.000
          </span>
        </div>
      </div>

      {!registro && contexto.profissional && (
        <p className="flex items-center gap-2 rounded-lg bg-bokka-surface-2 px-3 py-2.5 text-sm text-bokka-ink">
          <UserRound className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>
            Registro em nome de <strong>{contexto.profissional.nome}</strong>, {contexto.profissional.cro}.
          </span>
        </p>
      )}
    </div>
  );
};

import { useMemo, useRef, useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { CalendarCheck } from 'lucide-react';
import { somarReais } from '../../lib/dinheiro';
import { dataBr } from '../../lib/produtividade';
import { fatiarDatas, textoDoErro } from '../../lib/relatorioComissoes';
import { inteiro, moeda } from '../../lib/relatorios';
import { cn } from '../../lib/utils';
import { useLancarDiariasLote } from '../../services/comissaoService';
import type { ListaSugestoesDiariaDTO, SugestaoDiaria } from '../../types';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';
import { bokkaToast } from '../ui/Toast';
import { AlertaAcao } from './PartesComissao';

interface GrupoSugestoes {
  dentistaId: string;
  nome: string;
  itens: SugestaoDiaria[];
  total: number;
}

const agruparSugestoes = (sugestoes: SugestaoDiaria[]): GrupoSugestoes[] => {
  const grupos = new Map<string, GrupoSugestoes>();
  for (const s of sugestoes) {
    const g = grupos.get(s.dentistaId) ?? { dentistaId: s.dentistaId, nome: s.dentistaNome, itens: [], total: 0 };
    g.itens.push(s);
    grupos.set(s.dentistaId, g);
  }
  // Total em centavos: somar reais em ponto flutuante acumula erro
  for (const g of grupos.values()) g.total = somarReais(g.itens.map((i) => i.valor));
  return [...grupos.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
};

const plural = (n: number, um: string, varios: string) => `${inteiro(n)} ${n === 1 ? um : varios}`;

interface CardSugestoesDiariaProps {
  consulta: UseQueryResult<ListaSugestoesDiariaDTO>;
  mascarado: boolean;
}

/** Sugestões da agenda (dias com atendimento realizado sem diária), confirmadas por dentista ou dia a dia. */
export const CardSugestoesDiaria = ({ consulta, mascarado }: CardSugestoesDiariaProps) => {
  const grupos = useMemo(() => agruparSugestoes(consulta.data?.sugestoes ?? []), [consulta.data]);
  const lote = useLancarDiariasLote();
  const [confirmando, setConfirmando] = useState<string | null>(null);
  // Trava síncrona: dois cliques antes do re-render não mandam o lote duas vezes
  const enviando = useRef(false);

  /** Confirma as sugestões no valor padrão, em pedidos de até 62 dias. */
  const confirmar = async (grupo: GrupoSugestoes, datas: string[], chave: string) => {
    if (enviando.current) return;
    enviando.current = true;
    setConfirmando(chave);
    let criadas = 0;
    let ignoradas = 0;
    try {
      for (const parte of fatiarDatas(datas)) {
        const r = await lote.mutateAsync({ dentistaId: grupo.dentistaId, datas: parte, tipo: 'INTEIRA' });
        criadas += r.criadas.length;
        ignoradas += r.ignoradas.length;
      }
      bokkaToast.success(
        `${plural(criadas, 'diária confirmada', 'diárias confirmadas')} para ${grupo.nome}.` +
          (ignoradas ? ` ${plural(ignoradas, 'data ignorada por já possuir diária', 'datas ignoradas por já possuírem diária')}.` : ''),
      );
    } catch (e) {
      bokkaToast.error(textoDoErro(e, 'Não foi possível confirmar as diárias.'));
    } finally {
      enviando.current = false;
      setConfirmando(null);
    }
  };

  return (
    <Card className="min-w-0 rounded-2xl p-5 lg:p-6" padded={false}>
      <h2 className="flex items-center gap-2 text-base font-semibold text-bokka-ink">
        <CalendarCheck className="h-4 w-4 text-bokka-primary-text" strokeWidth={2} aria-hidden="true" />
        Sugestões da agenda
      </h2>
      <p className="mt-0.5 text-sm text-bokka-ink-3">
        Dias com atendimento realizado e sem diária lançada, pelo valor da diária inteira.
      </p>
      <div className="mt-4">
        {consulta.isError ? (
          <AlertaAcao>{textoDoErro(consulta.error, 'Não foi possível carregar as sugestões.')}</AlertaAcao>
        ) : !consulta.data ? (
          <Skeleton className="h-24 w-full" rounded="xl" />
        ) : grupos.length === 0 ? (
          <p className="py-4 text-center text-sm text-bokka-ink-3">Nenhuma sugestão no período.</p>
        ) : (
          <ul className={cn('space-y-4', consulta.isFetching && 'opacity-60')}>
            {grupos.map((g) => (
              <li key={g.dentistaId} className="rounded-xl border border-bokka-border p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-bokka-ink">{g.nome}</p>
                    <p className="text-xs tabular-nums text-bokka-ink-3">
                      {plural(g.itens.length, 'dia', 'dias')} · {moeda(g.total, mascarado)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void confirmar(g, g.itens.map((i) => i.data), g.dentistaId)}
                    loading={confirmando === g.dentistaId}
                    disabled={!!confirmando && confirmando !== g.dentistaId}
                  >
                    {g.itens.length === 1 ? 'Confirmar diária' : `Confirmar ${inteiro(g.itens.length)} diárias`}
                  </Button>
                </div>
                <ul className="mt-3 divide-y divide-bokka-border">
                  {g.itens.map((s) => {
                    const chave = `${g.dentistaId}:${s.data}`;
                    return (
                      <li key={s.data} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                        <span className="text-bokka-ink">
                          {dataBr(s.data)}
                          <span className="text-bokka-ink-3">
                            {' · '}
                            {plural(s.atendimentos, 'atendimento realizado', 'atendimentos realizados')}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-3">
                          <span className="font-semibold tabular-nums text-bokka-ink">{moeda(s.valor, mascarado)}</span>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => void confirmar(g, [s.data], chave)}
                            loading={confirmando === chave}
                            disabled={!!confirmando && confirmando !== chave}
                            aria-label={`Confirmar a diária de ${g.nome} em ${dataBr(s.data)}`}
                          >
                            Confirmar
                          </Button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
};

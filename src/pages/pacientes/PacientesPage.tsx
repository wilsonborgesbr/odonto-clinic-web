import { useEffect, useMemo, useState } from 'react';
import { AvatarCadastro } from '../../components/fotos/AvatarCadastro';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Pencil, Trash2, Users as UsersIcon } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { SkeletonTableRows } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { bokkaToast } from '../../components/ui/Toast';
import { useEditarPorUrl } from '../../hooks/useEditarPorUrl';
import { PacienteForm } from './PacienteForm';
import {
  pacienteService,
  useAtualizarPaciente,
  useCriarPaciente,
  useFichasInativas,
  usePacientes,
} from '../../services/pacienteService';
import { ApiError } from '../../lib/api';
import { cn, formatCpf, formatPhone, NAO_INFORMADO, sanitizeEnderecoPayload } from '../../lib/utils';
import type { Paciente, PacienteListagemDTO } from '../../types';
import { useTermoClinica } from '../../hooks/useTermoClinica';
import { useAuth } from '../../context/AuthContext';
import { ExcluirPacienteModal } from './exclusao/ExcluirPacienteModal';
import { AvisoEventosGoogle } from './exclusao/AvisoEventosGoogle';
import { FichasInativas } from './inativas/FichasInativas';
import { Segmentado } from '../../components/Segmentado';

const PAGE_SIZE = 10;

const BadgeMenor = () => (
  <Badge tone="info" className="shrink-0">
    Menor<span className="sr-only"> de idade</span>
  </Badge>
);

const useDebounce = <T,>(value: T, delay = 350): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
};

export const PacientesPage = () => {
  const termo = useTermoClinica();
  const { user } = useAuth();
  // Só o proprietário e o sócio excluem (o servidor confere o papel)
  const podeExcluir = user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO';
  const [pagina, setPagina] = useState(0);
  const [busca, setBusca] = useState('');
  const buscaDebounced = useDebounce(busca);

  const [formOpen, setFormOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<Paciente | null>(null);

  const [alvoExclusao, setAlvoExclusao] = useState<PacienteListagemDTO | null>(null);

  // O filtro só existe enquanto houver ficha inativa
  const [filtro, setFiltro] = useState<'ativos' | 'inativas'>('ativos');
  const totalInativas = useFichasInativas({ pagina: 0, tamanho: 1 }, podeExcluir).data?.totalElements ?? 0;
  const verInativas = podeExcluir && filtro === 'inativas' && totalInativas > 0;

  // Nome, card e "Ver ficha" levam direto à ficha completa, na mesma aba (sem prévia em modal)
  const navigate = useNavigate();
  const fichaUrl = (id: string) => `/pacientes/${id}`;

  useEffect(() => {
    setPagina(0);
  }, [buscaDebounced]);

  const listQuery = usePacientes({
    pagina,
    tamanho: PAGE_SIZE,
    ordem: 'nomeCompleto',
    nome: buscaDebounced,
  });

  const criarM = useCriarPaciente();
  const atualizarM = useAtualizarPaciente();

  const linhas = useMemo(() => listQuery.data?.content ?? [], [listQuery.data]);
  const totalPaginas = listQuery.data?.totalPages ?? 0;
  const totalItens = listQuery.data?.totalElements ?? 0;
  const loading = listQuery.isLoading || listQuery.isFetching;

  const abrirNovo = () => {
    setFormInitial(null);
    setFormOpen(true);
  };

  const abrirEdicaoPorId = async (id: string) => {
    try {
      const completo = await pacienteService.buscarPorId(id);
      setFormInitial(completo);
      setFormOpen(true);
    } catch (err) {
      bokkaToast.error(
        err instanceof ApiError ? err.friendlyMessage() : 'Não foi possível carregar o paciente. Tente novamente.',
      );
    }
  };
  const abrirEdicao = (item: PacienteListagemDTO) => abrirEdicaoPorId(item.id);
  useEditarPorUrl(abrirEdicaoPorId);

  const handleSubmit = async (paciente: Paciente) => {
    const payload = sanitizeEnderecoPayload(paciente);
    if (formInitial?.id) {
      await atualizarM.mutateAsync({ id: formInitial.id, paciente: payload });
      bokkaToast.success(`Cadastro de ${paciente.nomeCompleto} atualizado.`);
    } else {
      const criado = await criarM.mutateAsync(payload);
      bokkaToast.success(`Paciente cadastrado: ${paciente.nomeCompleto}.`);
      setFormOpen(false);
      // O formulário envia a foto escolhida com o id do novo cadastro
      return criado;
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-bokka-ink">Pacientes</h1>
          <p className="text-sm text-bokka-ink-3 mt-1">
            {loading
              ? 'Carregando...'
              : `${totalItens} ${totalItens === 1 ? 'paciente' : 'pacientes'}`}
          </p>
        </div>
        <Button onClick={abrirNovo} icon={<Plus />}>
          Novo paciente
        </Button>
      </div>

      {podeExcluir && <AvisoEventosGoogle />}

      <div className="bg-bokka-surface border border-bokka-border rounded-xl shadow-sm">
        <div className="p-4 border-b border-bokka-border flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            placeholder="Buscar por nome ou CPF..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            leadingIcon={<Search className="w-4 h-4" strokeWidth={2} />}
            containerClassName="w-full max-w-md"
          />
          {totalInativas > 0 && (
            <Segmentado
              nome="filtro-pacientes"
              legenda="Fichas exibidas"
              legendaOculta
              compacto
              className="shrink-0 sm:w-80"
              opcoes={[
                { valor: 'ativos', rotulo: 'Pacientes' },
                { valor: 'inativas', rotulo: `Fichas inativas (${totalInativas})` },
              ]}
              valor={verInativas ? 'inativas' : 'ativos'}
              onValor={setFiltro}
            />
          )}
        </div>

        {verInativas ? (
          <FichasInativas busca={buscaDebounced} onExcluir={setAlvoExclusao} />
        ) : (
          <>
        {listQuery.isError && (
          <div className="px-4 py-3 text-sm text-bokka-danger-ink bg-bokka-danger-soft border-b border-bokka-danger/20">
            {listQuery.error instanceof ApiError
              ? listQuery.error.friendlyMessage()
              : 'Não foi possível carregar os pacientes. Tente novamente.'}
          </div>
        )}

        {loading ? (
          <SkeletonTableRows rows={5} />
        ) : linhas.length === 0 ? (
          <EmptyState
            icon={<UsersIcon className="w-6 h-6" strokeWidth={1.75} />}
            title={
              buscaDebounced
                ? `Nenhum paciente encontrado para "${buscaDebounced}"`
                : 'Nenhum paciente cadastrado'
            }
            description={
              buscaDebounced
                ? 'Tente outro termo de busca.'
                : `Cadastre o primeiro paciente ${termo.daSuaTermo}.`
            }
            action={
              !buscaDebounced && (
                <Button onClick={abrirNovo} icon={<Plus />}>
                  Cadastrar paciente
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* Abaixo de md: lista de cards empilhados — a tabela crua obrigava scroll horizontal pra ver as Ações */}
            <div className="md:hidden divide-y divide-bokka-border">
              {linhas.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-4 px-4 py-3 hover:bg-bokka-surface-3/50 transition-colors cursor-pointer"
                  onClick={() => navigate(fichaUrl(p.id))}
                >
                  <AvatarCadastro
                    tipo="paciente"
                    id={p.id}
                    versao={p.fotoAtualizadaEm}
                    name={p.nomeCompleto}
                    size="md"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-bokka-ink truncate">
                        {p.nomeCompleto}
                      </span>
                      {p.menorDeIdade && <BadgeMenor />}
                    </div>
                    <p className="text-xs text-bokka-ink-3 mt-0.5 truncate">
                      {[p.cpf && formatCpf(p.cpf), p.email || (p.telefoneCelular && formatPhone(p.telefoneCelular))].filter(Boolean).join(' · ') ||
                        'CPF e contato não informados'}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Link
                      to={fichaUrl(p.id)}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-bokka-ink-2 hover:bg-bokka-surface hover:text-bokka-primary-text"
                      title="Ver ficha"
                      aria-label={`Ver ficha de ${p.nomeCompleto}`}
                    >
                      <Eye className="w-4 h-4" strokeWidth={1.75} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => abrirEdicao(p)}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-bokka-ink-2 hover:bg-bokka-surface hover:text-bokka-primary-text"
                      title="Editar"
                    >
                      <Pencil className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                    {podeExcluir && (
                      <button
                        type="button"
                        onClick={() => setAlvoExclusao(p)}
                        className="w-9 h-9 rounded-full flex items-center justify-center text-bokka-ink-2 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-bokka-ink-3 bg-bokka-surface-3">
                  <th className="px-4 py-3 font-semibold">Nome</th>
                  <th className="px-4 py-3 font-semibold">CPF</th>
                  <th className="px-4 py-3 font-semibold">E-mail</th>
                  <th className="px-4 py-3 font-semibold">Telefone</th>
                  <th className="px-4 py-3 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bokka-border">
                {linhas.map((p) => (
                  <tr key={p.id} className="hover:bg-bokka-surface-3">
                    <td className="px-4 py-3">
                      <Link to={fichaUrl(p.id)} className="flex items-center gap-3 group text-left">
                        <AvatarCadastro
                          tipo="paciente"
                          id={p.id}
                          versao={p.fotoAtualizadaEm}
                          name={p.nomeCompleto}
                          size="sm"
                        />
                        <span className="font-semibold text-bokka-ink group-hover:text-bokka-primary-text">
                          {p.nomeCompleto}
                        </span>
                        {p.menorDeIdade && <BadgeMenor />}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-bokka-ink-2 tabular-nums">
                      {formatCpf(p.cpf)}
                    </td>
                    <td className="px-4 py-3 text-bokka-ink-2">{p.email || NAO_INFORMADO}</td>
                    <td className="px-4 py-3 text-bokka-ink-2 tabular-nums">
                      {formatPhone(p.telefoneCelular)}
                    </td>
                    <td className={cn('px-4 py-3 text-right')}>
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={fichaUrl(p.id)}
                          className="inline-flex p-2 rounded-md text-bokka-ink-2 hover:bg-bokka-surface hover:text-bokka-primary-text"
                          title="Ver ficha"
                          aria-label={`Ver ficha de ${p.nomeCompleto}`}
                        >
                          <Eye className="w-4 h-4" strokeWidth={1.75} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => abrirEdicao(p)}
                          className="p-2 rounded-md text-bokka-ink-2 hover:bg-bokka-surface hover:text-bokka-primary-text"
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                        {podeExcluir && (
                          <button
                            type="button"
                            onClick={() => setAlvoExclusao(p)}
                            className="p-2 rounded-md text-bokka-ink-2 hover:bg-bokka-danger-soft hover:text-bokka-danger-ink"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}

        <Pagination
          page={pagina}
          totalPages={totalPaginas}
          totalItems={totalItens}
          onPageChange={setPagina}
          loading={loading}
          itemName={totalItens === 1 ? 'paciente' : 'pacientes'}
        />
          </>
        )}
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={formInitial?.id ? 'Editar paciente' : 'Novo paciente'}
        subtitle={formInitial?.id ? 'Atualize os dados do paciente.' : `Cadastre um novo paciente ${termo.naTermo}.`}
        size="xl"
      >
        <PacienteForm
          initial={formInitial}
          fotoId={formInitial?.id ?? null}
          onCancel={() => setFormOpen(false)}
          onSubmit={handleSubmit}
        />
      </Modal>

      {alvoExclusao && (
        <ExcluirPacienteModal
          key={alvoExclusao.id}
          paciente={alvoExclusao}
          onFechada={() => setAlvoExclusao(null)}
        />
      )}
    </div>
  );
};

import { Fragment } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu as MenuIcon, User as UserIcon, LogOut, ChevronDown, Settings, CreditCard, ChevronsUpDown } from 'lucide-react';
import { Menu, Transition } from '@headlessui/react';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './ui/Avatar';
import { useMigrarFotoLocal, useMinhaFoto } from '../services/fotoPerfilService';
import { GlobalSearch } from './GlobalSearch';
import { NotificationsPanel } from './NotificationsPanel';
import { SeletorTema } from './SeletorTema';
import { LocalAtual } from './TrocarClinica';
import { ROTULO_TROCAR_LOCAL, useTrocaDeClinica } from '../hooks/useTrocaDeClinica';
import type { RoleEnum } from '../types';
import { useTermoClinica } from '../hooks/useTermoClinica';

const roleLabel: Record<RoleEnum, string> = {
  PROPRIETARIO: 'Proprietário(a)',
  SOCIO: 'Sócio(a)',
  ADMINISTRADOR: 'Administrador(a)',
  DENTISTA: 'Dentista',
  RECEPCIONISTA: 'Recepcionista',
  FINANCEIRO: 'Financeiro',
  ESTOQUISTA: 'Estoquista',
  AUXILIAR_CLINICO: 'Auxiliar clínico (ASB/TSB)',
};

interface HeaderProps {
  onToggleSidebar: () => void;
}

export const Header = ({ onToggleSidebar }: HeaderProps) => {
  const { user, logout } = useAuth();
  const { Termo } = useTermoClinica();
  const navigate = useNavigate();
  const fotoQ = useMinhaFoto();
  // Foto antiga guardada só no navegador: vai uma vez para o servidor
  useMigrarFotoLocal();
  // Vitrine dos locais da conta pelo topo; com 2 ou mais, troca sem sair (docs/contrato-conta-unica.md)
  const troca = useTrocaDeClinica();

  return (
    <header className="h-16 bg-bokka-surface border-b border-bokka-border sticky top-0 z-20 shrink-0">
      {/* Abaixo de sm o espaço entre os botões cai para 8px: com 16px a barra estourava em 320px (Designer) */}
      <div className="h-full px-4 lg:px-8 flex items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="alvo-toque lg:hidden shrink-0 p-2 -ml-2 rounded-md text-bokka-ink-2 hover:bg-bokka-surface-3"
          aria-label="Abrir menu"
        >
          <MenuIcon className="w-5 h-5" />
        </button>

        <div className="flex min-w-0 flex-1">
          <LocalAtual nome={user?.clinicaNome} abrir={troca.temLocal ? troca.abrir : undefined} rotulo={troca.rotulo} />
        </div>

        <GlobalSearch />

        <NotificationsPanel />

        <SeletorTema className="alvo-toque" />

        {/* Menu do perfil */}
        <Menu as="div" className="relative">
          <Menu.Button className="alvo-toque flex shrink-0 items-center gap-2 bg-bokka-surface border border-bokka-border rounded-full p-1 sm:pl-1 sm:pr-3 sm:py-1 hover:shadow-sm transition-shadow">
            <Avatar remoteSrc={fotoQ.data} carregando={fotoQ.carregando} name={user?.name || user?.email} size="sm" />
            <div className="hidden sm:block text-left leading-tight max-w-[220px]">
              <div className="text-xs font-semibold text-bokka-ink truncate">
                {user?.name?.split(' ').slice(0, 2).join(' ') || 'Usuário'}
              </div>
              <div className="text-[10px] text-bokka-ink-3 truncate">
                {roleLabel[user?.role ?? 'DENTISTA'] ?? 'Usuário'}
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-bokka-ink-3 hidden sm:block" strokeWidth={2} />
          </Menu.Button>
          <Transition
            as={Fragment}
            enter="transition ease-out duration-150"
            enterFrom="opacity-0 translate-y-1"
            enterTo="opacity-100 translate-y-0"
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100 translate-y-0"
            leaveTo="opacity-0 translate-y-1"
          >
            <Menu.Items className="absolute right-0 mt-2 w-72 origin-top-right rounded-xl bg-bokka-surface border border-bokka-border shadow-md focus:outline-none overflow-hidden">
              <div className="p-4 flex items-center gap-3 border-b border-bokka-border bg-bokka-surface-2">
                <Avatar
                  remoteSrc={fotoQ.data}
                  carregando={fotoQ.carregando}
                  name={user?.name || user?.email}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-bokka-ink truncate">
                    {user?.name || 'Usuário'}
                  </div>
                  <div className="text-xs text-bokka-ink-3 truncate">{user?.email}</div>
                  {user?.clinicaNome && (
                    <div className="text-[10px] text-bokka-ink-3 truncate mt-1">
                      {Termo}: <span className="font-semibold text-bokka-primary-text">{user.clinicaNome}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="p-1.5">
                <Menu.Item>
                  {({ active }) => (
                    <Link
                      to="/perfil"
                      className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md ${
                        active
                          ? 'bg-bokka-primary-soft text-bokka-primary-text'
                          : 'text-bokka-ink-2'
                      }`}
                    >
                      <UserIcon className="w-4 h-4" strokeWidth={1.75} /> Meu perfil
                    </Link>
                  )}
                </Menu.Item>
                <Menu.Item>
                  {({ active }) => (
                    <Link
                      to="/configuracoes"
                      className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md ${
                        active
                          ? 'bg-bokka-primary-soft text-bokka-primary-text'
                          : 'text-bokka-ink-2'
                      }`}
                    >
                      <Settings className="w-4 h-4" strokeWidth={1.75} /> Configurações
                    </Link>
                  )}
                </Menu.Item>
                {(user?.role === 'PROPRIETARIO' || user?.role === 'SOCIO') && (
                  <Menu.Item>
                    {({ active }) => (
                      <Link
                        to="/assinatura"
                        className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md ${
                          active
                            ? 'bg-bokka-primary-soft text-bokka-primary-text'
                            : 'text-bokka-ink-2'
                        }`}
                      >
                        <CreditCard className="w-4 h-4" strokeWidth={1.75} /> Assinatura
                      </Link>
                    )}
                  </Menu.Item>
                )}
                {troca.disponivel && (
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        type="button"
                        onClick={troca.abrir}
                        className={`w-full px-3 py-2 rounded-md ${active ? 'bg-bokka-primary-soft' : ''}`}
                      >
                        {/* Fonte e cor no span: o reset global de <button> (font e color: inherit) vence as utilities */}
                        <span
                          className={`flex items-center gap-3 text-left text-sm font-medium ${
                            active ? 'text-bokka-primary-text' : 'text-bokka-ink-2'
                          }`}
                        >
                          <ChevronsUpDown className="w-4 h-4 shrink-0" strokeWidth={1.75} /> {ROTULO_TROCAR_LOCAL}
                        </span>
                      </button>
                    )}
                  </Menu.Item>
                )}
                <div className="h-px bg-bokka-border my-1" />
                <Menu.Item>
                  {({ active }) => (
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        navigate('/login', { replace: true });
                      }}
                      className={`w-full px-3 py-2 rounded-md ${active ? 'bg-bokka-danger-soft' : ''}`}
                    >
                      <span
                        className={`flex items-center gap-3 text-left text-sm font-medium ${
                          active ? 'text-bokka-danger-ink' : 'text-bokka-ink-2'
                        }`}
                      >
                        <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} /> Sair
                      </span>
                    </button>
                  )}
                </Menu.Item>
              </div>
            </Menu.Items>
          </Transition>
        </Menu>
      </div>
      {troca.tela}
    </header>
  );
};

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { jwtDecode } from 'jwt-decode';
import { api, FINANCIAL_VISIBILITY_STORAGE_KEY, TOKEN_STORAGE_KEY } from '../lib/api';
import { queryClient } from '../lib/queryClient';
import { limparEstadoDaClinica, salvarUltimaClinica } from '../lib/clinicaStorage';
import { authService, loginTemToken } from '../services/authService';
import type {
  AtivarContaRequestDTO,
  AuthResponseDTO,
  LoginRequestDTO,
  LoginResultadoDTO,
  PermissaoEnum,
  RegisterClinicaRequestDTO,
  RoleEnum,
  User,
} from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  /** Devolve SELECAO_CLINICA (ainda sem sessão) quando a senha vale em mais de uma clínica. */
  login: (data: LoginRequestDTO) => Promise<LoginResultadoDTO>;
  selecionarClinica: (ticket: string, clinicaId: string) => Promise<void>;
  /** Troca de clínica sem sair: novo token, cache e estado da clínica anterior apagados. Quem chama navega para /. */
  trocarClinica: (clinicaId: string) => Promise<void>;
  registerClinica: (data: RegisterClinicaRequestDTO) => Promise<void>;
  /** Aceita o convite com a primeira senha e já entra. */
  ativarConta: (data: AtivarContaRequestDTO) => Promise<void>;
  logout: () => void;
  updateName: (name: string) => Promise<void>;
  /** Troca o e-mail da conta (exige a senha atual); o token novo substitui o atual e as outras sessões caem. */
  updateEmail: (email: string, senhaAtual: string) => Promise<void>;
  /** Nome novo da clínica no topo depois de salvar os dados (o token só muda no próximo login). */
  atualizarNomeClinica: (nome: string) => void;
  /** Troca o token da sessão atual (alteração de senha: as outras sessões deixam de valer). */
  trocarToken: (jwt: string) => void;
  /** Verifica se o usuário atual possui uma permissão específica. */
  hasPermissao: (permissao: PermissaoEnum) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface JwtClaims {
  sub?: string;
  name?: string;
  email?: string;
  userId?: string;
  contaId?: string | null;
  clinicaId?: string;
  clinicaCodigo?: string;
  clinicaNome?: string;
  role?: RoleEnum;
  permissoes?: PermissaoEnum[];
}

const decodeUser = (token: string): User | null => {
  try {
    const decoded = jwtDecode<JwtClaims>(token);
    return {
      id: decoded.userId,
      email: decoded.email || decoded.sub || undefined,
      name: decoded.name || undefined,
      clinicaId: decoded.clinicaId,
      clinicaCodigo: decoded.clinicaCodigo,
      clinicaNome: decoded.clinicaNome,
      role: decoded.role,
      permissoes: decoded.permissoes ?? [],
    };
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [user, setUser] = useState<User | null>(() => {
    const t = localStorage.getItem(TOKEN_STORAGE_KEY);
    return t ? decodeUser(t) : null;
  });

  useEffect(() => {
    if (token) {
      const u = decodeUser(token);
      if (!u) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
      } else {
        setUser(u);
      }
    } else {
      setUser(null);
    }
  }, [token]);

  const iniciarSessao = useCallback((jwt: string) => {
    // O cache guarda dados da sessão anterior, até de outra clínica: nada dele vale para quem está entrando.
    queryClient.clear();
    localStorage.setItem(TOKEN_STORAGE_KEY, jwt);
    // Destaca a última clínica na próxima tela "Escolha a clínica"
    salvarUltimaClinica(decodeUser(jwt)?.clinicaId);
    setToken(jwt);
  }, []);

  const login = useCallback(
    async (credentials: LoginRequestDTO) => {
      const resultado = await authService.login(credentials);
      if (loginTemToken(resultado) && resultado.token) iniciarSessao(resultado.token);
      return resultado;
    },
    [iniciarSessao],
  );

  const selecionarClinica = useCallback(
    async (ticket: string, clinicaId: string) => {
      const { token: jwt } = await authService.selecionarClinica({ ticket, clinicaId });
      if (jwt) iniciarSessao(jwt);
    },
    [iniciarSessao],
  );

  const trocarClinica = useCallback(
    async (clinicaId: string) => {
      const { token: jwt } = await authService.trocarClinica(clinicaId);
      if (!jwt) return;
      limparEstadoDaClinica();
      iniciarSessao(jwt);
    },
    [iniciarSessao],
  );

  const registerClinica = useCallback(
    async (payload: RegisterClinicaRequestDTO) => {
      const { data } = await api.post<AuthResponseDTO>('/auth/register-clinica', payload);
      if (!data.token) return;
      // Quem já tem conta pode criar mais uma clínica: a sessão anterior (outra clínica) não deixa rastro
      limparEstadoDaClinica();
      iniciarSessao(data.token);
    },
    [iniciarSessao],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    // Evita que a preferência de visibilidade financeira do usuário que saiu "vaze"
    // (via flash visual) para o próximo usuário que logar neste mesmo navegador.
    localStorage.removeItem(FINANCIAL_VISIBILITY_STORAGE_KEY);
    limparEstadoDaClinica();
    queryClient.clear();
    setToken(null);
    setUser(null);
  }, []);

  const ativarConta = useCallback(
    async (payload: AtivarContaRequestDTO) => {
      const { token: jwt } = await authService.ativarConta(payload);
      if (!jwt) return;
      limparEstadoDaClinica();
      // O link abre em qualquer sessão: se havia outra pessoa logada, as preferências dela saem junto.
      logout();
      iniciarSessao(jwt);
    },
    [iniciarSessao, logout],
  );

  const updateName = useCallback(
    async (name: string) => {
      const { data } = await api.put<AuthResponseDTO>('/auth/profile', {
        name,
        email: user?.email,
      });
      if (data.token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        setToken(data.token);
      }
    },
    [user?.email],
  );

  const trocarToken = useCallback((jwt: string) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, jwt);
    setToken(jwt);
  }, []);

  const atualizarNomeClinica = useCallback((nome: string) => {
    setUser((u) => (u ? { ...u, clinicaNome: nome } : u));
  }, []);

  const updateEmail = useCallback(
    async (email: string, senhaAtual: string) => {
      const { data } = await api.put<AuthResponseDTO>('/auth/profile', {
        name: user?.name ?? '',
        email,
        senhaAtual,
      });
      if (data.token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        setToken(data.token);
      }
    },
    [user?.name],
  );

  const hasPermissao = useCallback(
    (permissao: PermissaoEnum): boolean => {
      if (!user) return false;
      // Proprietário e sócio sempre têm tudo (defensivo — o backend já garante).
      if (user.role === 'PROPRIETARIO' || user.role === 'SOCIO') return true;
      return user.permissoes?.includes(permissao) ?? false;
    },
    [user],
  );

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      token,
      isAuthenticated: !!token,
      login,
      selecionarClinica,
      trocarClinica,
      registerClinica,
      ativarConta,
      logout,
      updateName,
      updateEmail,
      atualizarNomeClinica,
      trocarToken,
      hasPermissao,
    }),
    [user, token, login, selecionarClinica, trocarClinica, registerClinica, ativarConta, logout, updateName, updateEmail, atualizarNomeClinica, trocarToken, hasPermissao],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  return ctx;
};

/** Atalho para consumir uma permissão específica de forma reativa. */
export const usePermissao = (permissao: PermissaoEnum): boolean => {
  const { hasPermissao } = useAuth();
  return hasPermissao(permissao);
};

import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FinancialVisibilityProvider } from './context/FinancialVisibilityContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppLayout } from './components/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RequirePermission } from './components/RequirePermission';

const Dashboard = lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Login = lazy(() => import('./pages/Login').then(m => ({ default: m.Login })));
const RecuperarSenha = lazy(() => import('./pages/RecuperarSenha').then(m => ({ default: m.RecuperarSenha })));
const RedefinirSenha = lazy(() => import('./pages/RedefinirSenha').then(m => ({ default: m.RedefinirSenha })));
const AtivarConta = lazy(() => import('./pages/AtivarConta').then(m => ({ default: m.AtivarConta })));
const ManterConta = lazy(() => import('./pages/ManterConta').then(m => ({ default: m.ManterConta })));
const ConfirmarEmail = lazy(() => import('./pages/ConfirmarEmail').then(m => ({ default: m.ConfirmarEmail })));
const Privacidade = lazy(() => import('./pages/Privacidade').then(m => ({ default: m.Privacidade })));
const Termos = lazy(() => import('./pages/Termos').then(m => ({ default: m.Termos })));
const Registro = lazy(() => import('./pages/Registro').then(m => ({ default: m.Registro })));
const PacientesPage = lazy(() => import('./pages/pacientes/PacientesPage').then(m => ({ default: m.PacientesPage })));
const PacienteDetalhePage = lazy(() => import('./pages/pacientes/PacienteDetalhePage').then(m => ({ default: m.PacienteDetalhePage })));
const DentistasPage = lazy(() => import('./pages/dentistas/DentistasPage').then(m => ({ default: m.DentistasPage })));
const AgendaPage = lazy(() => import('./pages/agenda/AgendaPage').then(m => ({ default: m.AgendaPage })));
const AuditoriaPage = lazy(() => import('./pages/financeiro/AuditoriaPage').then(m => ({ default: m.AuditoriaPage })));
const OdontogramaPacientePage = lazy(() => import('./pages/odontograma/OdontogramaPacientePage').then(m => ({ default: m.OdontogramaPacientePage })));
const FuncionariosPage = lazy(() => import('./pages/funcionarios/FuncionariosPage').then(m => ({ default: m.FuncionariosPage })));
const EstoquePage = lazy(() => import('./pages/estoque/EstoquePage').then(m => ({ default: m.EstoquePage })));
const ConveniosPage = lazy(() => import('./pages/convenios/ConveniosPage').then(m => ({ default: m.ConveniosPage })));
const Usuarios = lazy(() => import('./pages/Usuarios').then(m => ({ default: m.Usuarios })));
const Perfil = lazy(() => import('./pages/Perfil').then(m => ({ default: m.Perfil })));
const PendenciasPage = lazy(() => import('./pages/cadastros/PendenciasPage').then(m => ({ default: m.PendenciasPage })));
const Configuracoes = lazy(() => import('./pages/Configuracoes').then(m => ({ default: m.Configuracoes })));
const RelatoriosPage = lazy(() => import('./pages/relatorios/RelatoriosPage').then(m => ({ default: m.RelatoriosPage })));
const DrePage = lazy(() => import('./pages/relatorios/DrePage').then(m => ({ default: m.DrePage })));
const FluxoCaixaRelatorioPage = lazy(() => import('./pages/relatorios/FluxoCaixaRelatorioPage').then(m => ({ default: m.FluxoCaixaRelatorioPage })));
const FaturamentoPage = lazy(() => import('./pages/relatorios/FaturamentoPage').then(m => ({ default: m.FaturamentoPage })));
const InadimplenciaPage = lazy(() => import('./pages/relatorios/InadimplenciaPage').then(m => ({ default: m.InadimplenciaPage })));
const ProdutividadeRelatorioPage = lazy(() => import('./pages/relatorios/ProdutividadeRelatorioPage').then(m => ({ default: m.ProdutividadeRelatorioPage })));
const ProcedimentosRelatorioPage = lazy(() => import('./pages/relatorios/ProcedimentosRelatorioPage').then(m => ({ default: m.ProcedimentosRelatorioPage })));
const RetencaoPage = lazy(() => import('./pages/relatorios/RetencaoPage').then(m => ({ default: m.RetencaoPage })));
const OrigemPacientesPage = lazy(() => import('./pages/relatorios/OrigemPacientesPage').then(m => ({ default: m.OrigemPacientesPage })));
const EstoqueRelatorioPage = lazy(() => import('./pages/relatorios/EstoqueRelatorioPage').then(m => ({ default: m.EstoqueRelatorioPage })));
const ComissoesPage = lazy(() => import('./pages/relatorios/ComissoesPage').then(m => ({ default: m.ComissoesPage })));
const FechamentosComissaoPage = lazy(() => import('./pages/relatorios/FechamentosComissaoPage').then(m => ({ default: m.FechamentosComissaoPage })));
const ConfiguracaoComissaoPage = lazy(() => import('./pages/relatorios/ConfiguracaoComissaoPage').then(m => ({ default: m.ConfiguracaoComissaoPage })));
const DiariasComissaoPage = lazy(() => import('./pages/relatorios/DiariasComissaoPage').then(m => ({ default: m.DiariasComissaoPage })));
const FaturamentoDentistasPage = lazy(() => import('./pages/relatorios/FaturamentoDentistasPage').then(m => ({ default: m.FaturamentoDentistasPage })));
const AssinaturaPage = lazy(() => import('./pages/assinatura/AssinaturaPage').then(m => ({ default: m.AssinaturaPage })));
const PagamentoPage = lazy(() => import('./pages/assinatura/PagamentoPage').then(m => ({ default: m.PagamentoPage })));

const OrcamentoPage = lazy(() => import('./pages/pacientes/orcamentos/OrcamentoPage').then(m => ({ default: m.OrcamentoPage })));

const PageFallback = () => (
  <div className="flex items-center justify-center h-full min-h-[60vh]">
    <div className="w-8 h-8 border-3 border-bokka-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const RedirectIfAuthed = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/" replace />;
  return <>{children}</>;
};

const AppRoutes = () => (
  <Suspense fallback={<PageFallback />}>
    <Routes>
      <Route
        path="/login"
        element={
          <RedirectIfAuthed>
            <Login />
          </RedirectIfAuthed>
        }
      />
      {/* Públicas e sem redirecionar quem já está logado: o link do e-mail abre em qualquer sessão */}
      <Route path="/recuperar-senha" element={<RecuperarSenha />} />
      <Route path="/redefinir-senha" element={<RedefinirSenha />} />
      <Route path="/ativar-conta" element={<AtivarConta />} />
      <Route path="/confirmar-email" element={<ConfirmarEmail />} />
      <Route path="/manter-conta" element={<ManterConta />} />
      {/* Textos legais públicos (exigidos pelo Google para publicar o app OAuth do Calendar) */}
      <Route path="/privacidade" element={<Privacidade />} />
      <Route path="/termos" element={<Termos />} />
      {/* Sem RedirectIfAuthed: a conta nasce logada e a tela de sucesso precisa continuar aberta. Quem já chega
          logado é mandado para o início pela própria página. */}
      <Route path="/registro" element={<Registro />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/configuracoes" element={<Configuracoes />} />
          <Route path="/cadastros/pendencias" element={<PendenciasPage />} />
          {/* Sem permissão própria: todo cargo vê a situação; assinar, cancelar e faturas o backend restringe */}
          <Route path="/assinatura" element={<AssinaturaPage />} />
          <Route path="/assinatura/pagamento" element={<PagamentoPage />} />

          <Route
            path="/"
            element={
              <RequirePermission permissao="DASHBOARD">
                <Dashboard />
              </RequirePermission>
            }
          />
          <Route
            path="/pacientes"
            element={
              <RequirePermission permissao="PACIENTES">
                <PacientesPage />
              </RequirePermission>
            }
          />
          <Route
            path="/pacientes/:id"
            element={
              <RequirePermission permissao="PACIENTES">
                <PacienteDetalhePage />
              </RequirePermission>
            }
          />
          <Route
            path="/pacientes/:id/orcamentos/:orcamentoId"
            element={
              <RequirePermission permissao={['PACIENTES', 'PROCEDIMENTOS']} todas>
                <OrcamentoPage />
              </RequirePermission>
            }
          />
          <Route
            path="/pacientes/:id/odontograma"
            element={
              <RequirePermission permissao="ODONTOGRAMA">
                <OdontogramaPacientePage />
              </RequirePermission>
            }
          />
          <Route
            path="/agenda"
            element={
              <RequirePermission permissao="AGENDAMENTOS">
                <AgendaPage />
              </RequirePermission>
            }
          />
          <Route
            path="/financeiro/auditoria"
            element={
              <RequirePermission permissao="AUDITORIA_FINANCEIRA">
                <AuditoriaPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios"
            element={
              <RequirePermission permissao={['AUDITORIA_FINANCEIRA', 'AGENDAMENTOS', 'PROCEDIMENTOS', 'PACIENTES', 'ESTOQUE']}>
                <RelatoriosPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/dre"
            element={
              <RequirePermission permissao="AUDITORIA_FINANCEIRA">
                <DrePage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/fluxo-caixa"
            element={
              <RequirePermission permissao="AUDITORIA_FINANCEIRA">
                <FluxoCaixaRelatorioPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/faturamento"
            element={
              <RequirePermission permissao="AUDITORIA_FINANCEIRA">
                <FaturamentoPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/inadimplencia"
            element={
              <RequirePermission permissao="AUDITORIA_FINANCEIRA">
                <InadimplenciaPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/produtividade"
            element={
              <RequirePermission permissao="AGENDAMENTOS">
                <ProdutividadeRelatorioPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/procedimentos"
            element={
              <RequirePermission permissao="PROCEDIMENTOS">
                <ProcedimentosRelatorioPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/retencao"
            element={
              <RequirePermission permissao={['PACIENTES', 'AGENDAMENTOS']} todas>
                <RetencaoPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/origem-pacientes"
            element={
              <RequirePermission permissao="PACIENTES">
                <OrigemPacientesPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/estoque"
            element={
              <RequirePermission permissao="ESTOQUE">
                <EstoqueRelatorioPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/comissoes"
            element={
              <RequirePermission permissao="AUDITORIA_FINANCEIRA">
                <ComissoesPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/comissoes/diarias"
            element={
              <RequirePermission permissao="AUDITORIA_FINANCEIRA">
                <DiariasComissaoPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/comissoes/fechamentos"
            element={
              <RequirePermission permissao="AUDITORIA_FINANCEIRA">
                <FechamentosComissaoPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/comissoes/configuracao"
            element={
              <RequirePermission permissao="AUDITORIA_FINANCEIRA">
                <ConfiguracaoComissaoPage />
              </RequirePermission>
            }
          />
          <Route
            path="/relatorios/faturamento-dentistas"
            element={
              <RequirePermission permissao="AUDITORIA_FINANCEIRA">
                <FaturamentoDentistasPage />
              </RequirePermission>
            }
          />
          <Route path="/contas-receber" element={<Navigate to="/financeiro/auditoria" replace />} />
          <Route path="/contas-pagar" element={<Navigate to="/financeiro/auditoria" replace />} />

          <Route
            path="/dentistas"
            element={
              <RequirePermission permissao="DENTISTAS">
                <DentistasPage />
              </RequirePermission>
            }
          />
          <Route
            path="/convenios"
            element={
              <RequirePermission permissao={['CONVENIOS', 'TABELA_PRECOS']}>
                <ConveniosPage />
              </RequirePermission>
            }
          />
          <Route
            path="/funcionarios"
            element={
              <RequirePermission permissao="FUNCIONARIOS">
                <FuncionariosPage />
              </RequirePermission>
            }
          />
          <Route
            path="/estoque"
            element={
              <RequirePermission permissao="ESTOQUE">
                <EstoquePage />
              </RequirePermission>
            }
          />
          <Route
            path="/usuarios"
            element={
              <RequirePermission permissao="USUARIOS_E_PERMISSOES">
                <Usuarios />
              </RequirePermission>
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
);

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <ThemeProvider>
        <FinancialVisibilityProvider>
          <AppRoutes />
        </FinancialVisibilityProvider>
      </ThemeProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;

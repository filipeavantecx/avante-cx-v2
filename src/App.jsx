import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import DashboardPage from './pages/DashboardPage'
import ClientesPage from './pages/ClientesPage'
import JornadaPage from './pages/JornadaPage'
import AgendaPage from './pages/AgendaPage'
import FinanceiroPage from './pages/FinanceiroPage'
import LoginPage from './pages/LoginPage'
import PlaceholderPage from './pages/PlaceholderPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="clientes" element={<ClientesPage />} />
            <Route path="jornada" element={<JornadaPage />} />
            <Route path="agenda" element={<AgendaPage />} />
            <Route path="financeiro" element={<FinanceiroPage />} />
            <Route path="catalogo" element={<PlaceholderPage title="Produtos / Serviços" />} />
            <Route path="funcionarios" element={<PlaceholderPage title="Funcionários" />} />
            <Route path="relatorios" element={<PlaceholderPage title="Relatórios" />} />
            <Route path="usuarios" element={<PlaceholderPage title="Usuários e Acessos" />} />
            <Route path="configuracoes" element={<PlaceholderPage title="Configurações" />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

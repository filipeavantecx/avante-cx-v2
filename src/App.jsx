import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import DashboardPage from './pages/DashboardPage'
import ClientesPage from './pages/ClientesPage'
import JornadaPage from './pages/JornadaPage'
import AgendaPage from './pages/AgendaPage'
import AniversariantesPage from './pages/AniversariantesPage'
import FinanceiroPage from './pages/FinanceiroPage'
import CatalogoPage from './pages/CatalogoPage'
import FuncionariosPage from './pages/FuncionariosPage'
import RelatoriosPage from './pages/RelatoriosPage'
import UsuariosPage from './pages/UsuariosPage'
import ConfiguracoesPage from './pages/ConfiguracoesPage'
import AuditoriaPage from './pages/AuditoriaPage'
import LoginPage from './pages/LoginPage'
import MarketingPage from './pages/MarketingPage'

const guard = (permission, component) => (
  <ProtectedRoute permission={permission}>{component}</ProtectedRoute>
)

export default function App(){
  return <BrowserRouter><AuthProvider><Routes>
    <Route path="/login" element={<LoginPage/>}/>
    <Route element={<ProtectedRoute><AppLayout/></ProtectedRoute>}>
      <Route index element={guard('PODE_DASHBOARD', <DashboardPage/>)}/>
      <Route path="clientes" element={guard('PODE_CLIENTES', <ClientesPage/>)}/>
      <Route path="jornada" element={guard('PODE_JORNADA', <JornadaPage/>)}/>
      <Route path="agenda" element={guard('PODE_AGENDA', <AgendaPage/>)}/>
      <Route path="aniversariantes" element={guard('PODE_CLIENTES', <AniversariantesPage/>)}/>
      <Route path="financeiro" element={guard('PODE_FINANCEIRO', <FinanceiroPage/>)}/>
      <Route path="catalogo" element={guard('PODE_PRODUTOS', <CatalogoPage/>)}/>
      <Route path="funcionarios" element={guard('PODE_FUNCIONARIOS', <FuncionariosPage/>)}/>
      <Route path="relatorios" element={guard('PODE_RELATORIOS', <RelatoriosPage/>)}/>
      <Route path="usuarios" element={guard('PODE_USUARIOS', <UsuariosPage/>)}/>
      <Route path="configuracoes" element={guard('PODE_CONFIGURACOES', <ConfiguracoesPage/>)}/>
      <Route path="marketing" element={<ProtectedRoute adminOnly><MarketingPage/></ProtectedRoute>}/>
      <Route path="auditoria" element={<ProtectedRoute adminOnly><AuditoriaPage/></ProtectedRoute>}/>
    </Route>
  </Routes></AuthProvider></BrowserRouter>
}

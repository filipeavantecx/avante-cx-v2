import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import DashboardPage from './pages/DashboardPage'
import ClientesPage from './pages/ClientesPage'
import ClienteFotosPage from './pages/ClienteFotosPage'
import JornadaPage from './pages/JornadaPage'
import AgendaPage from './pages/AgendaPage'
import AniversariantesPage from './pages/AniversariantesPage'
import FinanceiroPage from './pages/FinanceiroPage'
import CatalogoPage from './pages/CatalogoPage'
import FuncionariosPage from './pages/FuncionariosPage'
import PontoPage from './pages/PontoPage'
import RelatoriosPage from './pages/RelatoriosPage'
import UsuariosPage from './pages/UsuariosPage'
import ConfiguracoesPage from './pages/ConfiguracoesPage'
import LoginPage from './pages/LoginPage'
import Cliente360Page from './pages/Cliente360Page'
import FunilPage from './pages/FunilPage'
import MetasPage from './pages/MetasPage'
import AvanteIAPage from './pages/AvanteIAPage'
import SegurancaPage from './pages/SegurancaPage'
import TrocarSenhaPage from './pages/TrocarSenhaPage'
import PortalClientesPage from './pages/PortalClientesPage'
import ChatPage from './pages/ChatPage'
import WhatsAppPage from './pages/WhatsAppPage'

const guard = (permission, component) => (
  <ProtectedRoute permission={permission}>{component}</ProtectedRoute>
)

export default function App(){
  return <BrowserRouter><AuthProvider><Routes>
    <Route path="/login" element={<LoginPage/>}/>
    <Route path="/primeiro-acesso" element={<ProtectedRoute><TrocarSenhaPage/></ProtectedRoute>}/>
    <Route element={<ProtectedRoute><AppLayout/></ProtectedRoute>}>
      <Route index element={guard('PODE_DASHBOARD', <DashboardPage/>)}/>
      <Route path="clientes" element={guard('PODE_CLIENTES', <ClientesPage/>)}/>
      <Route path="clientes-fotos" element={guard('PODE_CLIENTES', <ClienteFotosPage/>)}/>
      <Route path="portal-clientes" element={guard('PODE_CLIENTES', <PortalClientesPage/>)}/>
      <Route path="cliente-360" element={guard('PODE_CLIENTES', <Cliente360Page/>)}/>
      <Route path="funil" element={guard('PODE_JORNADA', <FunilPage/>)}/>
      <Route path="metas" element={guard('PODE_RELATORIOS', <MetasPage/>)}/>
      <Route path="avante-ia" element={guard('PODE_DASHBOARD', <AvanteIAPage/>)}/>
      <Route path="chat" element={<ProtectedRoute><ChatPage/></ProtectedRoute>}/>
      <Route path="whatsapp" element={<ProtectedRoute><WhatsAppPage/></ProtectedRoute>}/>
      <Route path="seguranca" element={guard('PODE_USUARIOS', <SegurancaPage/>)}/>
      <Route path="jornada" element={guard('PODE_JORNADA', <JornadaPage/>)}/>
      <Route path="agenda" element={guard('PODE_AGENDA', <AgendaPage/>)}/>
      <Route path="aniversariantes" element={guard('PODE_CLIENTES', <AniversariantesPage/>)}/>
      <Route path="financeiro" element={guard('PODE_FINANCEIRO', <FinanceiroPage/>)}/>
      <Route path="catalogo" element={guard('PODE_PRODUTOS', <CatalogoPage/>)}/>
      <Route path="funcionarios" element={guard('PODE_FUNCIONARIOS', <FuncionariosPage/>)}/>
      <Route path="ponto" element={guard('PODE_FUNCIONARIOS', <PontoPage/>)}/>
      <Route path="relatorios" element={guard('PODE_RELATORIOS', <RelatoriosPage/>)}/>
      <Route path="usuarios" element={guard('PODE_USUARIOS', <UsuariosPage/>)}/>
      <Route path="configuracoes" element={guard('PODE_CONFIGURACOES', <ConfiguracoesPage/>)}/>
    </Route>
  </Routes></AuthProvider></BrowserRouter>
}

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
import ComissoesPage from './pages/ComissoesPage'
import CatalogoPage from './pages/CatalogoPage'
import FuncionariosPage from './pages/FuncionariosPage'
import PontoPage from './pages/PontoPage'
import PontoAvanteLegadoPage from './pages/PontoAvanteLegadoPage'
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
import Platform2027Page from './pages/Platform2027Page'
import AuditoriaPage from './pages/AuditoriaPage'
import EquipePage from './pages/EquipePage'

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
      <Route path="clientes-fotos" element={guard('PODE_CLIENTES_FOTOS', <ClienteFotosPage/>)}/>
      <Route path="portal-clientes" element={guard('PODE_PORTAL_CLIENTES', <PortalClientesPage/>)}/>
      <Route path="cliente-360" element={guard('PODE_CLIENTE_360', <Cliente360Page/>)}/>
      <Route path="funil" element={guard('PODE_FUNIL', <FunilPage/>)}/>
      <Route path="metas" element={guard('PODE_METAS', <MetasPage/>)}/>
      <Route path="avante-ia" element={guard('PODE_AVANTE_IA', <AvanteIAPage/>)}/>
      <Route path="chat" element={guard('PODE_CHAT', <ChatPage/>)}/>
      <Route path="equipe" element={<ProtectedRoute><EquipePage/></ProtectedRoute>}/>
      <Route path="whatsapp" element={guard('PODE_WHATSAPP', <WhatsAppPage/>)}/>
      <Route path="seguranca" element={guard('PODE_SEGURANCA', <SegurancaPage/>)}/>
      <Route path="jornada" element={guard('PODE_JORNADA', <JornadaPage/>)}/>
      <Route path="agenda" element={guard('PODE_AGENDA', <AgendaPage/>)}/>
      <Route path="aniversariantes" element={guard('PODE_ANIVERSARIANTES', <AniversariantesPage/>)}/>
      <Route path="financeiro" element={guard('PODE_FINANCEIRO', <FinanceiroPage/>)}/>
      <Route path="comissoes" element={guard('PODE_FINANCEIRO', <ComissoesPage/>)}/>
      <Route path="catalogo" element={guard('PODE_PRODUTOS', <CatalogoPage/>)}/>
      <Route path="funcionarios" element={guard('PODE_FUNCIONARIOS', <FuncionariosPage/>)}/>
      <Route path="ponto" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><PontoPage/></ProtectedRoute>}/>
      <Route path="ponto-avante" element={<ProtectedRoute permission="PODE_PONTO" allowedProfiles={['ADMINISTRADOR','GESTOR']}><PontoAvanteLegadoPage/></ProtectedRoute>}/>
      <Route path="relatorios" element={guard('PODE_RELATORIOS', <RelatoriosPage/>)}/>
      <Route path="usuarios" element={guard('PODE_USUARIOS', <UsuariosPage/>)}/>
      <Route path="platform-2027" element={guard('PODE_USUARIOS', <Platform2027Page/>)}/>
      <Route path="auditoria" element={<ProtectedRoute adminOnly><AuditoriaPage/></ProtectedRoute>}/>
      <Route path="configuracoes" element={guard('PODE_CONFIGURACOES', <ConfiguracoesPage/>)}/>
    </Route>
  </Routes></AuthProvider></BrowserRouter>
}

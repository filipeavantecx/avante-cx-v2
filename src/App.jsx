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
import HotmartPage from './pages/HotmartPage'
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
import CentralMonitorPage from './pages/CentralMonitorPage'
import EquipePage from './pages/EquipePage'
import RhPage from './pages/RhPage'
import TrabalheConoscoPage from './pages/TrabalheConoscoPage'
import ManualContractHmlPage from './pages/ManualContractHmlPage'
import ProtectedContractHmlPage from './pages/ProtectedContractHmlPage'
import { protectedContractHmlEnabled } from './services/protectedContractHml'
import { manualContractHmlEnabled } from './services/manualContractHml'

const guard = (permission, component) => (
  <ProtectedRoute permission={permission}>{component}</ProtectedRoute>
)

export default function App(){
  return <BrowserRouter><AuthProvider><Routes>
    <Route path="/login" element={<LoginPage/>}/>
    <Route path="/trabalhe-conosco" element={<TrabalheConoscoPage/>}/>
    <Route path="/primeiro-acesso" element={<ProtectedRoute><TrocarSenhaPage/></ProtectedRoute>}/>
    <Route element={<ProtectedRoute><AppLayout/></ProtectedRoute>}>
      <Route index element={guard('PODE_DASHBOARD', <DashboardPage/>)}/>
      <Route path="clientes" element={guard('PODE_CLIENTES', <ClientesPage/>)}/>
      <Route path="clientes-fotos" element={guard('PODE_CLIENTES_FOTOS', <ClienteFotosPage/>)}/>
      <Route path="portal-clientes" element={guard('PODE_PORTAL_CLIENTES', <PortalClientesPage/>)}/>
      <Route path="cliente-360" element={guard('PODE_CLIENTE_360', <Cliente360Page/>)}/>
      <Route path="funil" element={guard('PODE_FUNIL', <FunilPage/>)}/>
      <Route path="metas" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><MetasPage/></ProtectedRoute>}/>
      <Route path="avante-ia" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><AvanteIAPage/></ProtectedRoute>}/>
      <Route path="chat" element={guard('PODE_CHAT', <ChatPage/>)}/>
      <Route path="equipe" element={<ProtectedRoute><EquipePage/></ProtectedRoute>}/>
      <Route path="whatsapp" element={guard('PODE_WHATSAPP', <WhatsAppPage/>)}/>
      <Route path="seguranca" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><SegurancaPage/></ProtectedRoute>}/>
      <Route path="jornada" element={guard('PODE_JORNADA', <JornadaPage/>)}/>
      <Route path="agenda" element={guard('PODE_AGENDA', <AgendaPage/>)}/>
      <Route path="aniversariantes" element={guard('PODE_ANIVERSARIANTES', <AniversariantesPage/>)}/>
      <Route path="financeiro" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><FinanceiroPage/></ProtectedRoute>}/>
      <Route path="financeiro/hotmart" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><HotmartPage/></ProtectedRoute>}/>
      <Route path="comissoes" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><ComissoesPage/></ProtectedRoute>}/>
      <Route path="catalogo" element={guard('PODE_PRODUTOS', <CatalogoPage/>)}/>
      <Route path="rh" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><RhPage/></ProtectedRoute>}/>
      <Route path="funcionarios" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><FuncionariosPage/></ProtectedRoute>}/>
      <Route path="ponto" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><PontoPage/></ProtectedRoute>}/>
      <Route path="ponto-avante" element={<ProtectedRoute permission="PODE_PONTO" allowedProfiles={['ADMINISTRADOR','GESTOR']}><PontoAvanteLegadoPage/></ProtectedRoute>}/>
      <Route path="relatorios" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><RelatoriosPage/></ProtectedRoute>}/>
      <Route path="usuarios" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><UsuariosPage/></ProtectedRoute>}/>
      <Route path="platform-2027" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><Platform2027Page/></ProtectedRoute>}/>
      <Route path="auditoria" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><AuditoriaPage/></ProtectedRoute>}/>
      <Route path="monitoramento-central" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR']}><CentralMonitorPage/></ProtectedRoute>}/>
      {protectedContractHmlEnabled() && <Route path="contratos-protegidos-hml" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><ProtectedContractHmlPage/></ProtectedRoute>}/>}
      {manualContractHmlEnabled() && <Route path="contratos-assinados-hml" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><ManualContractHmlPage/></ProtectedRoute>}/>}
      <Route path="configuracoes" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><ConfiguracoesPage/></ProtectedRoute>}/>
    </Route>
  </Routes></AuthProvider></BrowserRouter>
}

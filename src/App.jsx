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
import RhPage from './pages/RhPage'
import TrabalheConoscoPage from './pages/TrabalheConoscoPage'
import V4LabPage from './pages/V4LabPage'
import ClienteWorkspacePage from './pages/ClienteWorkspacePage'
import CentralNotificacoesPage from './pages/CentralNotificacoesPage'
import V4DadosTestePage from './pages/V4DadosTestePage'
import V4HomologacaoPage from './pages/V4HomologacaoPage'
import V4MigracaoPage from './pages/V4MigracaoPage'
import FinanceiroV4Page from './pages/FinanceiroV4Page'
import PessoasV4Page from './pages/PessoasV4Page'
import PortalV4Page from './pages/PortalV4Page'
import InfraV4Page from './pages/InfraV4Page'
import V4SmokeTestPage from './pages/V4SmokeTestPage'
import V4CenarioCompletoPage from './pages/V4CenarioCompletoPage'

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
      <Route path="portal-v4" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><PortalV4Page/></ProtectedRoute>}/>
      <Route path="cliente-360" element={guard('PODE_CLIENTE_360', <Cliente360Page/>)}/>
      <Route path="workspace-cliente" element={guard('PODE_CLIENTE_360', <ClienteWorkspacePage/>)}/>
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
      <Route path="financeiro-v4" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><FinanceiroV4Page/></ProtectedRoute>}/>
      <Route path="comissoes" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><ComissoesPage/></ProtectedRoute>}/>
      <Route path="catalogo" element={guard('PODE_PRODUTOS', <CatalogoPage/>)}/>
      <Route path="rh" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><RhPage/></ProtectedRoute>}/>
      <Route path="pessoas-v4" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><PessoasV4Page/></ProtectedRoute>}/>
      <Route path="funcionarios" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><FuncionariosPage/></ProtectedRoute>}/>
      <Route path="ponto" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><PontoPage/></ProtectedRoute>}/>
      <Route path="ponto-avante" element={<ProtectedRoute permission="PODE_PONTO" allowedProfiles={['ADMINISTRADOR','GESTOR']}><PontoAvanteLegadoPage/></ProtectedRoute>}/>
      <Route path="relatorios" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><RelatoriosPage/></ProtectedRoute>}/>
      <Route path="usuarios" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><UsuariosPage/></ProtectedRoute>}/>
      <Route path="platform-2027" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><Platform2027Page/></ProtectedRoute>}/>
      <Route path="v4-lab" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><V4LabPage/></ProtectedRoute>}/>
      <Route path="notificacoes" element={<ProtectedRoute><CentralNotificacoesPage/></ProtectedRoute>}/>
      <Route path="dados-teste-v4" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><V4DadosTestePage/></ProtectedRoute>}/>
      <Route path="homologacao-v4" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><V4HomologacaoPage/></ProtectedRoute>}/>
      <Route path="smoke-v4" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><V4SmokeTestPage/></ProtectedRoute>}/>
      <Route path="cenario-v4" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><V4CenarioCompletoPage/></ProtectedRoute>}/>
      <Route path="migracao-v4" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><V4MigracaoPage/></ProtectedRoute>}/>
      <Route path="infra-v4" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><InfraV4Page/></ProtectedRoute>}/>
      <Route path="auditoria" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><AuditoriaPage/></ProtectedRoute>}/>
      <Route path="configuracoes" element={<ProtectedRoute allowedProfiles={['ADMINISTRADOR','GESTOR']}><ConfiguracoesPage/></ProtectedRoute>}/>
    </Route>
  </Routes></AuthProvider></BrowserRouter>
}

import {
  CalendarDays,
  CakeSlice,
  CircleDollarSign,
  BadgeDollarSign,
  ContactRound,
  FileChartColumn,
  Gauge,
  LogOut,
  PackageOpen,
  Settings,
  ShieldCheck,
  UsersRound,
  Waypoints,
  Clock3,
  Menu,
  X,
  Bot,
  Target,
  GitBranch,
  ScanSearch,
  LockKeyhole,
  MonitorSmartphone,
  Camera,
  MessageCircle,
  Bell,
  Network,
  ScrollText,
  ListTodo
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import BrandLogo from './BrandLogo'
import Avatar, { getPhotoSource } from './Avatar'
import { ChatNotificationCenter, ChatNotificationSettings } from './ChatNotifications'
import PlatformNotifications from './PlatformNotifications'
import { carregarTemaUsuario, salvarTemaUsuario } from '../services/api'

const temasAvante = [
  { id:'PINK', label:'Pink', title:'AVANTE Pink' },
  { id:'GOLD', label:'Gold', title:'AVANTE Gold' },
  { id:'MIDNIGHT', label:'Midnight', title:'AVANTE Midnight' }
]

const menu = [
  ['/', 'Dashboard', Gauge, 'PODE_DASHBOARD'],
  ['/clientes', 'Clientes', ContactRound, 'PODE_CLIENTES'],
  ['/clientes-fotos', 'Fotos dos Clientes', Camera, 'PODE_CLIENTES_FOTOS'],
  ['/portal-clientes', 'Portal do Cliente', MonitorSmartphone, 'PODE_PORTAL_CLIENTES'],
  ['/cliente-360', 'Cliente 360°', ScanSearch, 'PODE_CLIENTE_360'],
  ['/funil', 'Funil Comercial', GitBranch, 'PODE_FUNIL'],
  ['/jornada', 'Jornada', Waypoints, 'PODE_JORNADA'],
  ['/equipe', 'Espaço da Equipe', ListTodo, null],
  ['/agenda', 'Agenda', CalendarDays, 'PODE_AGENDA'],
  ['/aniversariantes', 'Aniversariantes', CakeSlice, 'PODE_ANIVERSARIANTES'],
  ['/chat', 'Chat', MessageCircle, 'PODE_CHAT'],
  ['/whatsapp', 'WhatsApp', MessageCircle, 'PODE_WHATSAPP'],
  ['/financeiro', 'Financeiro', CircleDollarSign, 'PODE_FINANCEIRO'],
  ['/comissoes', 'Comissões', BadgeDollarSign, 'PODE_FINANCEIRO'],
  ['/catalogo', 'Produtos / Serviços', PackageOpen, 'PODE_PRODUTOS'],
  ['/funcionarios', 'Funcionários', UsersRound, 'PODE_FUNCIONARIOS'],
  ['/ponto', 'Ponto Tangerino', Clock3, null],
  ['/ponto-avante', 'Ponto AVANTE • Histórico', Clock3, 'PODE_PONTO'],
  ['/relatorios', 'Relatórios', FileChartColumn, 'PODE_RELATORIOS'],
  ['/metas', 'Metas', Target, 'PODE_METAS'],
  ['/avante-ia', 'AVANTE IA', Bot, 'PODE_AVANTE_IA'],
  ['/usuarios', 'Usuários e Acessos', ShieldCheck, 'PODE_USUARIOS'],
  ['/platform-2027', 'Platform 2027', Network, 'PODE_USUARIOS'],
  ['/auditoria', 'Usuários Conectados / Logs', ScrollText, null, true],
  ['/seguranca', 'Segurança', LockKeyhole, 'PODE_SEGURANCA'],
  ['/configuracoes', 'Configurações', Settings, 'PODE_CONFIGURACOES']
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  const [menuMobileAberto, setMenuMobileAberto] = useState(false)
  const [chatNaoLidas, setChatNaoLidas] = useState(0)
  const [notificacoesAbertas, setNotificacoesAbertas] = useState(false)
  const [tema, setTema] = useState('PINK')
  const [temaSalvando, setTemaSalvando] = useState(false)
  const permissoes = user?.permissoes || {}
  const perfil = String(user?.perfil || '').trim().toUpperCase()
  const gestorPonto = perfil === 'ADMINISTRADOR' || perfil === 'GESTOR'
  const nomeSemAcentos = String(user?.nome || user?.NOME || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase()
  const alinePonto = /^ALINE(?:\s|$)/.test(nomeSemAcentos) && permissoes.PODE_PONTO === true
  const agora = new Date()
  const nome = user?.nome || user?.NOME || user?.login || user?.LOGIN || 'Usuário'
  const foto = getPhotoSource(user || {})

  useEffect(() => {
    let ativo = true
    carregarTemaUsuario()
      .then((r) => {
        if (ativo && r?.tema) setTema(String(r.tema).toUpperCase())
      })
      .catch(() => {})
    return () => { ativo = false }
  }, [user?.id])

  async function alterarTema(novoTema) {
    if (!novoTema || novoTema === tema || temaSalvando) return
    const anterior = tema
    setTema(novoTema)
    setTemaSalvando(true)
    try {
      await salvarTemaUsuario(novoTema)
    } catch {
      setTema(anterior)
    } finally {
      setTemaSalvando(false)
    }
  }

  return (
    <div className={`app-shell ${menuMobileAberto ? 'mobile-menu-open' : ''}`} data-theme={tema}>
      <button
        type="button"
        className={`mobile-menu-overlay ${menuMobileAberto ? 'visible' : ''}`}
        aria-label="Fechar menu"
        onClick={() => setMenuMobileAberto(false)}
      />

      <aside className={`sidebar ${menuMobileAberto ? 'mobile-open' : ''}`}>
        <button
          type="button"
          className="mobile-menu-close"
          aria-label="Fechar menu"
          onClick={() => setMenuMobileAberto(false)}
        >
          <X size={22} />
        </button>

        <BrandLogo className="sidebar-brand-logo" />

        <div className="sidebar-section-label">NAVEGAÇÃO</div>

        <nav>
          {menu
            .filter(([to, , , permissao, adminOnly]) =>
              to === '/ponto' ? ['ADMINISTRADOR','GESTOR'].includes(String(user?.perfil || '').toUpperCase()) :
              to === '/ponto-avante' ? (['ADMINISTRADOR','GESTOR'].includes(String(user?.perfil || '').toUpperCase()) || (String(user?.nome || '').toUpperCase().startsWith('ALINE') && permissoes.PODE_PONTO === true)) :
              adminOnly
                ? perfil === 'ADMINISTRADOR'
                : (permissao === 'PODE_PONTO' ? (gestorPonto || (to === '/ponto-avante' && alinePonto)) : (permissao === null || permissoes[permissao] === true))

            )
            .map(([to, label, Icon]) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMenuMobileAberto(false)}
                className={({ isActive }) =>
                  isActive ? 'menu-link active' : 'menu-link'
                }
              >
                <Icon size={17} />
                <span>{label}</span>
                {to === '/chat' && chatNaoLidas > 0 && (
                  <span className="chat-menu-badge">
                    {chatNaoLidas > 99 ? '99+' : chatNaoLidas}
                  </span>
                )}
              </NavLink>
            ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-version">
            <span className="sidebar-version-title">AVANTE CX 2026</span>
            <span className="sidebar-version-developer">Developed by Filipe Costa</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu-button"
            aria-label="Abrir menu"
            aria-expanded={menuMobileAberto}
            onClick={() => setMenuMobileAberto(true)}
          >
            <Menu size={24} />
          </button>

          <div className="topbar-user-block">
            <Avatar name={nome} src={foto} size="md" />
            <div className="topbar-user">
              <span className="eyebrow">AVANTE CX 3.0</span>
              <strong>{nome}</strong>
            </div>
          </div>

          <div className="topbar-meta">
            <span className="topbar-clock">
              <Clock3 size={14} />
              {agora.toLocaleDateString('pt-BR')}
            </span>

            <span className="profile-pill">
              {user?.perfil || user?.PERFIL || 'SEM PERFIL'}
            </span>

            <div className="theme-switcher" aria-label="Tema visual">
              {temasAvante.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`theme-button theme-${item.id.toLowerCase()} ${tema === item.id ? 'active' : ''}`}
                  title={item.title}
                  aria-label={item.title}
                  aria-pressed={tema === item.id}
                  disabled={temaSalvando}
                  onClick={() => alterarTema(item.id)}
                >
                  <span className="theme-dot" />
                  <span className="theme-label">{item.label}</span>
                </button>
              ))}
            </div>

            <PlatformNotifications />

            <button
              type="button"
              className="chat-notification-button"
              title="Notificações do Chat"
              onClick={() => setNotificacoesAbertas(true)}
            >
              <Bell size={17} />
              {chatNaoLidas > 0 && (
                <span className="chat-top-badge">
                  {chatNaoLidas > 99 ? '99+' : chatNaoLidas}
                </span>
              )}
            </button>

            <button
              type="button"
              className="logout-button topbar-logout-button"
              onClick={logout}
            >
              <LogOut size={17} />
              Sair
            </button>
          </div>
        </header>

        <section className="content">
          <Outlet />
        </section>
      </main>

      <ChatNotificationCenter
        onUnreadChange={setChatNaoLidas}
      />

      <ChatNotificationSettings
        open={notificacoesAbertas}
        onClose={() => setNotificacoesAbertas(false)}
      />
    </div>
  )
}

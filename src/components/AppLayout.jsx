import {
  CalendarDays,
  CircleDollarSign,
  ContactRound,
  FileChartColumn,
  Gauge,
  LogOut,
  PackageOpen,
  Settings,
  ShieldCheck,
  UsersRound,
  Waypoints,
  Clock3
} from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const menu = [
  ['/', 'Dashboard', Gauge, 'PODE_DASHBOARD'],
  ['/clientes', 'Clientes', ContactRound, 'PODE_CLIENTES'],
  ['/jornada', 'Jornada', Waypoints, 'PODE_JORNADA'],
  ['/agenda', 'Agenda', CalendarDays, 'PODE_AGENDA'],
  ['/financeiro', 'Financeiro', CircleDollarSign, 'PODE_FINANCEIRO'],
  ['/catalogo', 'Produtos / Serviços', PackageOpen, 'PODE_PRODUTOS'],
  ['/funcionarios', 'Funcionários', UsersRound, 'PODE_FUNCIONARIOS'],
  ['/relatorios', 'Relatórios', FileChartColumn, 'PODE_RELATORIOS'],
  ['/usuarios', 'Usuários e Acessos', ShieldCheck, 'PODE_USUARIOS'],
  ['/configuracoes', 'Configurações', Settings, 'PODE_CONFIGURACOES']
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  const permissoes = user?.permissoes || {}
  const agora = new Date()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">A</div>
          <div>
            <strong>AVANTE CX</strong>
            <span>CRM DE GESTÃO · 2.0</span>
          </div>
        </div>

        <div className="sidebar-section-label">NAVEGAÇÃO</div>
        <nav>
          {menu
            .filter(([, , , permissao]) => permissoes[permissao] === true)
            .map(([to, label, Icon]) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  isActive ? 'menu-link active' : 'menu-link'
                }
              >
                <Icon size={17} />
                <span>{label}</span>
              </NavLink>
            ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-version"><span>AVANTE CX</span><b>v2.0</b></div>
          <button className="logout-button" onClick={logout}>
            <LogOut size={17} />
            Sair
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-user">
            <span className="eyebrow">AVANTE CX 2.0</span>
            <strong>{user?.nome || user?.login || 'Usuário'}</strong>
          </div>
          <div className="topbar-meta">
            <span className="topbar-clock"><Clock3 size={14}/>{agora.toLocaleDateString('pt-BR')}</span>
            <span className="profile-pill">{user?.perfil || 'SEM PERFIL'}</span>
          </div>
        </header>

        <section className="content">
          <Outlet />
        </section>
      </main>
    </div>
  )
}

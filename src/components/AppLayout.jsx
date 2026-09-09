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
  Waypoints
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

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">A</div>
          <div>
            <strong>AVANTE CX</strong>
            <span>VERSÃO 2.0</span>
          </div>
        </div>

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

        <button className="logout-button" onClick={logout}>
          <LogOut size={17} />
          Sair
        </button>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="eyebrow">AVANTE CX 2.0</span>
            <strong>{user?.nome || user?.login || 'Usuário'}</strong>
          </div>
          <span className="profile-pill">
            {user?.perfil || 'SEM PERFIL'}
          </span>
        </header>

        <section className="content">
          <Outlet />
        </section>
      </main>
    </div>
  )
}

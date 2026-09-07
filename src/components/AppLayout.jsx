import {
  CalendarDays,
  ChartNoAxesCombined,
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
  ['/', 'Dashboard', Gauge],
  ['/clientes', 'Clientes', ContactRound],
  ['/jornada', 'Jornada', Waypoints],
  ['/agenda', 'Agenda', CalendarDays],
  ['/financeiro', 'Financeiro', CircleDollarSign],
  ['/catalogo', 'Produtos / Serviços', PackageOpen],
  ['/funcionarios', 'Funcionários', UsersRound],
  ['/relatorios', 'Relatórios', FileChartColumn],
  ['/usuarios', 'Usuários e Acessos', ShieldCheck],
  ['/configuracoes', 'Configurações', Settings]
]

export default function AppLayout() {
  const { user, logout } = useAuth()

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
          {menu.map(([to, label, Icon]) => (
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

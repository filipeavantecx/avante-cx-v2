import {
  CalendarDays,
  CakeSlice,
  CircleDollarSign,
  BadgeDollarSign,
  WalletCards,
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
  ListTodo,
  ChevronDown,
  BriefcaseBusiness,
  UserRoundCog,
  SlidersHorizontal,
  FlaskConical,
  Database,
  ClipboardCheck,
  RotateCcw,
  ContactRound as TalentIcon
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import BrandLogo from './BrandLogo'
import Avatar, { getPhotoSource } from './Avatar'
import { ChatNotificationCenter, ChatNotificationSettings } from './ChatNotifications'
import PlatformNotifications from './PlatformNotifications'
import V4QuickNav from './V4QuickNav'
import { carregarTemaUsuario, salvarTemaUsuario } from '../services/api'

const temasAvante = [
  { id:'PINK', label:'Pink', title:'AVANTE Pink' },
  { id:'GOLD', label:'Gold', title:'AVANTE Gold' },
  { id:'MIDNIGHT', label:'Midnight', title:'AVANTE Midnight' }
]

const menu = [
  ['/', 'Centro de Decisão', Gauge, 'PODE_DASHBOARD'],
  ['/clientes', 'Clientes', ContactRound, 'PODE_CLIENTES'],
  ['/workspace-cliente', 'Workspace do Cliente', BriefcaseBusiness, 'PODE_CLIENTE_360'],
  ['/cliente-360', 'Cliente 360°', ScanSearch, 'PODE_CLIENTE_360'],
  ['/jornada', 'Jornada', Waypoints, 'PODE_JORNADA'],
  ['/portal-v4', 'Portal do Cliente V4', MonitorSmartphone, 'PODE_PORTAL_CLIENTES'],
  ['/portal-clientes', 'Portal do Cliente', MonitorSmartphone, 'PODE_PORTAL_CLIENTES'],
  ['/clientes-fotos', 'Fotos dos Clientes', Camera, 'PODE_CLIENTES_FOTOS'],
  ['/funil', 'Funil Comercial', GitBranch, 'PODE_FUNIL'],
  ['/agenda', 'Agenda', CalendarDays, 'PODE_AGENDA'],
  ['/chat', 'Chat', MessageCircle, 'PODE_CHAT'],
  ['/whatsapp', 'WhatsApp', MessageCircle, 'PODE_WHATSAPP'],
  ['/aniversariantes', 'Aniversariantes', CakeSlice, 'PODE_ANIVERSARIANTES'],
  ['/equipe', 'Espaço da Equipe', ListTodo, null],
  ['/pessoas-v4', 'People Hub', UsersRound, null],
  ['/rh', 'AVANTE RH', TalentIcon, null],
  ['/funcionarios', 'Funcionários', UsersRound, 'PODE_FUNCIONARIOS'],
  ['/ponto', 'Ponto Sólides', Clock3, null],
  ['/ponto-avante', 'Ponto AVANTE', Clock3, 'PODE_PONTO'],
  ['/financeiro-v4', 'Financeiro Executivo', WalletCards, 'PODE_FINANCEIRO'],
  ['/financeiro', 'Financeiro', CircleDollarSign, 'PODE_FINANCEIRO'],
  ['/comissoes', 'Comissões', BadgeDollarSign, 'PODE_FINANCEIRO'],
  ['/catalogo', 'Produtos / Serviços', PackageOpen, 'PODE_PRODUTOS'],
  ['/relatorios', 'Relatórios', FileChartColumn, 'PODE_RELATORIOS'],
  ['/metas', 'Metas', Target, 'PODE_METAS'],
  ['/avante-ia', 'AVANTE Intelligence', Bot, 'PODE_AVANTE_IA'],
  ['/notificacoes', 'Central de Notificações', Bell, null],
  ['/v4-lab', 'Central V4.0', FlaskConical, 'PODE_USUARIOS'],
  ['/dados-teste-v4', 'Dados de Teste V4', Database, 'PODE_USUARIOS'],
  ['/homologacao-v4', 'Homologação V4', ClipboardCheck, 'PODE_USUARIOS'],
  ['/smoke-v4', 'Smoke Test V4', FlaskConical, 'PODE_USUARIOS'],
  ['/cenario-v4', 'Cenário Completo V4', BriefcaseBusiness, 'PODE_USUARIOS'],
  ['/migracao-v4', 'Migração & Rollback', RotateCcw, 'PODE_USUARIOS'],
  ['/infra-v4', 'Segurança & Infra V4', ShieldCheck, 'PODE_USUARIOS'],
  ['/usuarios', 'Usuários e Acessos', ShieldCheck, 'PODE_USUARIOS'],
  ['/auditoria', 'Auditoria e Logs', ScrollText, null, true],
  ['/seguranca', 'Segurança', LockKeyhole, 'PODE_SEGURANCA'],
  ['/configuracoes', 'Configurações', Settings, 'PODE_CONFIGURACOES'],
  ['/platform-2027', 'Platform 2027', Network, 'PODE_USUARIOS']
]

const gruposMenu = [
  { id:'clientes', titulo:'Clientes & Jornada', Icon:ContactRound, rotas:['/clientes','/workspace-cliente','/cliente-360','/jornada','/portal-v4','/portal-clientes','/clientes-fotos','/funil'] },
  { id:'operacao', titulo:'Operação & Comunicação', Icon:CalendarDays, rotas:['/agenda','/chat','/whatsapp','/aniversariantes','/equipe'] },
  { id:'pessoas', titulo:'Pessoas & Talentos', Icon:UserRoundCog, rotas:['/pessoas-v4','/pessoas-v4','/rh','/funcionarios','/ponto','/ponto-avante'] },
  { id:'gestao', titulo:'Gestão & Resultados', Icon:CircleDollarSign, rotas:['/financeiro-v4','/financeiro','/comissoes','/catalogo','/relatorios','/metas'] },
  { id:'plataforma', titulo:'Inteligência & Plataforma', Icon:SlidersHorizontal, rotas:['/notificacoes','/avante-ia','/v4-lab','/dados-teste-v4','/homologacao-v4','/smoke-v4','/cenario-v4','/migracao-v4','/infra-v4','/usuarios','/auditoria','/seguranca','/configuracoes','/platform-2027'] }
]

export default function AppLayout() {
  const labMode = String(import.meta.env.VITE_AVANTE_LAB_MODE || '').toLowerCase() === 'true'
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const [gruposAbertos, setGruposAbertos] = useState({})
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
  const rotasRestritasGestao = new Set([
    '/financeiro-v4','/financeiro','/comissoes','/relatorios','/metas',
    '/rh','/funcionarios','/ponto',
    '/avante-ia','/v4-lab','/dados-teste-v4','/homologacao-v4','/smoke-v4','/cenario-v4','/migracao-v4','/infra-v4','/usuarios','/auditoria','/seguranca','/configuracoes','/platform-2027'
  ])
  const menuVisivel = menu.filter(([to, , , permissao]) =>
    to === '/ponto' ? gestorPonto :
    to === '/ponto-avante' ? (gestorPonto || alinePonto) :
    rotasRestritasGestao.has(to) ? gestorPonto :
    gestorPonto || permissao === null || permissoes[permissao] === true
  )

  useEffect(() => {
    const grupoAtual = gruposMenu.find(grupo => grupo.rotas.includes(pathname))
    if (grupoAtual) setGruposAbertos(anterior => ({ ...anterior, [grupoAtual.id]: true }))
  }, [pathname])

  function renderizarLink([to, label, Icon]) {
    return <NavLink
      key={to}
      to={to}
      end={to === '/'}
      onClick={() => setMenuMobileAberto(false)}
      className={({ isActive }) => isActive ? 'menu-link active' : 'menu-link'}
    >
      <Icon size={17} />
      <span>{label}</span>
      {to === '/chat' && chatNaoLidas > 0 && (
        <span className="chat-menu-badge">{chatNaoLidas > 99 ? '99+' : chatNaoLidas}</span>
      )}
    </NavLink>
  }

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

        <div className="sidebar-section-label">{labMode ? 'NAVEGAÇÃO V4.0' : 'NAVEGAÇÃO'}</div>
        {labMode && <div style={{padding:'0 12px 10px',fontSize:9,lineHeight:1.45,color:'#b7aab3'}}>
          Estrutura organizada por contexto para reduzir cliques e concentrar decisões.
        </div>}

        <nav aria-label="Menu principal">
          {menuVisivel.filter(([to]) => to === '/').map(renderizarLink)}
          {gruposMenu.map(grupo => {
            const itens = menuVisivel.filter(([to]) => grupo.rotas.includes(to))
            if (!itens.length) return null
            const aberto = gruposAbertos[grupo.id] === true
            const ativo = itens.some(([to]) => pathname === to)
            return <div key={grupo.id} style={{marginTop:7}}>
              <button
                type="button"
                aria-expanded={aberto}
                aria-controls={`menu-grupo-${grupo.id}`}
                onClick={() => setGruposAbertos(anterior => ({
                  ...anterior,
                  [grupo.id]: !anterior[grupo.id]
                }))}
                style={{
                  width:'100%', display:'flex', alignItems:'center', gap:10,
                  padding:'12px 11px', border:0, borderRadius:9,
                  background:ativo?'rgba(220,38,108,.20)':'transparent',
                  color:ativo?'#ffffff':'#e9e1e7', cursor:'pointer',
                  font:'inherit', fontSize:12, fontWeight:750, textAlign:'left'
                }}
              >
                <grupo.Icon size={17} />
                <span style={{flex:1}}>{grupo.titulo}</span>
                <ChevronDown size={15} style={{transition:'transform .2s',transform:aberto?'rotate(180deg)':'none'}} />
              </button>
              {aberto && <div id={`menu-grupo-${grupo.id}`} style={{
                display:'grid', gap:2, paddingLeft:9, marginLeft:17,
                borderLeft:'1px solid rgba(255,255,255,.22)'
              }}>
                {itens.map(renderizarLink)}
              </div>}
            </div>
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-version">
            <span className="sidebar-version-title">{labMode ? 'AVANTE CX 4.0 · LAB' : 'AVANTE CX 2026'}</span>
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
              <span className="eyebrow">{labMode ? 'AVANTE CX 4.0 · AMBIENTE ISOLADO' : 'AVANTE CX 3.0'}</span>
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
          {labMode && <V4QuickNav />}
          {labMode && <div style={{
            marginBottom:12,padding:'10px 14px',borderRadius:10,
            background:'#fff4cc',border:'1px solid #f1d77a',
            color:'#6e5500',fontSize:11,fontWeight:800,
            display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'
          }}>
            <span>AVANTE CX 4.0 · LABORATÓRIO ISOLADO</span>
            <small style={{fontWeight:600}}>Dados e integrações separados da produção.</small>
          </div>}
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

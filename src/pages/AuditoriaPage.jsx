import { useEffect, useMemo, useState } from 'react'
import { Activity, RefreshCw, ShieldCheck, UsersRound } from 'lucide-react'
import {
  carregarResumoAuditoria,
  listarLogsAuditoria,
  listarUsuariosConectados
} from '../services/api'

function fmtData(value) {
  if (!value) return '—'
  try { return new Date(value).toLocaleString('pt-BR') } catch { return String(value) }
}

function resumoDados(dados) {
  if (!dados) return '—'
  const corpo = dados.corpo && Object.keys(dados.corpo).length ? dados.corpo : null
  if (!corpo) return dados.sucesso === false ? 'Operação não concluída' : 'Alteração registrada'
  const texto = JSON.stringify(corpo)
  return texto.length > 140 ? texto.slice(0, 137) + '...' : texto
}

export default function AuditoriaPage() {
  const [resumo, setResumo] = useState({})
  const [usuarios, setUsuarios] = useState([])
  const [logs, setLogs] = useState([])
  const [total, setTotal] = useState(0)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [filtros, setFiltros] = useState({ usuario:'', modulo:'', acao:'', busca:'' })

  async function carregar() {
    try {
      setCarregando(true)
      setErro('')
      const params = new URLSearchParams()
      Object.entries(filtros).forEach(([k,v]) => { if (v) params.set(k, v) })
      params.set('limit', '200')

      const [rResumo, rUsuarios, rLogs] = await Promise.all([
        carregarResumoAuditoria(),
        listarUsuariosConectados(),
        listarLogsAuditoria(params.toString())
      ])

      setResumo(rResumo.resumo || {})
      setUsuarios(rUsuarios.usuarios || [])
      setLogs(rLogs.logs || [])
      setTotal(Number(rLogs.total || 0))
    } catch (e) {
      setErro(e.message || 'Falha ao carregar auditoria.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
    const id = setInterval(carregar, 60000)
    return () => clearInterval(id)
  }, [])

  const modulos = useMemo(
    () => [...new Set(logs.map(x => x.modulo).filter(Boolean))].sort(),
    [logs]
  )

  const conectados = usuarios.filter(x => x.online)

  async function aplicarFiltros(event) {
    event?.preventDefault()
    await carregar()
  }

  return <>
    <div className="page-heading row-between">
      <div>
        <span className="eyebrow">SEGURANÇA E AUDITORIA</span>
        <h1>Usuários Conectados / Logs</h1>
        <p>Monitoramento administrativo de acessos e alterações realizadas no AVANTE CX.</p>
      </div>
      <button className="btn-secondary" onClick={carregar} disabled={carregando}>
        <RefreshCw size={16}/>{carregando ? ' Atualizando...' : ' Atualizar'}
      </button>
    </div>

    {erro && <div className="error-box">{erro}</div>}

    <div className="kpi-grid compact">
      <article className="kpi-card">
        <span>Conectados agora</span>
        <strong>{Number(resumo.conectados || conectados.length || 0)}</strong>
        <small>Heartbeat nos últimos 3 minutos</small>
      </article>
      <article className="kpi-card">
        <span>Alterações em 24h</span>
        <strong>{Number(resumo.alteracoes_24h || 0)}</strong>
        <small>Criações, edições, exclusões e ações</small>
      </article>
      <article className="kpi-card">
        <span>Usuários ativos em 24h</span>
        <strong>{Number(resumo.usuarios_ativos_24h || 0)}</strong>
        <small>Usuários que fizeram alterações</small>
      </article>
      <article className="kpi-card">
        <span>Total encontrado</span>
        <strong>{total}</strong>
        <small>Logs conforme os filtros atuais</small>
      </article>
    </div>

    <article className="panel" style={{marginBottom:20}}>
      <div className="row-between" style={{gap:12, flexWrap:'wrap'}}>
        <div>
          <span className="eyebrow"><UsersRound size={14} style={{verticalAlign:'middle'}}/> PRESENÇA</span>
          <h2 style={{margin:'6px 0'}}>Usuários conectados</h2>
        </div>
        <span className="profile-pill">{conectados.length} online</span>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))',gap:12,marginTop:14}}>
        {conectados.length ? conectados.map(u => (
          <div key={u.id} style={{border:'1px solid var(--border, #e5e7eb)',borderRadius:14,padding:14}}>
            <div style={{display:'flex',alignItems:'center',gap:9}}>
              <span style={{width:9,height:9,borderRadius:'50%',background:'#22c55e',display:'inline-block'}}/>
              <strong>{u.nome || u.login || 'Usuário'}</strong>
            </div>
            <small style={{display:'block',marginTop:6}}>{u.perfil || '—'} • {u.login || '—'}</small>
            <small style={{display:'block',marginTop:4}}>Último sinal: {fmtData(u.ultimo_heartbeat)}</small>
            <small style={{display:'block',marginTop:4}}>IP: {u.ip || '—'}</small>
          </div>
        )) : <div className="empty-state">Nenhum usuário conectado neste momento.</div>}
      </div>
    </article>

    <article className="panel">
      <div className="row-between" style={{gap:12,flexWrap:'wrap'}}>
        <div>
          <span className="eyebrow"><ShieldCheck size={14} style={{verticalAlign:'middle'}}/> AUDITORIA</span>
          <h2 style={{margin:'6px 0'}}>Logs do sistema</h2>
        </div>
        <span className="profile-pill"><Activity size={13}/> {total} registros</span>
      </div>

      <form onSubmit={aplicarFiltros} style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:10,margin:'16px 0'}}>
        <input
          className="search-input"
          placeholder="Usuário..."
          value={filtros.usuario}
          onChange={e=>setFiltros({...filtros,usuario:e.target.value})}
        />
        <select value={filtros.modulo} onChange={e=>setFiltros({...filtros,modulo:e.target.value})}>
          <option value="">Todos os módulos</option>
          {modulos.map(m=><option key={m} value={m}>{m}</option>)}
        </select>
        <select value={filtros.acao} onChange={e=>setFiltros({...filtros,acao:e.target.value})}>
          <option value="">Todas as ações</option>
          <option>CRIAÇÃO/AÇÃO</option>
          <option>ALTERAÇÃO</option>
          <option>EXCLUSÃO</option>
          <option>INATIVAÇÃO/CANCELAMENTO</option>
          <option>REATIVAÇÃO</option>
          <option>RECEBIMENTO</option>
          <option>PAGAMENTO</option>
          <option>ALTERAÇÃO DE SENHA</option>
        </select>
        <input
          className="search-input"
          placeholder="Rota, ID ou conteúdo..."
          value={filtros.busca}
          onChange={e=>setFiltros({...filtros,busca:e.target.value})}
        />
        <button className="btn-primary" type="submit">Filtrar</button>
      </form>

      <div style={{overflowX:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',minWidth:1050}}>
          <thead>
            <tr style={{textAlign:'left'}}>
              <th style={{padding:'10px 8px'}}>Data / hora</th>
              <th style={{padding:'10px 8px'}}>Usuário</th>
              <th style={{padding:'10px 8px'}}>Módulo</th>
              <th style={{padding:'10px 8px'}}>Ação</th>
              <th style={{padding:'10px 8px'}}>Rota</th>
              <th style={{padding:'10px 8px'}}>Status</th>
              <th style={{padding:'10px 8px'}}>Detalhes</th>
            </tr>
          </thead>
          <tbody>
            {logs.map(log => (
              <tr key={log.id} style={{borderTop:'1px solid var(--border, #e5e7eb)',verticalAlign:'top'}}>
                <td style={{padding:'10px 8px',whiteSpace:'nowrap'}}>{fmtData(log.criado_em)}</td>
                <td style={{padding:'10px 8px'}}>
                  <strong>{log.usuario_nome || 'Não identificado'}</strong>
                  <small style={{display:'block'}}>{log.usuario_login || '—'} • {log.perfil || '—'}</small>
                  <small style={{display:'block'}}>IP {log.ip || '—'}</small>
                </td>
                <td style={{padding:'10px 8px'}}>{log.modulo || 'Sistema'}</td>
                <td style={{padding:'10px 8px'}}><span className="profile-pill">{log.acao || log.metodo}</span></td>
                <td style={{padding:'10px 8px'}}>
                  <code>{log.metodo} {log.rota}</code>
                  {log.entidade_id && <small style={{display:'block'}}>ID: {log.entidade_id}</small>}
                </td>
                <td style={{padding:'10px 8px'}}>{log.status_http}</td>
                <td style={{padding:'10px 8px',maxWidth:340,wordBreak:'break-word'}}>{resumoDados(log.dados)}</td>
              </tr>
            ))}
            {!logs.length && <tr><td colSpan="7" style={{padding:20,textAlign:'center'}}>Nenhum log encontrado.</td></tr>}
          </tbody>
        </table>
      </div>
    </article>
  </>
}

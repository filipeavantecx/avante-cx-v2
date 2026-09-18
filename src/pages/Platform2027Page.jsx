import { useEffect,useMemo,useState } from 'react'
import { Bell,RefreshCw,ShieldCheck,UsersRound,Activity,Database,Search,Send } from 'lucide-react'
import {
  statusPlatform2027,
  sincronizarIdentidadesPlatform,
  listarIdentidadesPlatform,
  listarAuditoriaPlatform,
  listarNotificacoesPlatform,
  criarNotificacaoPlatform,
  criarTicketSsoPlatform
} from '../services/api'
import './Platform2027Page.css'

function dataHora(v){
  if(!v) return '—'
  const d=new Date(v)
  return Number.isNaN(d.getTime())?'—':d.toLocaleString('pt-BR')
}

export default function Platform2027Page(){
  const [status,setStatus]=useState(null)
  const [identidades,setIdentidades]=useState([])
  const [auditoria,setAuditoria]=useState([])
  const [notificacoes,setNotificacoes]=useState([])
  const [aba,setAba]=useState('identidades')
  const [busca,setBusca]=useState('')
  const [carregando,setCarregando]=useState(true)
  const [erro,setErro]=useState('')
  const [form,setForm]=useState({title:'',body:'',severity:'info',audience:'all'})

  async function carregar(){
    setErro('')
    try{
      const [s,i,a,n]=await Promise.all([
        statusPlatform2027(),
        listarIdentidadesPlatform(),
        listarAuditoriaPlatform(),
        listarNotificacoesPlatform()
      ])
      setStatus(s)
      setIdentidades(i.identities||[])
      setAuditoria(a.events||[])
      setNotificacoes(n.notifications||[])
    }catch(e){setErro(e.message)}
    finally{setCarregando(false)}
  }

  useEffect(()=>{carregar()},[])

  async function abrirEventos(){
    setErro('')
    try{
      const r=await criarTicketSsoPlatform('avante-eventos')
      if(r?.url) window.location.href=r.url
    }catch(e){setErro(e.message)}
  }

  async function sincronizar(){
    setErro('')
    try{
      await sincronizarIdentidadesPlatform()
      await carregar()
    }catch(e){setErro(e.message)}
  }

  async function enviarNotificacao(e){
    e.preventDefault()
    if(!form.title.trim()||!form.body.trim()) return
    try{
      await criarNotificacaoPlatform(form)
      setForm({title:'',body:'',severity:'info',audience:'all'})
      const n=await listarNotificacoesPlatform()
      setNotificacoes(n.notifications||[])
    }catch(e){setErro(e.message)}
  }

  const identidadesFiltradas=useMemo(()=>{
    const q=busca.trim().toLowerCase()
    if(!q) return identidades
    return identidades.filter(x=>
      String(x.display_name||'').toLowerCase().includes(q)||
      String(x.canonical_email||'').toLowerCase().includes(q)||
      (x.links||[]).some(l=>String(l.system||'').toLowerCase().includes(q))
    )
  },[identidades,busca])

  return <div className="p27-page">
    <header className="p27-head">
      <div>
        <span className="eyebrow">AVANTE PLATFORM 2027</span>
        <h1>Central da Plataforma</h1>
        <p>Identidade, auditoria e notificações unificadas sobre o Core V3.</p>
      </div>
      <div className="p27-actions">
        <button onClick={abrirEventos}><ShieldCheck size={15}/>Abrir AVANTE Eventos</button>
        <button onClick={sincronizar}><UsersRound size={15}/>Sincronizar identidades</button>
        <button onClick={carregar}><RefreshCw size={15}/>Atualizar</button>
      </div>
    </header>

    {erro&&<div className="p27-error">{erro}</div>}

    <section className="p27-kpis">
      <article><Database size={19}/><div><span>Banco definitivo</span><strong>{status?.dataAuthority||'PostgreSQL V3'}</strong></div></article>
      <article><UsersRound size={19}/><div><span>Identidades</span><strong>{status?.counts?.identities||0}</strong></div></article>
      <article><Activity size={19}/><div><span>Eventos auditados</span><strong>{status?.counts?.auditEvents||0}</strong></div></article>
      <article><Bell size={19}/><div><span>Notificações</span><strong>{status?.counts?.notifications||0}</strong></div></article>
    </section>

    <nav className="p27-tabs">
      <button className={aba==='identidades'?'active':''} onClick={()=>setAba('identidades')}>Identidades</button>
      <button className={aba==='auditoria'?'active':''} onClick={()=>setAba('auditoria')}>Auditoria</button>
      <button className={aba==='notificacoes'?'active':''} onClick={()=>setAba('notificacoes')}>Notificações</button>
    </nav>

    {carregando?<div className="p27-empty">Carregando Platform 2027...</div>:null}

    {!carregando&&aba==='identidades'&&<section className="p27-panel">
      <div className="p27-toolbar"><div className="p27-search"><Search size={15}/><input placeholder="Buscar nome, e-mail ou sistema" value={busca} onChange={e=>setBusca(e.target.value)}/></div><span>{identidadesFiltradas.length} identidade(s)</span></div>
      <div className="p27-table">
        <div className="p27-row head"><span>Identidade</span><span>Tipo</span><span>Sistemas vinculados</span><span>Atualização</span></div>
        {identidadesFiltradas.map(i=><div className="p27-row" key={i.id}>
          <span><b>{i.display_name||'Sem nome'}</b><small>{i.canonical_email||'Sem e-mail'}</small></span>
          <span>{i.identity_type}</span>
          <span className="p27-links">{(i.links||[]).map((l,idx)=><em key={idx}>{l.system}{l.role?' • '+l.role:''}</em>)}</span>
          <span>{dataHora(i.updated_at)}</span>
        </div>)}
      </div>
    </section>}

    {!carregando&&aba==='auditoria'&&<section className="p27-panel">
      <div className="p27-toolbar"><span>Últimos eventos centralizados</span><span>{auditoria.length} evento(s)</span></div>
      <div className="p27-table audit">
        <div className="p27-row head"><span>Sistema</span><span>Evento</span><span>Ator</span><span>Data</span></div>
        {auditoria.map(a=><div className="p27-row" key={a.id}>
          <span><b>{a.source_system}</b><small>{a.resource||'—'}</small></span>
          <span>{a.event_type}</span>
          <span>{a.actor_name||a.actor_email||a.actor_subject||'Sistema'}</span>
          <span>{dataHora(a.created_at)}</span>
        </div>)}
      </div>
    </section>}

    {!carregando&&aba==='notificacoes'&&<section className="p27-notification-grid">
      <div className="p27-panel">
        <div className="p27-toolbar"><span>Central de notificações</span><span>{notificacoes.length} item(ns)</span></div>
        <div className="p27-cards">
          {notificacoes.length?notificacoes.map(n=><article key={n.id} className={'p27-note '+n.severity}>
            <div><b>{n.title}</b><em>{n.category} • {n.audience}</em></div>
            <p>{n.body}</p><small>{dataHora(n.created_at)}</small>
          </article>):<div className="p27-empty">Nenhuma notificação criada.</div>}
        </div>
      </div>

      <form className="p27-panel p27-form" onSubmit={enviarNotificacao}>
        <div className="p27-form-head"><Send size={17}/><div><b>Nova notificação</b><span>Distribuição pela Platform 2027</span></div></div>
        <label>Título<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Ex.: Atualização do sistema"/></label>
        <label>Mensagem<textarea rows={5} value={form.body} onChange={e=>setForm({...form,body:e.target.value})} placeholder="Digite a mensagem"/></label>
        <div className="p27-form-row">
          <label>Severidade<select value={form.severity} onChange={e=>setForm({...form,severity:e.target.value})}><option value="info">Informação</option><option value="warning">Atenção</option><option value="critical">Crítica</option><option value="success">Sucesso</option></select></label>
          <label>Público<select value={form.audience} onChange={e=>setForm({...form,audience:e.target.value})}><option value="all">Todos</option><option value="internal">Equipe interna</option><option value="clients">Clientes</option></select></label>
        </div>
        <button className="p27-primary" type="submit"><Bell size={16}/>Publicar notificação</button>
      </form>
    </section>}

    <footer className="p27-foot"><ShieldCheck size={14}/>Core V3 • PostgreSQL V3 • AVANTE Platform 2027</footer>
  </div>
}

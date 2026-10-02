import { useEffect, useMemo, useState } from 'react'
import { Bell, BellRing, CheckCircle2, CircleAlert, Filter, Info, RefreshCw, ShieldAlert } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { feedNotificacoesPlatform, marcarNotificacaoPlatformLida } from '../services/api'

function when(v){
  if(!v)return '—'
  const d=new Date(v)
  return Number.isNaN(d.getTime())?'—':d.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
}
function icon(sev){
  const s=String(sev||'info').toLowerCase()
  if(['critical','danger','high'].includes(s))return ShieldAlert
  if(['warning','warn','medium'].includes(s))return CircleAlert
  return Info
}

export default function CentralNotificacoesPage(){
  const nav=useNavigate()
  const [items,setItems]=useState([])
  const [unread,setUnread]=useState(0)
  const [filter,setFilter]=useState('todas')
  const [categoria,setCategoria]=useState('todas')
  const [loading,setLoading]=useState(false)
  const [erro,setErro]=useState('')

  async function load(){
    try{
      setLoading(true);setErro('')
      const r=await feedNotificacoesPlatform()
      setItems(Array.isArray(r?.notifications)?r.notifications:[])
      setUnread(Number(r?.unread||0))
    }catch(e){setErro(e.message)}finally{setLoading(false)}
  }
  useEffect(()=>{load()},[])

  async function read(n){
    if(n.read_at)return
    try{
      await marcarNotificacaoPlatformLida(n.id)
      setItems(prev=>prev.map(x=>x.id===n.id?{...x,read_at:new Date().toISOString()}:x))
      setUnread(v=>Math.max(0,v-1))
    }catch{}
  }

  const categorias=useMemo(()=>[...new Set(items.map(x=>String(x.category||'sistema')).filter(Boolean))].sort(),[items])
  const filtered=useMemo(()=>{
    let out=items
    if(filter==='nao-lidas')out=out.filter(x=>!x.read_at)
    if(filter==='alertas')out=out.filter(x=>['critical','danger','high','warning','warn','medium'].includes(String(x.severity||'').toLowerCase()))
    if(categoria!=='todas')out=out.filter(x=>String(x.category||'sistema')===categoria)
    return out
  },[items,filter,categoria])

  async function marcarTodas(){
    const pendentes=items.filter(x=>!x.read_at)
    if(!pendentes.length)return
    setLoading(true)
    try{
      for(const n of pendentes) await marcarNotificacaoPlatformLida(n.id).catch(()=>null)
      const agora=new Date().toISOString()
      setItems(prev=>prev.map(x=>x.read_at?x:{...x,read_at:agora}))
      setUnread(0)
    } finally { setLoading(false) }
  }

  return <div className="v4-notifications-page">
    <section className="v3-heading">
      <div><span className="eyebrow pink">CENTRAL DE NOTIFICAÇÕES · V4</span><h1>Tudo que merece atenção em um só lugar</h1><p>Alertas de sistema, contratos, jornada e demais eventos da plataforma reunidos em um único feed.</p></div>
      <button className="btn-secondary" onClick={load} disabled={loading}><RefreshCw size={15}/>{loading?'Atualizando...':'Atualizar'}</button>
    </section>
    {erro&&<div className="error-box">{erro}</div>}

    <section className="v4-notification-summary">
      <article><BellRing size={20}/><div><span>Não lidas</span><strong>{unread}</strong></div></article>
      <article><Bell size={20}/><div><span>Total no feed</span><strong>{items.length}</strong></div></article>
      <article><CircleAlert size={20}/><div><span>Alertas</span><strong>{items.filter(x=>['critical','danger','high','warning','warn','medium'].includes(String(x.severity||'').toLowerCase())).length}</strong></div></article>
    </section>

    <section className="v4-notification-toolbar">
      <span><Filter size={14}/> Filtrar</span>
      {[
        ['todas','Todas'],['nao-lidas','Não lidas'],['alertas','Alertas']
      ].map(([id,label])=><button key={id} className={filter===id?'active':''} onClick={()=>setFilter(id)}>{label}</button>)}
      <select value={categoria} onChange={e=>setCategoria(e.target.value)}>
        <option value="todas">Todas as categorias</option>
        {categorias.map(c=><option key={c} value={c}>{c}</option>)}
      </select>
      <button onClick={marcarTodas} disabled={!unread||loading}><CheckCircle2 size={14}/> Marcar todas como lidas</button>
    </section>

    <section className="v4-notification-list">
      {filtered.map(n=>{
        const Icon=icon(n.severity)
        return <article key={n.id} className={`v4-notification-item ${n.read_at?'read':'unread'} sev-${String(n.severity||'info').toLowerCase()}`}>
          <span className="v4-notification-icon"><Icon size={18}/></span>
          <div className="v4-notification-copy">
            <div><strong>{n.title||'Notificação'}</strong>{!n.read_at&&<i>nova</i>}</div>
            <p>{n.body||''}</p>
            <small>{n.category||'sistema'} · {when(n.created_at)}</small>
          </div>
          <div className="v4-notification-actions">
            {!n.read_at&&<button onClick={()=>read(n)} title="Marcar como lida"><CheckCircle2 size={16}/></button>}
            {n.link&&<button onClick={()=>{read(n);nav(n.link)}}>Abrir</button>}
          </div>
        </article>
      })}
      {!filtered.length&&<div className="panel v4-notification-empty"><Bell size={28}/><h2>Nenhuma notificação neste filtro</h2><p>Quando a plataforma gerar alertas, eles aparecerão aqui.</p></div>}
    </section>
  </div>
}

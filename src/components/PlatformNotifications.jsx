import { useEffect,useState } from 'react'
import { Bell,Check,ExternalLink,X } from 'lucide-react'
import { feedNotificacoesPlatform,marcarNotificacaoPlatformLida } from '../services/api'
import './PlatformNotifications.css'

export default function PlatformNotifications(){
  const [open,setOpen]=useState(false)
  const [items,setItems]=useState([])
  const [unread,setUnread]=useState(0)

  async function load(){
    try{
      const r=await feedNotificacoesPlatform()
      setItems(r.notifications||[])
      setUnread(Number(r.unread||0))
    }catch{}
  }

  useEffect(()=>{
    load()
    const t=setInterval(load,60000)
    return()=>clearInterval(t)
  },[])

  async function markRead(item){
    if(item.read_at) return
    try{
      await marcarNotificacaoPlatformLida(item.id)
      setItems(prev=>prev.map(x=>x.id===item.id?{...x,read_at:new Date().toISOString()}:x))
      setUnread(v=>Math.max(0,v-1))
    }catch{}
  }

  return <>
    <button type="button" className="platform-bell" title="Notificações da Platform 2027" onClick={()=>{setOpen(true);load()}}>
      <Bell size={17}/>
      {unread>0&&<span>{unread>99?'99+':unread}</span>}
    </button>

    {open&&<div className="platform-note-overlay" onClick={()=>setOpen(false)}>
      <aside className="platform-note-drawer" onClick={e=>e.stopPropagation()}>
        <header>
          <div><span>AVANTE PLATFORM 2027</span><h3>Notificações</h3></div>
          <button onClick={()=>setOpen(false)}><X size={18}/></button>
        </header>

        <div className="platform-note-list">
          {items.length?items.map(item=><article key={item.id} className={'platform-note '+(item.read_at?'read ':'unread ')+(item.severity||'info')}>
            <div className="platform-note-title">
              <div><b>{item.title}</b><small>{item.category} • {new Date(item.created_at).toLocaleString('pt-BR')}</small></div>
              {!item.read_at&&<button title="Marcar como lida" onClick={()=>markRead(item)}><Check size={15}/></button>}
            </div>
            <p>{item.body}</p>
            {item.link&&<a href={item.link} onClick={()=>markRead(item)}><ExternalLink size={13}/>Abrir</a>}
          </article>):<div className="platform-note-empty">Nenhuma notificação da plataforma.</div>}
        </div>
      </aside>
    </div>}
  </>
}

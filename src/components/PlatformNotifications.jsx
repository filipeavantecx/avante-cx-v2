import { useEffect,useState } from 'react'
import { Bell,Check,ExternalLink,X } from 'lucide-react'
import { feedNotificacoesPlatform,marcarNotificacaoPlatformLida } from '../services/api'
import './PlatformNotifications.css'

export default function PlatformNotifications(){
  const [open,setOpen]=useState(false)
  const [items,setItems]=useState([])
  const [unread,setUnread]=useState(0)
  const [toast,setToast]=useState(null)

  async function load(){
    try{
      const r=await feedNotificacoesPlatform()
      const notifications=r.notifications||[]
      setItems(notifications)
      setUnread(Number(r.unread||0))

      const contratoNovo=notifications.find(item=>{
        const meta=item?.metadata||{}
        if(meta?.type!=='CONTRACT_EXPIRY'||item.read_at) return false
        const chave='avante-contract-alert-seen-'+item.id
        return !localStorage.getItem(chave)
      })

      if(contratoNovo){
        localStorage.setItem('avante-contract-alert-seen-'+contratoNovo.id,'1')
        setToast(contratoNovo)
        window.setTimeout(()=>setToast(null),8000)

        try{
          if('Notification' in window && Notification.permission==='granted'){
            new Notification(contratoNovo.title,{
              body:contratoNovo.body,
              tag:'avante-contract-'+contratoNovo.id
            })
          }
        }catch{}
      }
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
    {toast&&<button
      type="button"
      className={'platform-contract-toast '+(toast.severity||'warning')}
      onClick={()=>{setOpen(true);markRead(toast);setToast(null)}}
      title="Abrir central de notificações"
    >
      <span>{toast.severity==='critical'?'Atenção':'Aviso'}</span>
      <strong>{toast.title}</strong>
      <small>{toast.body}</small>
    </button>}

    <button type="button" className="platform-bell" title="Central de notificações" onClick={()=>{setOpen(true);load()}}>
      <Bell size={17}/>
      {unread>0&&<span>{unread>99?'99+':unread}</span>}
    </button>

    {open&&<div className="platform-note-overlay" onClick={()=>setOpen(false)}>
      <aside className="platform-note-drawer" onClick={e=>e.stopPropagation()}>
        <header>
          <div><span>CENTRAL AVANTE CX</span><h3>Notificações</h3></div>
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

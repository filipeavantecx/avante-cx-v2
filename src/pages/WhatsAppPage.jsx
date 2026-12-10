import { useEffect,useState } from 'react'
import { MessageCircle,Search,Send,RefreshCw,Wifi,WifiOff } from 'lucide-react'
import { listarWhatsAppConversas,listarWhatsAppMensagens,enviarWhatsAppMensagem,statusWhatsApp } from '../services/api'
import './WhatsAppPage.css'
import IndividualFinanceTemplate from '../components/IndividualFinanceTemplate'
import {useAuth} from '../context/AuthContext'

function hora(v){
  if(!v) return ''
  const d=new Date(v)
  return Number.isNaN(d.getTime())?'':d.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
}

// O espelho antigo gravou "[Mensagem]" quando o webhook da Meta não trouxe texto.
// Não exibir esse marcador como se fosse a mensagem original do cliente.
function conteudoIndisponivel(valor){
 const b=String(valor||'').trim()
 return b==='[Mensagem]' || b.startsWith('[Conteúdo indisponível:')
}
function conteudoParaLeitura(valor){
 const b=String(valor||'').trim()
 return conteudoIndisponivel(b)
   ? 'Conteúdo não disponibilizado pela API do WhatsApp. Se disponível, consulte a mensagem original no WhatsApp Business.'
   : (b||'Mensagem sem texto')
}

export default function WhatsAppPage(){
  const {user}=useAuth()
  const canSendTemplate=['ADMINISTRADOR','GESTOR'].includes(String(user?.perfil||'').toUpperCase())&&user?.permissoes?.PODE_FINANCEIRO!==false&&user?.permissoes?.PODE_WHATSAPP!==false
  const [conversas,setConversas]=useState([])
  const [selecionada,setSelecionada]=useState(null)
  const [mensagens,setMensagens]=useState([])
  const [busca,setBusca]=useState('')
  const [texto,setTexto]=useState('')
  const [status,setStatus]=useState(null)
  const [erro,setErro]=useState('')
  const [enviando,setEnviando]=useState(false)

  async function carregarConversas(){
    try{
      const r=await listarWhatsAppConversas(busca)
      setConversas(r.conversations||[])
      if(!selecionada && r.conversations?.length) setSelecionada(r.conversations[0])
    }catch(e){setErro(e.message)}
  }

  async function carregarStatus(){
    try{setStatus(await statusWhatsApp())}catch{}
  }

  async function carregarMensagens(c=selecionada){
    if(!c?.wa_id) return
    try{
      const r=await listarWhatsAppMensagens(c.wa_id)
      setMensagens(r.messages||[])
    }catch(e){setErro(e.message)}
  }

  useEffect(()=>{carregarConversas();carregarStatus()},[])
  useEffect(()=>{if(selecionada)carregarMensagens(selecionada)},[selecionada?.wa_id])
  useEffect(()=>{
    const t=setInterval(()=>{carregarConversas();carregarStatus();if(selecionada)carregarMensagens()},15000)
    return()=>clearInterval(t)
  },[selecionada?.wa_id,busca])

  async function enviar(){
    if(!selecionada||!texto.trim()||enviando) return
    setEnviando(true);setErro('')
    try{
      await enviarWhatsAppMensagem({to:selecionada.wa_id,body:texto.trim()})
      setTexto('')
      await carregarMensagens()
      await carregarConversas()
    }catch(e){setErro(e.message)}
    finally{setEnviando(false)}
  }

  return <div className="wa-page">
    <header className="wa-head">
      <div><span className="eyebrow">WHATSAPP BUSINESS PLATFORM</span><h1>Central WhatsApp</h1><p>Conversas e atendimento integrados ao AVANTE CX.</p></div>
      <div className="wa-actions">
        <span className={'wa-status-pill '+(status?.accessTokenConfigured&&status?.phoneNumberConfigured?'ok':'warn')}>
          {status?.accessTokenConfigured&&status?.phoneNumberConfigured?<><Wifi size={14}/> API conectada</>:<><WifiOff size={14}/> Configuração incompleta</>}
        </span>
        <button onClick={()=>{carregarConversas();carregarStatus();carregarMensagens()}}><RefreshCw size={14}/>Atualizar</button>
      </div>
    </header>

    <section className="wa-kpis">
      <article><span>Conversas</span><strong>{status?.counts?.contacts||0}</strong></article>
      <article><span>Mensagens</span><strong>{status?.counts?.messages||0}</strong></article>
      <article><span>Recebidas</span><strong>{status?.counts?.received||0}</strong></article>
      <article><span>Enviadas</span><strong>{status?.counts?.sent||0}</strong></article>
    </section>

    {erro&&<div className="wa-error">{erro}<button onClick={()=>setErro('')}>×</button></div>}

    <section className="wa-grid">
      <aside className="wa-list">
        <div className="wa-search"><Search size={15}/><input value={busca} onChange={e=>setBusca(e.target.value)} onKeyDown={e=>e.key==='Enter'&&carregarConversas()} placeholder="Buscar nome ou telefone"/></div>
        <div className="wa-list-scroll">
          {conversas.length?conversas.map(c=><button key={c.wa_id} className={'wa-contact '+(selecionada?.wa_id===c.wa_id?'active':'')} onClick={()=>setSelecionada(c)}>
            <span className="wa-avatar">{String(c.profile_name||c.wa_id||'?').slice(0,1).toUpperCase()}</span>
            <span className="wa-contact-copy"><b>{c.profile_name||'Contato WhatsApp'}</b><small>+{c.wa_id}</small><p>{conteudoIndisponivel(c.last_message_preview)?'Conteúdo não disponível pela Meta':(c.last_message_preview||'Sem prévia')}</p></span>
            <span className="wa-contact-meta"><time>{hora(c.last_message_at)}</time>{Number(c.unread_count)>0&&<em>{c.unread_count}</em>}</span>
          </button>):<div className="wa-empty"><MessageCircle size={28}/><b>Nenhuma conversa ainda</b><span>As novas mensagens aparecerão aqui.</span></div>}
        </div>
      </aside>

      <div className="wa-chat">
        {selecionada?<><div className="wa-chat-head"><span className="wa-avatar">{String(selecionada.profile_name||selecionada.wa_id||'?').slice(0,1).toUpperCase()}</span><div><b>{selecionada.profile_name||'Contato WhatsApp'}</b><small>+{selecionada.wa_id}</small></div></div>
        <div className="wa-messages">{mensagens.length?mensagens.map(m=><div key={m.id} className={'wa-row '+(m.direction==='OUT'?'out':'in')}><div className={'wa-bubble '+(conteudoIndisponivel(m.body)?'wa-bubble-unavailable':'')}><p>{conteudoParaLeitura(m.body)}</p><span>{hora(m.message_at)}{m.direction==='OUT'?' • '+(m.status||'enviada'):''}</span></div></div>):<div className="wa-empty">Nenhuma mensagem registrada.</div>}</div>
        {canSendTemplate&&<IndividualFinanceTemplate key={selecionada.wa_id} waId={selecionada.wa_id} onSent={()=>{carregarConversas();carregarMensagens()}}/>}
        <div className="wa-compose"><textarea value={texto} onChange={e=>setTexto(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();enviar()}}} placeholder="Digite sua mensagem..."/><button onClick={enviar} disabled={!texto.trim()||enviando}><Send size={17}/>{enviando?'Enviando...':'Enviar'}</button></div>
        </>:<div className="wa-empty wa-center"><MessageCircle size={40}/><h2>Central WhatsApp</h2><span>Selecione uma conversa para começar.</span></div>}
      </div>
    </section>
  </div>
}

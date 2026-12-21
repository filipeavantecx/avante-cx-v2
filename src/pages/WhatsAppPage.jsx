import { useEffect,useState } from 'react'
import { MessageCircle,Search,Send,RefreshCw,Wifi,WifiOff,ContactRound,Clock,CheckCheck,Check,AlertTriangle,Shield } from 'lucide-react'
import { listarWhatsAppConversas,listarWhatsAppMensagens,enviarWhatsAppMensagem,statusWhatsApp } from '../services/api'
import './WhatsAppPage.css'
import IndividualFinanceTemplate from '../components/IndividualFinanceTemplate'
import {useAuth} from '../context/AuthContext'
import ConnectThemeSelector,{useConnectTheme} from '../components/ConnectThemeSelector'
import {previewConversations,previewMessages,previewStatus} from '../utils/connectPreview.js'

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

function initials(name){return String(name||'?').trim().split(/\s+/).slice(0,2).map(x=>x.charAt(0)).join('').toUpperCase()||'?'}
const statusLabel={sent:'Enviada',delivered:'Entregue',read:'Lida',failed:'Falhou',queued:'Na fila',blocked:'Bloqueada',requires_reconciliation:'Revisão necessária'}
function MessageStatus({status}){const key=String(status||'').toLowerCase();return <span className={'wa-delivery wa-delivery-'+key}>{key==='delivered'||key==='read'?<CheckCheck size={14}/>:key==='sent'?<Check size={14}/>:key==='failed'?<AlertTriangle size={13}/>:null}{statusLabel[key]||'Status não informado'}</span>}
export default function WhatsAppPage({preview=false}){
  const {user}=useAuth()||{}
  const themeUser=preview?'preview':user?.id
  const {theme}=useConnectTheme(themeUser)
  const canSendTemplate=['ADMINISTRADOR','GESTOR'].includes(String(user?.perfil||'').toUpperCase())&&user?.permissoes?.PODE_FINANCEIRO!==false&&user?.permissoes?.PODE_WHATSAPP!==false
  const [conversas,setConversas]=useState([])
  const [filtro,setFiltro]=useState('all')
  const [mobileChat,setMobileChat]=useState(false)
  const [selecionada,setSelecionada]=useState(null)
  const [mensagens,setMensagens]=useState([])
  const [busca,setBusca]=useState('')
  const [texto,setTexto]=useState('')
  const [status,setStatus]=useState(null)
  const [erro,setErro]=useState('')
  const [enviando,setEnviando]=useState(false)

  async function carregarConversas(){
    if(preview){const q=busca.trim().toLowerCase();const rows=previewConversations.filter(c=>!q||String(c.profile_name+' '+c.wa_id).toLowerCase().includes(q));setConversas(rows);if(!selecionada&&rows.length)setSelecionada(rows[0]);return}
    try{
      const r=await listarWhatsAppConversas(busca)
      setConversas(r.conversations||[])
      if(!selecionada && r.conversations?.length) setSelecionada(r.conversations[0])
    }catch(e){setErro(e.message)}
  }

  async function carregarStatus(){
    if(preview){setStatus(previewStatus);return}
    try{setStatus(await statusWhatsApp())}catch{}
  }

  async function carregarMensagens(c=selecionada){
    if(!c?.wa_id) return
    if(preview){setMensagens(previewMessages[c.wa_id]||[]);return}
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
    if(preview||!selecionada||!texto.trim()||enviando) return
    setEnviando(true);setErro('')
    try{
      await enviarWhatsAppMensagem({to:selecionada.wa_id,body:texto.trim()})
      setTexto('')
      await carregarMensagens()
      await carregarConversas()
    }catch(e){setErro(e.message)}
    finally{setEnviando(false)}
  }

  const shown=filtro==='unread'?conversas.filter(c=>Number(c.unread_count)>0):conversas
  const pick=c=>{if(selecionada?.wa_id!==c.wa_id){setMensagens([]);setTexto('');setSelecionada(c)}setMobileChat(true)}
  return <div className="wa-page" data-connect-theme={theme} data-mobile-chat={mobileChat?'yes':'no'}>
    <header className="wa-head">
      <div><span className="wa-brand">AVANTE <b>Connect</b></span><h1>Central de Notificações</h1><p>{preview?'Prévia visual · dados fictícios · envios bloqueados':'Conversas e atendimento integrados ao AVANTE CX.'}</p></div>
      <div className="wa-actions"><ConnectThemeSelector compact userId={themeUser}/>
        <span className={'wa-status-pill '+(status?.accessTokenConfigured&&status?.phoneNumberConfigured?'ok':'warn')}>
          {preview?<><Shield size={14}/> Simulação isolada</>:status?.accessTokenConfigured&&status?.phoneNumberConfigured?<><Wifi size={14}/> API conectada</>:<><WifiOff size={14}/> Configuração incompleta</>}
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
        <div className="wa-list-title"><h2>Caixa de entrada</h2><span>{conversas.length}</span></div><div className="wa-filters" role="group" aria-label="Filtrar conversas"><button type="button" aria-pressed={filtro==='all'} onClick={()=>setFiltro('all')}>Todas</button><button type="button" aria-pressed={filtro==='unread'} onClick={()=>setFiltro('unread')}>Não lidas</button></div><div className="wa-search"><Search size={15}/><input value={busca} onChange={e=>setBusca(e.target.value)} onKeyDown={e=>e.key==='Enter'&&carregarConversas()} placeholder="Buscar nome ou telefone"/></div>
        <div className="wa-list-scroll">
          {shown.length?shown.map(c=><button key={c.wa_id} className={'wa-contact '+(selecionada?.wa_id===c.wa_id?'active':'')} onClick={()=>pick(c)}>
            <span className="wa-avatar">{initials(c.profile_name||c.wa_id)}</span>
            <span className="wa-contact-copy"><b>{c.profile_name||'Contato WhatsApp'}</b><small>{preview?'Contato fictício':'+'+c.wa_id}</small><p>{conteudoIndisponivel(c.last_message_preview)?'Conteúdo não disponível pela Meta':(c.last_message_preview||'Sem prévia')}</p></span>
            <span className="wa-contact-meta"><time>{hora(c.last_message_at)}</time>{Number(c.unread_count)>0&&<em>{c.unread_count}</em>}</span>
          </button>):<div className="wa-empty"><MessageCircle size={28}/><b>Nenhuma conversa neste filtro</b><span>As novas mensagens aparecerão aqui.</span></div>}
        </div>
      </aside>

      <div className="wa-chat">
        {selecionada?<><div className="wa-chat-head"><button type="button" className="wa-back" onClick={()=>setMobileChat(false)}>← Conversas</button><span className="wa-avatar">{initials(selecionada.profile_name||selecionada.wa_id)}</span><div><b>{selecionada.profile_name||'Contato WhatsApp'}</b><small>{preview?'Contato fictício':'+'+selecionada.wa_id}</small></div></div>
        <div className="wa-messages">{mensagens.length?mensagens.map(m=><div key={m.id} className={'wa-row '+(m.direction==='OUT'?'out':'in')}><div className={'wa-bubble '+(conteudoIndisponivel(m.body)?'wa-bubble-unavailable':'')}><p>{conteudoParaLeitura(m.body)}</p><span>{hora(m.message_at)}{m.direction==='OUT'&&<MessageStatus status={m.status}/>}</span></div></div>):<div className="wa-empty">Nenhuma mensagem registrada.</div>}</div>
        {!preview&&canSendTemplate&&<IndividualFinanceTemplate key={selecionada.wa_id} waId={selecionada.wa_id} onSent={()=>{carregarConversas();carregarMensagens()}}/>}
        <div className="wa-compose"><textarea value={texto} onChange={e=>setTexto(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();enviar()}}} disabled={preview} placeholder={preview?"Envios desativados na prévia":"Digite sua mensagem..."}/><button onClick={enviar} disabled={preview||!texto.trim()||enviando}><Send size={17}/>{enviando?'Enviando...':'Enviar'}</button></div>
        </>:<div className="wa-empty wa-center"><MessageCircle size={40}/><h2>AVANTE Connect</h2><span>Selecione uma conversa para começar.</span></div>}
      </div>
      <aside className="wa-inspector" aria-label="Informações do contato">
      <h2><ContactRound size={17}/> Dados do contato</h2>
      {selecionada?<><div className="wa-contact-card"><span className="wa-avatar wa-avatar-lg">{initials(selecionada.profile_name||selecionada.wa_id)}</span><strong>{selecionada.profile_name||'Contato WhatsApp'}</strong><small>{preview?'Contato fictício':'+'+selecionada.wa_id}</small></div>
      <section><h3><Clock size={15}/> Histórico</h3><dl><dt>Mensagens registradas</dt><dd>{mensagens.length}</dd><dt>Última atividade</dt><dd>{hora(selecionada.last_message_at)||'Não informada'}</dd></dl></section>
      <section><h3><Shield size={15}/> Consentimento e envio</h3><p>{preview?'Envios desativados nesta demonstração.':'A elegibilidade e o consentimento são verificados no fluxo autorizado de envio de modelos.'}</p></section></>:<p>Selecione uma conversa para consultar os dados disponíveis.</p>}
      </aside>
    </section>
  </div>
}

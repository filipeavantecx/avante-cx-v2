import { useEffect,useState,useRef } from 'react'
import { MessageCircle,Search,Send,RefreshCw,Wifi,WifiOff,ContactRound,Clock,CheckCheck,Check,AlertTriangle,Shield,Download,Megaphone,FileText,Truck,History,Info,Tag,CalendarDays,Wallet,Settings,Inbox,Layers,ChevronDown } from 'lucide-react'
import { listarWhatsAppConversas,listarWhatsAppMensagens,enviarWhatsAppMensagem,statusWhatsApp,apiFetch,criarTicketSsoPlatform,baixarAnexoConnect } from '../services/api'
import './WhatsAppPage.css'
import IndividualFinanceTemplate from '../components/IndividualFinanceTemplate'
import {useAuth} from '../context/AuthContext'
import ConnectThemeSelector,{useConnectTheme} from '../components/ConnectThemeSelector'
import {previewConversations,previewMessages,previewStatus,previewDetails} from '../utils/connectPreview.js'

import {visibleConversations,latestOutbound,deliveryFacts,mediaType,sourceLabel,deliveryLabel} from '../utils/connectDetails.js'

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
function MessageStatus({status}){const key=String(status||'').toLowerCase();return <span className={'wa-delivery wa-delivery-'+key}>{key==='delivered'||key==='read'?<CheckCheck size={14}/>:key==='sent'?<Check size={14}/>:key==='failed'?<AlertTriangle size={13}/>:null}{deliveryLabel(key)}</span>}
export default function WhatsAppPage({preview=false}){
  const {user}=useAuth()||{}
  const themeUser=preview?'preview':user?.id
  const {theme}=useConnectTheme(themeUser)
  const canSendTemplate=['ADMINISTRADOR','GESTOR'].includes(String(user?.perfil||'').toUpperCase())&&user?.permissoes?.PODE_FINANCEIRO!==false&&user?.permissoes?.PODE_WHATSAPP!==false
  const [conversas,setConversas]=useState([])
  const [filtro,setFiltro]=useState('all')
  const [details,setDetails]=useState(null)
  const [inspector,setInspector]=useState(false)
  const [historyOpen,setHistoryOpen]=useState(false)
  const [metricsOpen,setMetricsOpen]=useState(false)
  const activeContact=useRef(null)
  const sending=useRef(false)
  const [mobileChat,setMobileChat]=useState(false)
  const [selecionada,setSelecionada]=useState(null)
  const [mensagens,setMensagens]=useState([])
  const [busca,setBusca]=useState('')
  const [texto,setTexto]=useState('')
  const [status,setStatus]=useState(null)
  const [erro,setErro]=useState('')
  const [enviando,setEnviando]=useState(false)
  const [downloading,setDownloading]=useState(null)

  async function carregarConversas(){
    if(preview){const q=busca.trim().toLowerCase();const rows=previewConversations.filter(c=>!q||String(c.profile_name+' '+c.wa_id).toLowerCase().includes(q));setConversas(rows);if(!selecionada&&rows.length){activeContact.current=rows[0].wa_id;setSelecionada(rows[0])};return}
    try{
      const r=await listarWhatsAppConversas(busca)
      setConversas(r.conversations||[])
      if(!selecionada && r.conversations?.length){activeContact.current=r.conversations[0].wa_id;setSelecionada(r.conversations[0])}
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
      if(activeContact.current===c.wa_id)setMensagens(r.messages||[])
    }catch(e){setErro(e.message)}
  }

  useEffect(()=>{carregarConversas();carregarStatus()},[])
  useEffect(()=>{
    if(!selecionada)return
    activeContact.current=selecionada.wa_id
    carregarMensagens(selecionada)
    let current=true
    setDetails(null)
    const load=async()=>{
      if(preview){setDetails(previewDetails[selecionada.wa_id]||{contact:'unverified'});return}
      if(!canSendTemplate)return
      try{const result=await apiFetch('/whatsapp/conversations/'+encodeURIComponent(selecionada.wa_id)+'/connect-details',{cache:'no-store'});if(current)setDetails(result)}
      catch{if(current)setDetails({unavailable:true})}
    }
    load();const timer=setInterval(load,60000)
    return()=>{current=false;clearInterval(timer)}
  },[selecionada?.wa_id,canSendTemplate,preview])
  useEffect(()=>{
    const t=setInterval(()=>{carregarConversas();carregarStatus();if(selecionada)carregarMensagens()},15000)
    return()=>clearInterval(t)
  },[selecionada?.wa_id,busca])

  async function enviar(){
    if(preview||!selecionada||!texto.trim()||enviando||sending.current) return
    sending.current=true
    setEnviando(true);setErro('')
    try{
      await enviarWhatsAppMensagem({to:selecionada.wa_id,body:texto.trim()})
      setTexto('')
      await carregarMensagens()
      await carregarConversas()
    }catch(e){setErro(e.message)}
    finally{sending.current=false;setEnviando(false)}
  }

  async function abrirEventos(){if(preview)return;try{const r=await criarTicketSsoPlatform("avante-eventos");if(r?.url)window.location.href=r.url}catch(e){setErro(e.message)}}
  async function baixar(m){
    if(downloading||!selecionada)return
    setDownloading(m.id)
    try{
      let file;
      if(preview){const {jsPDF}=await import('jspdf');const doc=new jsPDF();doc.setFontSize(18);doc.text('AVANTE Connect - documento ficticio',20,25);doc.setFontSize(12);doc.text('Demonstracao sem validade. Nenhuma cobranca real.',20,38);file={blob:doc.output('blob'),name:'AVANTE_demonstracao.pdf'}}
      else {if(!canSendTemplate||m.media_lookup!==true)return;file=await baixarAnexoConnect(selecionada.wa_id,m.id)}
      const url=URL.createObjectURL(file.blob),a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
    }catch(e){setErro(e.message)}finally{setDownloading(null)}
  }
  const shown=visibleConversations(conversas,filtro)
  const selected=conversas.find(c=>c.wa_id===selecionada?.wa_id)||selecionada
  const outbound=mensagens.filter(m=>m.direction==='OUT')
  const last=latestOutbound(mensagens), facts=deliveryFacts(last)
  const origins=[...new Set(mensagens.map(m=>sourceLabel(m.source_system)).filter(Boolean))]
  const consent=details?.consent
  const central=preview?(selecionada?.wa_id==='demo-lucas'?{status:'blocked',stop:true,purpose:'financeiro'}:{status:'recorded',stop:false,purpose:'financeiro'}):details?.central
  const originNames={PRESENCIAL:'Presencial',FORMULARIO:'Formulário',WHATSAPP:'WhatsApp',EMAIL:'E-mail',CONTRATO:'Contrato'}
  const pick=c=>{if(selecionada?.wa_id!==c.wa_id){activeContact.current=c.wa_id;setMensagens([]);setDetails(null);setTexto('');setSelecionada(c)}setMobileChat(true);setInspector(false)}
  return <div className="wa-page" data-connect-theme={theme} data-mobile-chat={mobileChat?'yes':'no'} data-inspector={inspector?'yes':'no'}>
    <nav className="wa-top-nav" aria-label="Navegação AVANTE Connect"><strong className="wa-wordmark"><span>▲</span> AVANTE <b>Connect</b></strong><div className="wa-nav-links"><button type="button" aria-current="page" onClick={()=>{setFiltro('all');setMobileChat(false);setInspector(false)}}><Layers size={17}/>Central de Notificações</button><button type="button" onClick={()=>{setFiltro('unread');setMobileChat(false);setInspector(false)}}><Inbox size={17}/>Caixa de entrada</button>{!preview&&<>{user?.permissoes?.PODE_AGENDA===true&&<a href="/agenda"><CalendarDays size={17}/>Agenda</a>}{['ADMINISTRADOR','GESTOR'].includes(String(user?.perfil||'').toUpperCase())&&<><button type="button" onClick={abrirEventos}><CalendarDays size={17}/>Eventos</button><a href="/financeiro"><Wallet size={17}/>Financeiro</a><a href="https://eventos.avantecx.com.br/painel/marketing" target="_blank" rel="noopener noreferrer"><Megaphone size={17}/>Marketing</a><a href="/platform-2027"><Layers size={17}/>Plataforma</a><a href="/configuracoes"><Settings size={17}/>Configurações</a></>}</>}{preview&&<button disabled title="Disponível no sistema autenticado"><Megaphone size={17}/>Marketing</button>}</div></nav>
    <header className="wa-head">
      <div><span className="wa-brand">AVANTE <b>Connect</b></span><h1>Central de Notificações</h1><p>{preview?'Prévia visual · dados fictícios · envios bloqueados':'Conversas e atendimento integrados ao AVANTE CX.'}</p></div>
      <div className="wa-actions"><ConnectThemeSelector compact userId={themeUser}/>
        <span className={'wa-status-pill '+(status?.accessTokenConfigured&&status?.phoneNumberConfigured?'ok':'warn')}>
          {preview?<><Shield size={14}/> Simulação isolada</>:status?.accessTokenConfigured&&status?.phoneNumberConfigured?<><Wifi size={14}/> API conectada</>:<><WifiOff size={14}/> Configuração incompleta</>}
        </span>
        <button onClick={()=>{carregarConversas();carregarStatus();carregarMensagens()}}><RefreshCw size={14}/>Atualizar</button>
      </div>
    </header>

    <button className="wa-metrics-toggle" type="button" aria-expanded={metricsOpen} onClick={()=>setMetricsOpen(v=>!v)}>Indicadores <ChevronDown size={14}/></button>
    {metricsOpen&&<section className="wa-kpis">
      <article><span>Conversas</span><strong>{status?.counts?.contacts||0}</strong></article>
      <article><span>Mensagens</span><strong>{status?.counts?.messages||0}</strong></article>
      <article><span>Recebidas</span><strong>{status?.counts?.received||0}</strong></article>
      <article><span>Enviadas</span><strong>{status?.counts?.sent||0}</strong></article>
    </section>}

    {erro&&<div className="wa-error">{erro}<button onClick={()=>setErro('')}>×</button></div>}

    <section className="wa-grid">
      <aside className="wa-list">
        <div className="wa-list-title"><h2>Fila de mensagens</h2><span>{conversas.length}</span></div><div className="wa-filters" role="group" aria-label="Filtrar conversas">{[['all','Todas'],['active','Ativas'],['pending','Pendentes'],['complete','Concluídas'],['unread','Não lidas']].map(([id,label])=><button type="button" key={id} aria-pressed={filtro===id} onClick={()=>setFiltro(id)}>{label}</button>)}</div><small className="wa-filter-note">{({all:'Concluídas = última entrega confirmada; não encerra a conversa.',active:'Última mensagem recebida.',pending:'Último envio sem entrega confirmada ou com falha.',complete:'Último envio entregue ou lido.',unread:'Mensagens ainda não abertas.'})[filtro]}</small><div className="wa-search"><Search size={15}/><input value={busca} onChange={e=>setBusca(e.target.value)} onKeyDown={e=>e.key==='Enter'&&carregarConversas()} placeholder="Buscar nome ou telefone"/></div>
        <div className="wa-list-scroll">
          {shown.length?shown.map(c=><button key={c.wa_id} className={'wa-contact '+(selecionada?.wa_id===c.wa_id?'active':'')} onClick={()=>pick(c)}>
            <span className="wa-avatar">{initials(c.profile_name||c.wa_id)}</span>
            <span className="wa-contact-copy"><b>{c.profile_name||'Contato WhatsApp'}</b><small>{preview?'Contato fictício':'+'+c.wa_id}</small><p>{conteudoIndisponivel(c.last_message_preview)?'Conteúdo não disponível pela Meta':(c.last_message_preview||'Sem prévia')}</p></span>
            <span className="wa-contact-meta"><time>{hora(c.last_message_at)}</time>{Number(c.unread_count)>0&&<em>{c.unread_count}</em>}</span>
          </button>):<div className="wa-empty"><MessageCircle size={28}/><b>Nenhuma conversa neste filtro</b><span>As novas mensagens aparecerão aqui.</span></div>}
        </div>
      </aside>

      <div className="wa-chat">
        {selecionada?<><div className="wa-chat-head"><button type="button" className="wa-back" onClick={()=>setMobileChat(false)}>← Conversas</button><span className="wa-avatar">{initials(selecionada.profile_name||selecionada.wa_id)}</span><div><b>{selecionada.profile_name||'Contato WhatsApp'}</b><small>{preview?'Contato fictício':'+'+selecionada.wa_id}</small><div className="wa-tags">{details?.contact==='verified'&&<span>Cliente</span>}{origins.map(o=><span key={o}>{o}</span>)}</div></div><button className="wa-details-toggle" type="button" aria-expanded={inspector} onClick={()=>setInspector(v=>!v)}><Info size={17}/>Detalhes</button></div>
        <div className="wa-messages">{mensagens.length?mensagens.map(m=><div key={m.id} className={'wa-row '+(m.direction==='OUT'?'out':'in')}><div className={'wa-bubble '+(conteudoIndisponivel(m.body)?'wa-bubble-unavailable':'')}>{m.direction==='OUT'&&<strong className="wa-sender">{sourceLabel(m.source_system)||'AVANTE Connect'}</strong>}<p>{conteudoParaLeitura(m.body)}</p>{mediaType(m)&&<div className="wa-attachment"><FileText size={22}/><div><b>{mediaType(m)}</b><small>{preview&&m.attachmentName?m.attachmentName:m.media_lookup?'Consultar arquivo original na Central':'Arquivo original não disponibilizado pelo espelho'}</small></div>{(preview&&m.attachmentName||!preview&&canSendTemplate&&m.media_lookup===true)&&<button type="button" className="wa-download" disabled={downloading!==null} onClick={()=>baixar(m)} aria-label="Baixar anexo"><Download size={16}/>{downloading===m.id?"Consultando…":"Baixar"}</button>}</div>}<span>{hora(m.message_at)}{m.direction==='OUT'&&<MessageStatus status={m.status}/>}</span></div></div>):<div className="wa-empty">Nenhuma mensagem registrada.</div>}</div>
        {!preview&&canSendTemplate&&<IndividualFinanceTemplate key={selecionada.wa_id} waId={selecionada.wa_id} onSent={()=>{carregarConversas();carregarMensagens()}}/>}
        <div className="wa-compose"><textarea value={texto} onChange={e=>setTexto(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();enviar()}}} disabled={preview} placeholder={preview?"Envios desativados na prévia":"Digite sua mensagem..."}/><button onClick={enviar} disabled={preview||!texto.trim()||enviando}><Send size={17}/>{enviando?'Enviando...':'Enviar'}</button></div>
        </>:<div className="wa-empty wa-center"><MessageCircle size={40}/><h2>AVANTE Connect</h2><span>Selecione uma conversa para começar.</span></div>}
      </div>
      <aside className="wa-inspector" aria-label="Informações do contato">
      <div className="wa-inspector-heading"><h2><ContactRound size={17}/> Contato</h2><button type="button" className="wa-close-details" onClick={()=>setInspector(false)}>Fechar</button></div>
      {selected?<><div className="wa-contact-card"><span className="wa-avatar wa-avatar-lg">{initials(selected.profile_name||selected.wa_id)}</span><div><strong>{selected.profile_name||'Contato WhatsApp'}</strong><small>{preview?'Contato fictício':'+'+selected.wa_id}</small><div className="wa-tags">{details?.contact==='verified'&&<span>Cliente</span>}{origins.map(o=><span key={o}>{o}</span>)}</div></div></div>
      <section><h3><Shield size={17}/> Compliance e consentimento</h3><div className={'wa-consent '+(consent?.status==='verified'?'verified':'')}><Shield size={17}/>{consent?.status==='verified'?'Aceite CRM comprovado':consent?.status==='revoked'?'Revogado no CRM':details?.unavailable?'Consulta indisponível':'Consentimento não verificado'}</div><dl><dt>Origem do consentimento</dt><dd>{originNames[consent?.origin]||'Não informada'}</dd><dt>Finalidade</dt><dd>{consent?.purpose||'Não comprovada'}</dd>{consent?.recordedAt&&<><dt>Registrado em</dt><dd>{hora(consent.recordedAt)}</dd></>}{consent?.term&&<><dt>Versão do termo</dt><dd>{consent.term}</dd></>}</dl><div className={'wa-consent '+(central?.status==='recorded'?'verified':'')}><Shield size={16}/>{central?.status==='blocked'?'STOP ativo na Central':central?.status==='revoked'?'Consentimento revogado na Central':central?.status==='recorded'?'Registro financeiro na Central':central?.status==='unverified'?'Sem registro financeiro comprovado':'Central não verificada'}</div><dl><dt>Bloqueio STOP</dt><dd>{central?.stop===true?'Ativo':central?.stop===false?'Não registrado na consulta':'Não verificado'}</dd>{central?.recordedAt&&<><dt>Registro financeiro Central</dt><dd>{hora(central.recordedAt)}</dd></>}</dl><p>{preview?'Simulação, sem autorização real.':'Consulta da finalidade financeira do CRM. A elegibilidade é revalidada no envio; não comprova autorização de marketing ou eventos.'}</p></section>
      <section><h3><Truck size={17}/> Detalhes da entrega</h3><dl className="wa-facts"><dt>Último envio</dt><dd>{last?hora(last.message_at):'Nenhum'}</dd><dt>Status</dt><dd>{last?<MessageStatus status={last.status}/>:'Não informado'}</dd><dt>Entrega</dt><dd>{facts.delivery}</dd><dt>Leitura</dt><dd>{facts.reading}</dd></dl></section>
      <section><h3><History size={17}/> Histórico de envio</h3>{outbound.length===0?<p>Nenhum envio registrado.</p>:<><div className="wa-send-history">{[...outbound].reverse().slice(0,historyOpen?100:4).map(m=><article key={m.id}><time>{hora(m.message_at)}</time><span>{mediaType(m)||sourceLabel(m.source_system)|| (m.message_type==='template'?'Modelo':'Mensagem')}</span><MessageStatus status={m.status}/></article>)}</div>{outbound.length>4&&<button type="button" className="wa-history-more" onClick={()=>setHistoryOpen(!historyOpen)}>{historyOpen?'Mostrar menos':'Ver mais envios'}</button>}</>}<p>{mensagens.length} mensagens nesta consulta · até 500 registros.</p></section>
      </>:<p>Selecione uma conversa para consultar os dados disponíveis.</p>}
      </aside>
    </section>
  </div>
}

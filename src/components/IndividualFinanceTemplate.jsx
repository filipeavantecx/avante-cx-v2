import {useState,useRef} from 'react'
import {apiFetch} from '../services/api'
const brl=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v)
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('/'):v||'—'
const labels={
 FEATURE_DISABLED:'Recurso ainda não liberado.',PERMISSION_DENIED:'Somente Gestão ou Administração com permissão financeira e WhatsApp.',
 CONTACT_NOT_UNIQUE:'O contato precisa estar vinculado de forma inequívoca ao cadastro atual do cliente.',
 INVOICE_NOT_OPEN_OR_NOT_DUE:'Cobrança não está aberta ou ainda não venceu.',INVOICE_NOT_FOUND:'Cobrança não localizada para este contato.',
 CONSENT_NOT_VERIFIED:'Consentimento financeiro vigente não verificado.',CRM_CONSENT_BLOCKED:'Preferências de comunicação bloqueiam o envio.',
 CENTRAL_STOP_ACTIVE:'Contato bloqueado por STOP. O envio não será realizado.',CENTRAL_CONSENT_REVOKED:'Consentimento revogado na Central.',
 CENTRAL_CONSENT_NOT_VERIFIED:'Autorização vigente não confirmada na Central.',BANK_NOT_VERIFIED:'Cobrança não confirmada como aberta no Banco Inter.',
 BANK_PAYMENT_DATA_UNAVAILABLE:'Dados para pagamento ainda indisponíveis.',PAYMENT_LINK_UNAVAILABLE:'Não foi possível gerar um link seguro para esta cobrança.',
 CONTACT_MISMATCH:'Telefone do cliente e cobrança não conferem.',RECENT_OR_UNRESOLVED_REMINDER:'Existe uma tentativa pendente de conciliação ou uma prévia já utilizada. Consulte o histórico antes de continuar.',REMINDER_LIMIT_REACHED:'Limite de dois avisos por cobrança nas últimas 24 horas atingido.',
 META_TEMPLATE_NOT_APPROVED:'Modelo não confirmado como aprovado pela Meta.',CENTRAL_DISPATCH_DISABLED:'Envio desabilitado na Central de Notificações.',
 PREVIEW_EXPIRED_OR_CHANGED:'Prévia expirada ou dados alterados. Gere uma nova prévia antes de confirmar.',PREVIEW_CHANGED:'Modelo alterado na Meta. Consulte novamente.',
 ORIGIN_NOT_VERIFIED:'A Central não confirmou os dados atuais da cobrança.',AUDIT_WRITE_FAILED:'Não foi possível registrar a auditoria; envio não iniciado.',
 CENTRAL_RESULT_UNCERTAIN:'Resultado incerto. Consulte o histórico e não repita o envio.',MANUAL_RESULT_UNCERTAIN_NO_RETRY:'Resultado incerto. Não reenvie.',
 AUDIT_UPDATE_UNCERTAIN:'Resultado não conciliado. Consulte o status antes de qualquer ação.',NO_CENTRAL_RECORD_NO_RETRY:'Ainda não há registro central conciliado; não repita o envio.'
}
const stateNames={queued:'Na fila',accepted:'Aceito pela Meta',sent:'Enviado',delivered:'Entregue',read:'Lido',failed:'Falhou',blocked:'Bloqueado',requires_reconciliation:'Em conciliação',REQUESTED:'Solicitado',UNCERTAIN:'Em conciliação',CENTRAL_RECORDED:'Registrado na Central',DENIED:'Negado'}
const detail=r=>labels[r?.reason]||'Operação não concluída. Consulte a Central antes de repetir.'
export default function IndividualFinanceTemplate({waId,onSent}){
 const [open,setOpen]=useState(false),[list,setList]=useState([]),[history,setHistory]=useState([]),[invoice,setInvoice]=useState(''),[preview,setPreview]=useState(null),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const guard=useRef(false),base='/whatsapp/individual-finance/'+encodeURIComponent(waId)
 async function run(fn){if(guard.current)return;guard.current=true;setBusy(true);try{await fn()}catch(e){setMessage(detail(e.data))}finally{guard.current=false;setBusy(false)}}
 async function load(){const r=await apiFetch(base,{cache:'no-store'});setList(r.invoices||[]);setHistory(r.history||[])}
 async function show(){setOpen(true);setMessage('');await run(load)}
 async function previewNow(){setPreview(null);setConfirmed(false);setMessage('');await run(async()=>{
  const r=await apiFetch(base+'/preview',{method:'POST',body:JSON.stringify({receberId:invoice})});setPreview(r)
 })}
 async function send(){if(!preview||!confirmed)return;if(Date.now()>=preview.expiresAt){setPreview(null);setConfirmed(false);setMessage('Prévia expirada. Gere novamente.');return;}setMessage('');await run(async()=>{
  // Consume the preview before dispatch. A new attempt always requires server eligibility.
  setConfirmed(false);setPreview(null)
  try{
   const r=await apiFetch(base+'/confirm',{method:'POST',body:JSON.stringify({receberId:invoice,previewToken:preview.previewToken,previewDigest:preview.previewDigest,confirmar:true})})
   setMessage('Status: '+(stateNames[r.status]||r.status)+'. '+(r.status==='read'?'Leitura confirmada.':r.status==='delivered'?'Entrega confirmada.':'A solicitação não comprova entrega.'))
  }catch(e){setMessage(detail(e.data)+' Consulte o histórico; não reenvie.')}
  finally{setPreview(null);try{await load()}catch{}onSent?.()}
 })}
 async function refresh(eventId){setMessage('');await run(async()=>{
  const r=await apiFetch(base+'/status',{method:'POST',body:JSON.stringify({eventId})})
  setMessage('Status: '+(stateNames[r.status]||r.status)+(r.reason?' · '+detail(r):''));await load();onSent?.()
 })}
 if(!open)return <div style={{padding:'8px 14px',borderTop:'1px solid rgba(128,128,128,.2)'}}><button type="button" onClick={show}>Enviar modelo aprovado</button></div>
 const chosen=list.find(x=>x.id===invoice);
 return <section aria-label="Envio individual de modelo aprovado" style={{padding:14,borderTop:'1px solid rgba(128,128,128,.3)',display:'grid',gap:12,maxHeight:'min(52vh,570px)',overflowY:'auto'}}>
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}><div><strong>Enviar modelo aprovado</strong><small style={{display:'block',opacity:.8}}>Financeiro · WhatsApp Meta</small></div><button type="button" disabled={busy} onClick={()=>{setOpen(false);setPreview(null);setConfirmed(false);setMessage('')}}>Fechar</button></div>
  <label>Modelo<select value="financeiro_vencimento" disabled style={{display:'block',width:'100%',padding:8}}><option value="financeiro_vencimento">Lembrete de pagamento · avante_lembrete_vencimento</option></select></label>
  <label>Cobrança em aberto (vencida ou vence hoje)<select disabled={busy} value={invoice} onChange={e=>{setInvoice(e.target.value);setPreview(null);setConfirmed(false);setMessage('')}} style={{display:'block',width:'100%',padding:8}}>
   <option value="">Selecione uma cobrança</option>{list.map(x=><option key={x.id} value={x.id}>{x.name} · {x.id} · {date(x.due)} · {brl(x.balance)}</option>)}</select></label>
  {!list.length&&!busy&&<small>Nenhuma cobrança elegível encontrada ou consulta indisponível.</small>}
  {chosen&&<div style={{display:'flex',gap:12,flexWrap:'wrap'}}><strong>Saldo: {brl(chosen.balance)}</strong><span>Vencimento: {date(chosen.due)}</span></div>}
  <button type="button" disabled={busy||!invoice} onClick={previewNow}>{busy?'Consultando…':'Gerar prévia e validar elegibilidade'}</button>
  {preview&&<div style={{display:'grid',gap:8,border:'1px solid rgba(128,128,128,.4)',borderRadius:10,padding:12}}>
   <strong>Prévia do modelo aprovado na Meta</strong><small>Destinatário: +{preview.recipient} · {preview.language}</small><div style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'rgba(128,128,128,.12)',padding:12,borderRadius:8}}>{preview.text}</div>
   <small>Prévia válida por cinco minutos. O link é gerado para a cobrança existente. A Central revalida consentimento, STOP e situação bancária antes do envio.</small>
   <label style={{display:'flex',gap:8,alignItems:'flex-start'}}><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/><span>Confirmo o envio de uma única mensagem ao destinatário e à cobrança selecionados.</span></label>
   <button type="button" disabled={!confirmed||busy} onClick={send}>Confirmar envio individual</button>
  </div>}
  {message&&<p role="status" style={{margin:0,padding:10,background:'rgba(128,128,128,.12)',borderRadius:8}}>{message}</p>}
  <small>Até dois avisos por cobrança em 24 horas, incluindo avisos automáticos recentes. Cada envio exige uma nova prévia e confirmação; tentativas inconclusivas bloqueiam o próximo aviso.</small>
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}><strong>Histórico de disparos individuais</strong><button type="button" disabled={busy} onClick={()=>run(load)}>Atualizar lista</button></div>
  {history.length===0?<small>Nenhum disparo individual registrado.</small>:history.map(h=><article key={h.event_id} style={{border:'1px solid rgba(128,128,128,.22)',borderRadius:8,padding:10,display:'grid',gap:5}}>
   <div><b>{h.receber_id}</b> · {stateNames[h.central_status||h.status]||h.status}</div><small>{h.actor_name} · {new Date(h.created_at).toLocaleString('pt-BR',{timeZone:'America/Bahia'})}</small><button type="button" disabled={busy} onClick={()=>refresh(h.event_id)}>Consultar status</button>
  </article>)}
 </section>
}

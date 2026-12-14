import {useState,useRef} from 'react'
import {apiFetch} from '../services/api'
const brl=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v)
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('/'):v||'—'
const groups={financeiro:'Financeiro',atendimento:'Atendimento e contratos',eventos:'Eventos',marketing:'Marketing',autenticacao:'Autenticação',outros:'Outros'}
const categoryNames={UTILITY:'Utilidade',MARKETING:'Marketing',AUTHENTICATION:'Autenticação'}
const labels={
 CATALOG_UNAVAILABLE:'Catálogo da Meta indisponível. Atualize a consulta.',CATALOG_TIMEOUT:'Tempo limite ao consultar a Meta. Tente novamente.',CATALOG_INVALID:'Catálogo inválido. Nenhum modelo liberado.',CATALOG_DUPLICATE:'Catálogo com registros duplicados. Consulte novamente.',CATALOG_INCOMPLETE:'Consulta incompleta; nenhum modelo liberado.',
 TEMPLATE_NOT_INTEGRATED:'Modelo sem fluxo de envio individual integrado.',PAYMENT_RECEIPT_WORKFLOW_REQUIRED:'Confirmação exige pagamento efetivamente baixado e fluxo de recibo.',EVENT_WORKFLOW_REQUIRED:'Exige vínculo e dados verificados de inscrição no AVANTE Eventos.',MARKETING_WORKFLOW_REQUIRED:'Exige campanha, público elegível e consentimento específico de marketing.',AUTHENTICATION_WORKFLOW_REQUIRED:'Exige fluxo próprio de autenticação e código válido.',DOCUMENT_WORKFLOW_REQUIRED:'Exige documento assinado verificado e anexado.',LANGUAGE_NOT_SUPPORTED:'Idioma sem integração de envio individual.',UNSUPPORTED_TEMPLATE_SHAPE:'Formato do modelo incompatível com o preenchimento automático atual.',INVOICE_REQUIRED:'Selecione uma cobrança e valide a elegibilidade.',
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
 AUDIT_UPDATE_UNCERTAIN:'Resultado não conciliado. Consulte o status antes de qualquer ação.',NO_CENTRAL_RECORD_NO_RETRY:'Ainda não há registro central conciliado; não repita o envio.',
 PAYMENT_ALREADY_NOTIFIED:'Já existe um registro de envio para este pagamento.',DUPLICATE_RECEIPT:'Já existe um registro de envio para este pagamento.',
 OVERDUE_OUTSIDE_CURRENT_CYCLE:'A cobrança precisa estar no ciclo elegível de atraso, entre 9h e 10h, no horário da Bahia.',
 ALREADY_CLAIMED:'Já existe um registro de envio para esta cobrança no ciclo atual.',
 RECEIPT_LEDGER_OUTSIDE_WINDOW:'A baixa precisa estar comprovada na janela de envio do recibo.',
 ORDER_NOT_FOUND:'Inscrição não encontrada para este número.',
 ORDER_CHANGED:'Os dados da inscrição mudaram. Abra uma nova prévia.',
 EVENT_ALREADY_STARTED:'O evento já começou.',EVENT_REMINDER_OUTSIDE_WINDOW:'O lembrete está disponível entre 23 e 25 horas antes do evento.',
 CENTRAL_ALREADY_REGISTERED:'A Central já tem um registro para esta inscrição e modelo.',
 LOCAL_ALREADY_ATTEMPTED:'A inscrição já tem uma tentativa para este modelo.',
 CONSENT_OR_TICKETS_INVALID:'A inscrição precisa de ingressos emitidos e consentimento ativo para WhatsApp.',
 EVENT_SERVICE_UNAVAILABLE:'A consulta ao AVANTE Eventos está indisponível.',
 COMMERCIAL_SERVICE_UNAVAILABLE:'A validação comercial está indisponível.',
 COMMERCIAL_ELIGIBILITY_NOT_VERIFIED:'O contato precisa ter consentimento comercial ativo e o evento deve cumprir as regras deste modelo.',
 MARKETING_FREQUENCY_LIMIT:'Este contato já recebeu uma mensagem comercial nas últimas 24 horas.',
 RECENT_OR_DUPLICATE_MARKETING:'Já existe uma tentativa comercial para este contato e evento.',
 CONTRACT_NOT_ELIGIBLE:'Nenhum contrato assinado e autorizado foi encontrado para este contato.',
 CONTRACT_ALREADY_REQUESTED:'Este contrato já possui uma tentativa de envio.',
 CONTRACT_SERVICE_UNAVAILABLE:'A validação do contrato está indisponível.'
}
const stateNames={queued:'Na fila',accepted:'Aceito pela Meta',sent:'Enviado',delivered:'Entregue',read:'Lido',failed:'Falhou',blocked:'Bloqueado',requires_reconciliation:'Em conciliação',REQUESTED:'Solicitado',UNCERTAIN:'Em conciliação',CENTRAL_RECORDED:'Registrado na Central',DENIED:'Negado'}
const detail=r=>labels[r?.reason]||'Operação não concluída. Consulte a Central antes de repetir.'
function DailyInterReport(){
 const today=new Date(Date.now()-10800000).toISOString().slice(0,10)
 const [day,setDay]=useState(today),[data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const labels={sent:'Enviada · aguardando entrega',read:'Lida',delivered:'Entregue',queued:'Na fila',failed:'Falha',blocked:'Bloqueada',requires_reconciliation:'Conferir antes de reenviar',accepted:'Aceita pela Meta',UNKNOWN:'Resultado incerto',PROCESSANDO:'Em processamento',BLOCKED:'Bloqueada',CENTRAL_QUEUED:'Aguardando confirmação'}
 async function refresh(){
  setBusy(true);setError('');setData(null)
  try{
   const r=await apiFetch('/whatsapp/individual-finance/d2-report?day='+encodeURIComponent(day),{cache:'no-store'})
   if(!r.ok||r.day!==day)throw Error()
   setData(r)
  }catch{setError('Consulta indisponível. Verifique o acesso de administrador e a data.')}
  finally{setBusy(false)}
 }
 return <details style={{borderTop:'1px solid #8885',paddingTop:10}}>
  <summary style={{cursor:'pointer',fontWeight:600}}>Cobranças Inter · Relatório diário D+2</summary>
  <p>Todos os clientes · Acesso administrativo · Horário da Bahia</p>
  <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
   <input aria-label="Data do relatório" type="date" disabled={busy} max={today} min={new Date(Date.parse(today)-30*86400000).toISOString().slice(0,10)} value={day} onChange={e=>{setDay(e.target.value);setData(null);setError('')}}/>
   <button type="button" onClick={refresh} disabled={!day||busy}>{busy?'Consultando…':'Consultar disparos'}</button>
  </div>
  {error&&<p role="alert">{error}</p>}
  {data&&<div aria-live="polite">
   <p>{data.items.length} registro(s) · {data.alerts} para conferir · {data.items.filter(x=>x.status==='sent').length} aguardando entrega</p>
   {data.truncated&&<p>Lista parcial. Consulte a administração.</p>}
   {data.alerts>0&&<p role="alert">Confira as pendências antes de tentar outro envio.</p>}
   {data.items.map((item,i)=><div key={item.invoice+i} style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',padding:'7px 0',borderTop:'1px solid #8884'}}>
    <strong>{item.invoice}</strong><span>{labels[item.status]||item.status}</span>
    <small>Atualizado às {new Date(item.updatedAt).toLocaleTimeString('pt-BR',{timeZone:'America/Bahia'})}</small>
   </div>)}
  </div>}
 </details>
}

export default function IndividualFinanceTemplate({waId,onSent}){
 const [open,setOpen]=useState(false),[choices,setChoices]=useState({}),[history,setHistory]=useState([]),[invoice,setInvoice]=useState(''),[preview,setPreview]=useState(null),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [catalog,setCatalog]=useState([]),[modelId,setModelId]=useState(''),[checkedAt,setCheckedAt]=useState(null),[catalogError,setCatalogError]=useState(false);
 const [orders,setOrders]=useState([]);
 const model=catalog.find(t=>t.id===modelId);
 const key=model?.templateKey;
 const isEvent=key==='eventos_confirmacao'||key==='eventos_lembrete';
 const isCommercial=key?.startsWith('marketing_'),isContract=key==='contrato_assinado';
 const external=isEvent||isCommercial||isContract;
 const canPreview=model?.enabled===true&&(external||['financeiro_vencimento','financeiro_confirmacao','financeiro_pendente'].includes(key));
 const list=external?orders:choices[key]||[];
 const invoiceLabel=isEvent?'Inscrição':isCommercial?'Evento':isContract?'Contrato':key==='financeiro_confirmacao'?'Pagamento baixado':key==='financeiro_pendente'?'Cobrança no ciclo de atraso':'Cobrança em aberto (vencida ou vence hoje)';
 const guard=useRef(false),base='/whatsapp/individual-finance/'+encodeURIComponent(waId)
 async function run(fn){if(guard.current)return;guard.current=true;setBusy(true);try{await fn()}catch(e){setMessage(detail(e.data))}finally{guard.current=false;setBusy(false)}}
 async function load(){const r=await apiFetch(base,{cache:'no-store'});setChoices({...r.invoicesByTemplate,financeiro_vencimento:r.invoices||[]});setHistory(r.history||[])}
 async function loadCatalog(){
  setCatalog([]);setModelId('');setCheckedAt(null);setCatalogError(false);setPreview(null);setConfirmed(false);setInvoice('');
  try{const r=await apiFetch('/whatsapp/individual-finance/catalog',{cache:'no-store'});setCatalog(r.templates||[]);setCheckedAt(r.checkedAt||null)}
  catch(e){setCatalogError(true);setMessage(detail(e.data))}
 }
 async function show(){setOpen(true);setMessage('');await run(async()=>{await loadCatalog();await load()})}
 function chooseModel(id){
  setModelId(id);setInvoice('');setPreview(null);setConfirmed(false);setMessage('');setOrders([]);
  const selected=catalog.find(item=>item.id===id);
  if(selected?.enabled&&['eventos_confirmacao','eventos_lembrete'].includes(selected.templateKey)){
   run(async()=>{const result=await apiFetch(base+'/event-orders?modelo='+encodeURIComponent(id),{cache:'no-store'});setOrders(result.orders||[])})
  }else if(selected?.enabled&&selected.templateKey?.startsWith('marketing_')){
   run(async()=>{const result=await apiFetch(base+'/commercial-events?modelo='+encodeURIComponent(id),{cache:'no-store'});setOrders(result.orders||[])})
  }else if(selected?.enabled&&selected.templateKey==='contrato_assinado'){
   run(async()=>{const result=await apiFetch(base+'/contract-documents',{cache:'no-store'});setOrders(result.orders||[])})
  }
 }
 async function previewNow(){if(!canPreview||!invoice)return;setPreview(null);setConfirmed(false);setMessage('');await run(async()=>{
  const r=await apiFetch(base+'/preview',{method:'POST',body:JSON.stringify({receberId:invoice,modelId})});setPreview(r)
 })}
 async function send(){if(!canPreview||!preview||!confirmed)return;if(Date.now()>=preview.expiresAt){setPreview(null);setConfirmed(false);setMessage('Prévia expirada. Gere novamente.');return;}setMessage('');await run(async()=>{
  // Consume the preview before dispatch. A new attempt always requires server eligibility.
  setConfirmed(false);setPreview(null)
  try{
   const r=await apiFetch(base+'/confirm',{method:'POST',body:JSON.stringify({receberId:invoice,previewToken:preview.previewToken,previewDigest:preview.previewDigest,confirmar:true,modelId})})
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
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}><div><strong>Enviar modelo aprovado</strong><small style={{display:'block',opacity:.8}}>Catálogo de modelos · WhatsApp Meta</small></div><button type="button" disabled={busy} onClick={()=>{setOpen(false);setPreview(null);setConfirmed(false);setMessage('')}}>Fechar</button></div>
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><small>{catalog.length} modelo(s) aprovado(s){checkedAt?' · '+new Date(checkedAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):''}</small><button type="button" disabled={busy} onClick={()=>run(loadCatalog)}>Atualizar catálogo</button></div>
  <label>Modelo aprovado na Meta<select value={modelId} disabled={busy||!catalog.length} onChange={e=>chooseModel(e.target.value)} style={{display:'block',width:'100%',padding:8,colorScheme:'dark',background:'#191e29',color:'#f3f4f6',border:'1px solid #444b59',borderRadius:6}}>
   <option value="">{busy?'Consultando catálogo…':'Selecione um modelo'}</option>
   {Object.entries(groups).map(([key,label])=>{const options=catalog.filter(t=>t.group===key);return options.length?<optgroup key={key} label={label}>{options.map(t=><option key={t.id} value={t.id}>{t.label} · {t.language}{t.enabled?'':' — consulta'}</option>)}</optgroup>:null})}
  </select></label>
  {catalogError&&<small>Não foi possível carregar os modelos. Use Atualizar catálogo.</small>}
  {model&&<div style={{display:'grid',gap:5,padding:10,border:'1px solid rgba(128,128,128,.3)',borderRadius:8}}><strong>{model.label}</strong><small>{model.name} · {categoryNames[model.category]||model.category} · {model.language}</small><small>Aprovado pela Meta · {canPreview?(isEvent?'Envio sujeito à validação da inscrição':isCommercial?'Envio sujeito ao consentimento comercial e às regras do evento':isContract?'Envio sujeito à validação do contrato assinado':'Envio sujeito à validação da cobrança'):'Somente consulta'}</small>{!canPreview&&<p style={{margin:0}}>{labels[model.reason]||labels.TEMPLATE_NOT_INTEGRATED}</p>}
   {!canPreview&&<><strong>Prévia do modelo (sem dados do cliente)</strong>{model.components?.map((c,i)=><div key={i} style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',padding:8,background:'rgba(128,128,128,.1)',borderRadius:5}}>{c.text|| (c.type==='BUTTONS'?c.buttons?.map(b=>b.label||b.type).join(' · '):c.type+' '+(c.format||''))}</div>)}{model.fields?.length>0&&<small>Campos previstos: {model.fields.join(', ')}</small>}<small>Nenhum envio disponível para este modelo nesta tela.</small></>}
  </div>}
  {canPreview&&<>
  <label>{invoiceLabel}<select disabled={busy} value={invoice} onChange={e=>{setInvoice(e.target.value);setPreview(null);setConfirmed(false);setMessage('')}} style={{display:'block',width:'100%',padding:8}}>
   <option value="">{isEvent?'Selecione uma inscrição':isCommercial?'Selecione um evento':isContract?'Selecione um contrato':'Selecione uma cobrança'}</option>{list.map(x=><option key={x.id} value={x.id}>{external?`${x.name}${x.date?' · '+date(x.date):''}`:`${x.name} · ${x.id} · ${date(x.due)} · ${brl(x.balance)}`}</option>)}</select></label>
  {!list.length&&!busy&&<small>{isEvent?'Nenhuma inscrição elegível para esta conversa.':isCommercial?'Nenhum evento cumpre as regras deste modelo para este contato.':isContract?'Nenhum contrato assinado e autorizado foi encontrado.':key==='financeiro_pendente'?'Nenhuma cobrança disponível para o ciclo atual. A janela de envio é das 9h às 10h, no horário da Bahia.':'Nenhuma cobrança elegível encontrada ou consulta indisponível.'}</small>}
  {chosen&&!external&&key!=='financeiro_confirmacao'&&<div style={{display:'flex',gap:12,flexWrap:'wrap'}}><strong>Saldo: {brl(chosen.balance)}</strong><span>Vencimento: {date(chosen.due)}</span></div>}
  <button type="button" disabled={busy||!invoice} onClick={previewNow}>{busy?'Consultando…':'Gerar prévia e validar elegibilidade'}</button>
  {preview&&<div style={{display:'grid',gap:8,border:'1px solid rgba(128,128,128,.4)',borderRadius:10,padding:12}}>
   <strong>Prévia do modelo aprovado na Meta</strong><small>Destinatário: +{preview.recipient} · {preview.language}</small><div style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'rgba(128,128,128,.12)',padding:12,borderRadius:8}}>{preview.text}</div>
   <small>Prévia válida por cinco minutos. A Central revalida o consentimento, o bloqueio por STOP e a situação {isEvent?'da inscrição':isCommercial?'do evento':isContract?'do contrato assinado':'da cobrança'} antes do envio.</small>
   <label style={{display:'flex',gap:8,alignItems:'flex-start'}}><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/><span>Confirmo o envio de uma única mensagem ao destinatário {isEvent?'e à inscrição selecionada.':isCommercial?'e ao evento selecionado.':isContract?'com o contrato assinado selecionado.':'e à cobrança selecionada.'}</span></label>
   <button type="button" disabled={!confirmed||busy} onClick={send}>Confirmar envio individual</button>
  </div>}
  </>}
  {message&&<p role="status" style={{margin:0,padding:10,background:'rgba(128,128,128,.12)',borderRadius:8}}>{message}</p>}
  <small>Cada envio exige uma nova prévia e confirmação. As regras de frequência, consentimento, duplicidade e elegibilidade são aplicadas conforme o modelo selecionado.</small>
  <DailyInterReport/>
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}><strong>Histórico de disparos individuais</strong><button type="button" disabled={busy} onClick={()=>run(load)}>Atualizar lista</button></div>
  {history.length===0?<small>Nenhum disparo individual registrado.</small>:history.map(h=><article key={h.event_id} style={{border:'1px solid rgba(128,128,128,.22)',borderRadius:8,padding:10,display:'grid',gap:5}}>
   <div><b>{h.receber_id}</b> · {stateNames[h.central_status||h.status]||h.status}</div><small>{h.actor_name} · {new Date(h.created_at).toLocaleString('pt-BR',{timeZone:'America/Bahia'})}</small><button type="button" disabled={busy} onClick={()=>refresh(h.event_id)}>Consultar status</button>
  </article>)}
 </section>
}
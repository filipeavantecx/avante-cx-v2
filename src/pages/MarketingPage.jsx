import {useEffect,useState} from 'react'
import {apiFetch} from '../services/api'
const templates=[['avante_divulgacao_evento','Divulgação de evento'],['avante_pre_venda_evento','Pré-venda'],['avante_virada_de_lote','Virada de lote'],['avante_ultimas_vagas_evento','Últimas vagas'],['avante_convite_participante','Convite a participantes']]
const initialConsent={subjectId:'',phone:'',proofRef:'',action:'grant',confirmed:false}
const post=(path,data)=>apiFetch('/marketing/'+path,{method:'POST',body:JSON.stringify(data)})
export default function MarketingPage(){
 const [catalog,setCatalog]=useState(null),[report,setReport]=useState(null)
 const [campaigns,setCampaigns]=useState([]),[summary,setSummary]=useState([]),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[form,setForm]=useState({eventId:'',title:'',templateName:templates[0][0],endsAt:''}),[selected,setSelected]=useState(''),[audience,setAudience]=useState('all'),[scheduledAt,setScheduledAt]=useState(''),[preview,setPreview]=useState(null),[consent,setConsent]=useState(initialConsent),[requestId,setRequestId]=useState('')
 async function refresh(){const [a,b]=await Promise.all([apiFetch('/marketing/campaigns'),apiFetch('/marketing/summary')]);setCampaigns(a.campaigns||[]);setSummary(b.campaigns||[])}
 async function run(fn){setBusy(true);setMessage('');try{await fn()}catch(e){setMessage(e.data?.error||e.message||'Operação não confirmada')}finally{setBusy(false)}}
 useEffect(()=>{run(refresh)},[])
 function change(k,v){setForm(x=>({...x,[k]:v}))}
 return <>
 <div className="page-heading"><span className="eyebrow">AVANTE MARKETING</span><h1>Campanhas e consentimentos</h1><p>Administração de campanhas. Disparos reais não disponíveis; agendamentos entram em revisão.</p></div>
 {message&&<div role="status" className="panel">{message}</div>}
 <div className="kpi-grid compact">{['draft','paused'].map(s=><article key={s} className="kpi-card"><span>{s==='draft'?'Rascunhos':'Pausadas'}</span><strong>{summary.find(x=>x.status===s)?.total??'—'}</strong></article>)}<article className="kpi-card"><span>Envios disponíveis</span><strong>0</strong></article></div>
 <article className="panel" style={{marginBottom:16}}><h2>Nova campanha</h2>
 <form onSubmit={e=>{e.preventDefault();run(async()=>{await post('campaigns',{...form,id:crypto.randomUUID(),endsAt:new Date(form.endsAt).toISOString()});setMessage('Rascunho criado.');await refresh()})}} style={{display:'grid',gap:12}}>
 <label>ID do evento<input required value={form.eventId} onChange={e=>change('eventId',e.target.value)}/></label>
 <label>Nome da campanha<input required maxLength={180} value={form.title} onChange={e=>change('title',e.target.value)}/></label>
 <label>Modelo (aprovação Meta ainda não verificada)<select value={form.templateName} onChange={e=>change('templateName',e.target.value)}>{templates.map(([id,t])=><option key={id} value={id}>{t}</option>)}</select></label>
 <label>Encerramento (horário local do dispositivo)<input type="datetime-local" required value={form.endsAt} onChange={e=>change('endsAt',e.target.value)}/></label>
 <button className="btn-primary" disabled={busy}>Criar rascunho</button></form></article>
 <article className="panel" style={{marginBottom:16}}><h2>Campanhas e público</h2><button className="btn-secondary" disabled={busy} onClick={()=>run(refresh)}>Atualizar</button>
 <select aria-label="Campanha" value={selected} onChange={e=>{setSelected(e.target.value);setPreview(null)}}><option value="">Selecione a campanha</option>{campaigns.map(c=><option key={c.id} value={c.id}>{c.title} — {c.status}</option>)}</select>
 <select aria-label="Origem do público" value={audience} onChange={e=>{setAudience(e.target.value);setPreview(null)}}><option value="all">Todas as origens</option><option value="avante_cx">CRM</option><option value="avante_eventos">Eventos</option></select>
 <div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button disabled={busy||!selected} onClick={()=>run(async()=>setPreview(await post('preview',{id:selected,audience})))}>Prévia agregada</button>
 <button disabled={busy||!selected} onClick={()=>run(async()=>{await post('pause',{id:selected});setPreview(null);await refresh();setMessage('Campanha pausada.')})}>Pausar</button></div>
 {preview&&<div><p>Estimativa sem autorização de envio. Modelo e identidade ainda precisam de revalidação.</p><p>Potenciais: {preview.counts?.potential??0} · Compradores: {preview.counts?.purchased??0} · STOP: {preview.counts?.stop??0} · Revogados: {preview.counts?.revoked??0} · Incertos: {preview.counts?.unknown??0}</p></div>}
 <form onSubmit={e=>{e.preventDefault();run(async()=>{await post('plans',{id:crypto.randomUUID(),campaignId:selected,audience,scheduledAt:new Date(scheduledAt).toISOString()});setMessage('Agendado para revisão, sem disparo.')})}}><label>Agendar revisão<input type="datetime-local" required value={scheduledAt} onChange={e=>setScheduledAt(e.target.value)}/></label><button disabled={busy||!selected}>Agendar revisão</button></form></article>
 <article className="panel" style={{marginBottom:16}}><h2>Catálogo Meta e relatórios</h2>
 <button disabled={busy} onClick={()=>run(async()=>setCatalog(await apiFetch('/marketing/templates')))}>Consultar catálogo (somente leitura)</button>
 {catalog&&<div>{catalog.ok?<ul>{catalog.templates?.map(t=><li key={t.name}>{t.name} — {t.status} {t.approved?'(marketing aprovado)':''}</li>)}</ul>:<p>Catálogo não verificado: {catalog.reason}</p>}</div>}
 <button disabled={busy} onClick={()=>run(async()=>setReport(await apiFetch('/marketing/report')))}>Atualizar relatório</button>
 {report&&<div><p>Conversões: {report.conversionCount??'Não rastreadas'} · Custo real: {report.actualCostCentavos==null?'Não conciliado':(report.actualCostCentavos/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</p>
 <table><thead><tr><th>Campanha</th><th>Enviadas</th><th>Entregues</th><th>Lidas</th><th>Falhas</th></tr></thead><tbody>{report.campaigns?.map(c=><tr key={c.id}><td>{c.title}</td><td>{c.sent}</td><td>{c.delivered}</td><td>{c.read}</td><td>{c.failed}</td></tr>)}</tbody></table></div>}</article>
 <article className="panel"><h2>Consentimento comercial individual</h2><p>Autorização opcional para receber divulgação de eventos e ofertas AVANTE via WhatsApp; separada do contrato, revogável. Registre apenas mediante evidência individual verificável.</p>
 <form style={{display:'grid',gap:10}} onSubmit={e=>{e.preventDefault();if(!consent.confirmed)return;const id=requestId||crypto.randomUUID();setRequestId(id);run(async()=>{const {confirmed,...d}=consent;await post('consent',{...d,requestId:id,optIn:d.action==='grant'});setConsent(initialConsent);setRequestId('');setMessage('Consentimento sincronizado. Nenhum envio realizado.')})}}>
 <fieldset disabled={busy||!!requestId} style={{display:'grid',gap:10,border:0,padding:0}}>
 <label>ID do cliente<input required value={consent.subjectId} onChange={e=>setConsent(x=>({...x,subjectId:e.target.value}))}/></label>
 <label>Telefone com DDI 55<input required pattern="55[0-9]{10,11}" value={consent.phone} onChange={e=>setConsent(x=>({...x,phone:e.target.value}))}/></label>
 <label>Ação<select value={consent.action} onChange={e=>setConsent(x=>({...x,action:e.target.value,confirmed:false}))}><option value="grant">Registrar autorização</option><option value="revoke">Registrar cancelamento</option></select></label>
 <label>Referência da prova<input required minLength={8} maxLength={180} value={consent.proofRef} onChange={e=>setConsent(x=>({...x,proofRef:e.target.value}))}/></label></fieldset>
 <label><input type="checkbox" checked={consent.confirmed} required onChange={e=>setConsent(x=>({...x,confirmed:e.target.checked}))}/> Confirmo a manifestação expressa do cliente e a existência da prova.</label>
 <button disabled={busy||!consent.confirmed}>{requestId?'Repetir sincronização':'Registrar'}</button></form></article>
 </>
}

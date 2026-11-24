import {useCallback,useEffect,useState} from 'react'
import {Activity,ShieldCheck,RefreshCcw,AlertTriangle,LockKeyhole} from 'lucide-react'
import {obterResumoCentral,obterHistoricoCentral} from '../services/api'
import {centralOperationalAlerts,PRIORITIES} from '../utils/centralOperationalAlerts'

const metricNames={
 active_consents:['Consentimentos ativos','Autorizações vigentes por origem e finalidade'],
 revoked_consents_total:['Consentimentos revogados','Registros de consentimentos revogados'],
 active_suppression_records:['Bloqueios ativos','Registros STOP; podem incluir variações do número'],
 queued_now:['Na fila','Notificações aguardando processamento'],
 requires_reconciliation_now:['Revisão necessária','Mensagens com resultado incerto'],
 failed_outbox:['Falhas de envio','Registros com estado de falha no período'],
 rejected_attempts:['Tentativas recusadas','STOP ou falta de consentimento'],
 blocked_queue_records:['Bloqueadas na fila','Notificações bloqueadas atualizadas no período']
}
const format=n=>Number(n||0).toLocaleString('pt-BR')
const historyTypes=[
 ['starts','START','var(--color-primary, #c73b86)'],
 ['stops','STOP','#c96068'],
 ['rejected','Recusadas','#c58b34'],
 ['failed','Falhas','#8d637d']
]
export default function CentralMonitorPage(){
 const [hours,setHours]=useState('24')
 const [summary,setSummary]=useState(null)
 const [history,setHistory]=useState([])
 const [metric,setMetric]=useState('stops')
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const load=useCallback(async()=>{
  try{
   setLoading(true);setError('')
   const [a,b]=await Promise.all([obterResumoCentral(hours),obterHistoricoCentral()])
   if(!a.ok||!b.ok)throw new Error('Indicadores indisponíveis')
   setSummary(a);setHistory(b.history||[])
  }catch(err){setError(err.message||'Não foi possível consultar a Central.');setSummary(null);setHistory([])}
  finally{setLoading(false)}
 },[hours])
 useEffect(()=>{load();const id=setInterval(load,60000);return()=>clearInterval(id)},[load])
 const assessment=centralOperationalAlerts(summary)
 const values=history.map(d=>Number(d[metric]||0))
 const max=Math.max(1,...values)
 return <div style={{display:'grid',gap:24,paddingBottom:40}}>
  <div className="page-heading row-between">
   <div>
    <span className="eyebrow">AVANTE CX · SEGURANÇA E COMUNICAÇÃO</span>
    <h1>Central de Notificações</h1>
    <p>Consentimentos, STOP, bloqueios e entregas. Dados agregados, sem informações pessoais.</p>
   </div>
   <button className="btn-secondary" onClick={load} disabled={loading}><RefreshCcw size={16}/>{loading?' Atualizando':' Atualizar'}</button>
  </div>
  <div style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
   <label htmlFor="monitorPeriod">Período</label>
   <select id="monitorPeriod" value={hours} onChange={e=>setHours(e.target.value)}
    style={{padding:'10px 16px',borderRadius:12,border:'1px solid var(--border-color, #ddd)'}}>
    <option value="1">Última hora</option><option value="24">Últimas 24 horas</option><option value="168">Últimos 7 dias</option>
   </select>
   <span style={{fontSize:13,opacity:.7}}>Atualização a cada 60 segundos</span>
  </div>
  {error&&<div className="error-box" role="alert">{error}</div>}
  {summary&&<>
   <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap'}}>
    {summary.assessment?.status==='attention'
     ?<><AlertTriangle size={20}/><strong>Atenção operacional</strong></>
     :<><ShieldCheck size={20}/><strong>Monitoramento operacional</strong></>}
    <span style={{opacity:.75,fontSize:13}}>Atualizado em {summary.checkedAt?new Date(summary.checkedAt).toLocaleString('pt-BR'):'—'}</span>
   </div>
   <section aria-labelledby="alerts-heading" style={{display:'grid',gap:16}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
     <div>
      <h2 id="alerts-heading" style={{margin:0,fontSize:21}}>Alertas operacionais</h2>
      <p style={{margin:'6px 0 0',fontSize:13,opacity:.75}}>Prioridades calculadas automaticamente a partir dos indicadores agregados. Nenhum alerta envia mensagens.</p>
     </div>
     <span style={{fontSize:13,fontWeight:700}} aria-live="polite">
      {assessment.valid?assessment.summary.total+' alerta(s)':'Indicadores indisponíveis'}
     </span>
    </div>
    {assessment.valid&&<>
     <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
      {Object.entries(PRIORITIES).map(([key,level])=><span key={key}
       style={{padding:'7px 12px',borderRadius:18,border:'1px solid '+level.color,color:level.color,fontWeight:650,fontSize:12}}>
       {level.label}: {assessment.summary[key]}
      </span>)}
     </div>
     {!assessment.alerts.length&&<div className="kpi-card" role="status" style={{padding:18}}>
      <strong>Nenhuma ocorrência prioritária identificada</strong>
      <p style={{margin:'6px 0 0',fontSize:13}}>Os indicadores disponíveis não ultrapassaram os limites de alerta selecionados. Isso não substitui uma auditoria de entrega.</p>
     </div>}
     {assessment.alerts.map(item=><article key={item.id} className="kpi-card"
      style={{padding:20,borderLeft:'4px solid '+PRIORITIES[item.priority].color,display:'grid',gap:10}}>
      <div style={{display:'flex',justifyContent:'space-between',gap:10,flexWrap:'wrap',alignItems:'center'}}>
       <span style={{fontSize:12,fontWeight:800,color:PRIORITIES[item.priority].color,textTransform:'uppercase'}}>
        Prioridade {PRIORITIES[item.priority].label}</span>
       <strong style={{fontSize:20}}>{format(item.value)}</strong>
      </div>
      <h3 style={{fontSize:17,margin:0}}>{item.title}</h3>
      <p style={{fontSize:13,margin:0}}>{item.message}</p>
      <p style={{fontSize:13,margin:0,opacity:.8}}><strong>Orientação:</strong> {item.action}</p>
     </article>)}
    </>}
    {!assessment.valid&&<div className="error-box" role="alert">A classificação de alertas não está disponível. Nenhum indicador foi tratado como zero.</div>}
   </section>
   <div className="kpi-grid compact">
    {Object.entries(metricNames).map(([key,[name,description]])=><article className="kpi-card" key={key}>
      <span>{name}</span><strong>{format(summary.counts?.[key])}</strong><small>{description}</small>
     </article>)}
   </div>
  </>}
  <section className="kpi-card" style={{padding:24,display:'grid',gap:22}}>
   <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12}}>
    <div><h2 style={{margin:0,fontSize:20}}>Histórico dos últimos 7 dias</h2>
     <p style={{margin:'6px 0 0',fontSize:13,opacity:.7}}>Eventos agregados por dia, em UTC.</p></div>
    <label htmlFor="monitorCategory">Indicador</label>
    <select id="monitorCategory" value={metric} onChange={e=>setMetric(e.target.value)}
     style={{padding:'10px 14px',border:'1px solid var(--border-color, #ddd)',borderRadius:12}}>
     {historyTypes.map(([key,name])=><option key={key} value={key}>{name}</option>)}
    </select>
   </div>
   <div role="img" aria-label={`Gráfico de ${historyTypes.find(x=>x[0]===metric)?.[1]||metric} nos últimos sete dias`}
    style={{minHeight:210,display:'grid',gridTemplateColumns:'repeat(7,minmax(0,1fr))',gap:12,alignItems:'end',padding:'8px 0'}}>
    {history.map((d,i)=><div key={d.day} style={{height:190,display:'flex',alignItems:'center',flexDirection:'column',justifyContent:'end',gap:6,minWidth:0}}>
     <strong style={{fontSize:12}}>{format(values[i])}</strong>
     <div style={{height:Math.max(4,Math.round(values[i]/max*135)),width:'min(100%,54px)',borderRadius:'8px 8px 2px 2px',
      background:historyTypes.find(x=>x[0]===metric)?.[2]||'#c73b86'}}/>
     <small style={{opacity:.8,textAlign:'center',fontSize:11}}>{d.day.slice(5).split('-').reverse().join('/')}</small>
    </div>)}
   </div>
   {!history.length&&<p>Sem histórico disponível para exibir.</p>}
  </section>
  <div style={{display:'flex',alignItems:'start',gap:12,fontSize:13,opacity:.75}}>
   <LockKeyhole size={19} style={{flexShrink:0}}/>
   <p style={{margin:0}}>Acesso exclusivo de administradores. A Central mantém os bloqueios e autorizações. O painel apenas consulta contagens. Os registros de STOP podem incluir mais de uma variante de um telefone; falhas na fila e recibos podem representar a mesma mensagem. Tentativas recusadas são contabilizadas somente desde a ativação do monitoramento.</p>
  </div>
 </div>
}

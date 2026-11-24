import {useCallback,useEffect,useState} from 'react'
import {Activity,ShieldCheck,RefreshCcw,AlertTriangle,LockKeyhole} from 'lucide-react'
import {obterResumoCentral,obterHistoricoCentral} from '../services/api'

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
const alertNames={
 RECONCILIATION_REQUIRED:'Mensagens aguardando reconciliação',
 DELIVERY_FAILURES:'Falhas de entrega',
 STOP_REJECTIONS:'Tentativas recusadas por STOP',
 CONSENT_REJECTIONS:'Tentativas recusadas sem consentimento'
}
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
   {summary.assessment?.alerts?.length>0&&<div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
    {summary.assessment.alerts.map(a=><span key={a} style={{border:'1px solid currentColor',borderRadius:20,padding:'6px 11px',fontSize:13}}>{alertNames[a]||a}</span>)}
   </div>}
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

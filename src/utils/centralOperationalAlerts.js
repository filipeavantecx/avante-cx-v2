// Priorização explicável de alertas, baseada exclusivamente em contagens já
// autorizadas. Não identifica destinatários, não consulta dados adicionais e
// não controla disparos; os limites são regras operacionais iniciais.
export const PRIORITIES=Object.freeze({
 critica:{rank:0,label:'Crítica',color:'#b42318'},
 alta:{rank:1,label:'Alta',color:'#c25716'},
 media:{rank:2,label:'Média',color:'#9b750b'},
 informativa:{rank:3,label:'Informativa',color:'#58718a'}
})
const integer=(value)=>Number.isSafeInteger(value)&&value>=0
const safeCount=(counts,key)=>{
 const value=counts?.[key]
 if(typeof value!=='number'||!integer(value))return null
 return value
}
function make(id,priority,value,title,message,action){
 return {id,priority,value,title,message,action}
}
export function centralOperationalAlerts(summary){
 if(!summary||summary.ok!==true||!summary.counts||!integer(Number(summary.periodHours)))
  return {valid:false,alerts:[],summary:{total:0,critica:0,alta:0,media:0,informativa:0},highest:null}
 const c=summary.counts,required=[
 'requires_reconciliation_now','failed_outbox','failed_receipts',
 'rejected_without_consent','rejected_by_stop','queued_now'
 ]
 if(required.some(k=>safeCount(c,k)===null))
  return {valid:false,alerts:[],summary:{total:0,critica:0,alta:0,media:0,informativa:0},highest:null}
 const hours=Number(summary.periodHours)
 if(![1,24,168].includes(hours))
  return {valid:false,alerts:[],summary:{total:0,critica:0,alta:0,media:0,informativa:0},highest:null}
 const alerts=[]
 const recon=c.requires_reconciliation_now
 if(recon>0)alerts.push(make('reconciliation',recon>=3?'critica':'alta',recon,
  'Envios pendentes de reconciliação',
  recon===1?'Há 1 envio cujo resultado precisa ser conferido.':'Há '+recon+' envios cujos resultados precisam ser conferidos.',
  'Verifique os recibos e o estado na Central. Não reenvie automaticamente mensagens com resultado incerto.'))
 const failures=Math.max(c.failed_outbox,c.failed_receipts)
 if(failures>0)alerts.push(make('delivery-failure',failures>=5?'critica':'alta',failures,
  'Falhas de entrega detectadas',
  'Foram identificados registros de falha no período. O total usa o maior contador entre fila e recibos para evitar soma duplicada.',
  'Confira os códigos de falha no ambiente operacional autorizado. Não contate clientes sem consentimento válido.'))
 if(c.rejected_without_consent>0)alerts.push(make('consent-blocked','media',c.rejected_without_consent,
  'Tentativas impedidas por falta de consentimento',
  'A Central recusou tentativas sem autorização individual válida no período selecionado.',
  'Revise a origem e a coleta do aceite; nunca autorize automaticamente.'))
 if(c.queued_now>=20)alerts.push(make('queue-volume','media',c.queued_now,
  'Volume elevado na fila',
  'Há 20 ou mais notificações aguardando processamento; o total não informa há quanto tempo estão na fila.',
  'Verifique a saúde do processamento e a antiguidade das filas antes de agir.'))
 if(c.rejected_by_stop>0)alerts.push(make('stop-protected','informativa',c.rejected_by_stop,
  'Bloqueios por STOP respeitados',
  'Tentativas de contato foram recusadas porque existia uma revogação vigente.',
  'Nenhuma ação para desbloquear é necessária; preserve a revogação.'))
 alerts.sort((a,b)=>PRIORITIES[a.priority].rank-PRIORITIES[b.priority].rank||a.id.localeCompare(b.id))
 const byLevel={total:alerts.length,critica:0,alta:0,media:0,informativa:0}
 for(const a of alerts)byLevel[a.priority]++
 return {valid:true,alerts,summary:byLevel,highest:alerts[0]?.priority||null}
}

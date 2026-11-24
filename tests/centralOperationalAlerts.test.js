import test from 'node:test'
import assert from 'node:assert/strict'
import {centralOperationalAlerts} from '../src/utils/centralOperationalAlerts.js'

const counts={
 requires_reconciliation_now:0,failed_outbox:0,failed_receipts:0,
 rejected_without_consent:0,rejected_by_stop:0,queued_now:0
}
const input=(extra={},hours=24)=>({ok:true,periodHours:hours,counts:{...counts,...extra}})
test('prioridade critica para três resultados incertos e cinco falhas de entrega',()=>{
 const r=centralOperationalAlerts(input({requires_reconciliation_now:3,failed_outbox:5,failed_receipts:4,
  rejected_without_consent:2,rejected_by_stop:10,queued_now:25}))
 assert.equal(r.valid,true)
 assert.deepEqual(r.alerts.map(x=>x.priority),['critica','critica','media','media','informativa'])
 assert.equal(r.summary.critica,2)
 assert.equal(r.summary.total,5)
 assert.equal(r.alerts.find(x=>x.id==='delivery-failure').value,5)
})
test('prioridade alta para uma pendência ou uma falha',()=>{
 const r=centralOperationalAlerts(input({requires_reconciliation_now:1,failed_receipts:1}))
 assert.deepEqual(r.alerts.map(x=>x.priority),['alta','alta'])
})
test('STOP é informativo e preserva o bloqueio',()=>{
 const r=centralOperationalAlerts(input({rejected_by_stop:7}))
 assert.equal(r.alerts.length,1)
 assert.equal(r.highest,'informativa')
 assert.match(r.alerts[0].action,/preserve a revogação/)
})
test('sem dados é indisponível, nunca status saudável ou zero',()=>{
 for(const raw of [null,{}, {ok:false,counts}, {ok:true,periodHours:24,counts:{...counts,failed_receipts:undefined}},
  input({queued_now:-1}),input({rejected_by_stop:'5575999990000'})]){
  const r=centralOperationalAlerts(raw)
  assert.equal(r.valid,false)
  assert.equal(r.highest,null)
  assert.deepEqual(r.alerts,[])
 }
})
test('não inclui informações pessoais e não soma recibos com falhas da fila',()=>{
 const r=centralOperationalAlerts({...input({failed_outbox:4,failed_receipts:4}),
  phone:'5575999990000',name:'Cliente fictício',payload:{message:'secreto'}})
 assert.equal(r.alerts[0].value,4)
 const serialized=JSON.stringify(r)
 assert.doesNotMatch(serialized,/5575999990000|Cliente fictício|secreto/)
})
test('sem ocorrência não produz alerta e aceita períodos válidos',()=>{
 for(const hours of [1,24,168]){
  const r=centralOperationalAlerts(input({},hours))
  assert.equal(r.valid,true)
  assert.equal(r.summary.total,0)
 }
 assert.equal(centralOperationalAlerts(input({},7)).valid,false)
})

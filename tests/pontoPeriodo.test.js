import test from 'node:test'
import assert from 'node:assert/strict'
import { limitesMes, mesesDoPeriodo, resumirPeriodo } from '../src/utils/pontoPeriodo.js'

test('mês completo e ano bissexto',()=>{
 assert.deepEqual(limitesMes('2026-10'),{inicio:'2026-10-01',fim:'2026-10-31'})
 assert.deepEqual(limitesMes('2028-02'),{inicio:'2028-02-01',fim:'2028-02-29'})
})
test('intervalo atravessando meses',()=>{
 assert.deepEqual(mesesDoPeriodo('2026-10-25','2026-11-05'),['2026-10','2026-11'])
 assert.deepEqual(mesesDoPeriodo('2026-12-30','2027-01-02'),['2026-12','2027-01'])
})
test('datas inválidas, inversão e limite de 12 meses',()=>{
 assert.deepEqual(mesesDoPeriodo('2026-10-31','2026-10-01'),[])
 assert.deepEqual(mesesDoPeriodo('2026-02-30','2026-03-01'),[])
 assert.deepEqual(mesesDoPeriodo('2026-01-01','2027-01-01'),[])
 assert.equal(mesesDoPeriodo('2026-01-01','2026-12-31').length,12)
})
test('filtra dias e recalcula somente o intervalo, excluindo futuros dos totais',()=>{
 const d=(data,prev,trab,saldo,status)=>({data,minutos_previstos:prev,minutos_trabalhados:trab,saldo_minutos:saldo,status,registros:[]})
 const espelhos=[
  {dias:[d('2026-10-01',480,480,0,'OK'),d('2026-10-30',480,0,-480,'FALTA'),d('2026-10-31',0,0,0,'FOLGA')]},
  {dias:[d('2026-11-01',0,0,0,'FOLGA'),d('2026-11-03',480,420,-60,'OK'),d('2026-11-09',480,0,-480,'FALTA')]}
 ]
 const r=resumirPeriodo(espelhos,'2026-10-30','2026-11-09','2026-11-05')
 assert.deepEqual(r.dias.map(d=>d.data),['2026-10-30','2026-10-31','2026-11-01','2026-11-03','2026-11-09'])
 assert.deepEqual(r.totais,{minutos_previstos:960,minutos_trabalhados:420,saldo_minutos:-540,faltas:1})
})

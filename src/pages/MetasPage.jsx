import { useEffect, useState } from 'react'
import { CircleDollarSign, Save, Target, UsersRound } from 'lucide-react'
import { dashboardCrm, listarClientes } from '../services/api'

const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const getSaved=()=>{try{return JSON.parse(localStorage.getItem('avanteCxV3Metas')||'{}')}catch{return {}}}

export default function MetasPage(){
  const [metas,setMetas]=useState(()=>({faturamento:50000,novosClientes:10,renovacoes:8,...getSaved()}))
  const [resumo,setResumo]=useState({})
  const [clientes,setClientes]=useState([])
  const [msg,setMsg]=useState('')

  useEffect(()=>{
    Promise.all([dashboardCrm().catch(()=>({})),listarClientes().catch(()=>({}))]).then(([d,c])=>{
      setResumo(d?.dashboard?.resumo||d?.resumo||{})
      setClientes(c?.clientes||c?.itens||[])
    })
  },[])

  const realizado=Number(resumo.receitaRecebida||0)
  const clientesAtivos=Number(resumo.clientesAtivos??clientes.filter(c=>String(c.status||c.STATUS||'').toUpperCase()==='ATIVO').length)
  const progresso=(v,m)=>Math.min(100,Math.round((Number(v||0)/Math.max(1,Number(m||0)))*100))

  function salvar(){
    localStorage.setItem('avanteCxV3Metas',JSON.stringify(metas))
    setMsg('Metas salvas neste dispositivo.')
    setTimeout(()=>setMsg(''),2500)
  }

  return <>
    <section className="v3-heading">
      <div><span className="eyebrow pink">GESTÃO</span><h1>Metas executivas</h1><p>Transforme objetivos em acompanhamento visual e decisões mais rápidas.</p></div>
      <button className="btn-primary" onClick={salvar}><Save size={15}/>Salvar metas</button>
    </section>
    {msg&&<div className="success-box">{msg}</div>}
    <div className="v3-goals-grid">
      <Goal icon={<CircleDollarSign/>} title="Faturamento" meta={metas.faturamento} realizado={realizado} dinheiro onChange={v=>setMetas({...metas,faturamento:v})}/>
      <Goal icon={<UsersRound/>} title="Novos clientes" meta={metas.novosClientes} realizado={clientesAtivos} onChange={v=>setMetas({...metas,novosClientes:v})}/>
      <Goal icon={<Target/>} title="Renovações" meta={metas.renovacoes} realizado={0} onChange={v=>setMetas({...metas,renovacoes:v})}/>
    </div>
    <article className="panel">
      <span className="eyebrow pink">LEITURA EXECUTIVA</span>
      <h2>Resumo das metas</h2>
      <div className="v3-detail-grid">
        <span><small>Faturamento realizado</small><b>{money(realizado)}</b></span>
        <span><small>Progresso financeiro</small><b>{progresso(realizado,metas.faturamento)}%</b></span>
        <span><small>Clientes ativos</small><b>{clientesAtivos}</b></span>
        <span><small>Meta de clientes</small><b>{metas.novosClientes}</b></span>
      </div>
    </article>
  </>
}

function Goal({icon,title,meta,realizado,dinheiro,onChange}){
  const pct=Math.min(100,Math.round((Number(realizado||0)/Math.max(1,Number(meta||0)))*100))
  return <article className="panel v3-goal-card">
    <div className="v3-goal-top"><span>{icon}</span><b>{title}</b><strong>{pct}%</strong></div>
    <div className="v3-progress"><i style={{width:`${pct}%`}}/></div>
    <div className="v3-goal-values">
      <span><small>Realizado</small><b>{dinheiro?money(realizado):realizado}</b></span>
      <label><small>Meta</small><input type="number" min="0" value={meta} onChange={e=>onChange(Number(e.target.value))}/></label>
    </div>
  </article>
}

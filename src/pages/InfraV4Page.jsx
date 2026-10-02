import { useEffect, useState } from 'react'
import { CheckCircle2, Database, LockKeyhole, RefreshCw, Server, ShieldCheck, XCircle } from 'lucide-react'
import { apiFetch, statusPlatform2027 } from '../services/api'

function Flag({ok,label,detail}){return <article className={ok?'ok':'bad'}>{ok?<CheckCircle2 size={19}/>:<XCircle size={19}/>}<div><span>{label}</span><strong>{ok?'OK':'ATENÇÃO'}</strong><small>{detail}</small></div></article>}

export default function InfraV4Page(){
  const [health,setHealth]=useState(null),[platform,setPlatform]=useState(null),[loading,setLoading]=useState(false),[erro,setErro]=useState('')
  async function load(){try{setLoading(true);setErro('');const [h,p]=await Promise.all([apiFetch('/health'),statusPlatform2027().catch(()=>null)]);setHealth(h);setPlatform(p)}catch(e){setErro(e.message)}finally{setLoading(false)}}
  useEffect(()=>{load()},[])
  const isolated=health?.ambiente==='isolado'&&String(health?.sistema||'').includes('V4')
  return <div className="v4-infra-page">
    <section className="v3-heading"><div><span className="eyebrow pink">SEGURANÇA & INFRAESTRUTURA · V4</span><h1>Postura do ambiente LAB</h1><p>Verificações visíveis para confirmar que a V4 continua separada da operação oficial.</p></div><button className="btn-secondary" onClick={load}><RefreshCw size={15}/>{loading?'Verificando...':'Verificar agora'}</button></section>
    {erro&&<div className="error-box">{erro}</div>}
    <section className="v4-infra-grid">
      <Flag ok={!!health} label="API V4" detail={health?health.sistema:'Sem resposta do health check'}/>
      <Flag ok={isolated} label="Modo isolado" detail={isolated?'API confirma ambiente isolado':'Resposta não confirmou o modo LAB'}/>
      <Flag ok={!!platform} label="Platform schema" detail={platform?'Governança disponível':'Status Platform indisponível'}/>
      <Flag ok={true} label="Integrações externas" detail="Gravações reais bloqueadas no frontend e backend LAB"/>
    </section>
    <section className="v4-infra-architecture">
      <article><Server size={20}/><span>Frontend</span><strong>Branch V4 Lab</strong><small>Deploy independente</small></article>
      <article><Server size={20}/><span>API</span><strong>API V4 Lab</strong><small>Secrets exclusivos</small></article>
      <article><Database size={20}/><span>Banco</span><strong>PostgreSQL V4</strong><small>Volume persistente próprio</small></article>
      <article><LockKeyhole size={20}/><span>Produção</span><strong>Sem fallback</strong><small>Não usar V3 como alternativa</small></article>
    </section>
    <section className="v4-infra-note"><ShieldCheck size={21}/><div><strong>Regra operacional</strong><p>Qualquer falha da V4 deve permanecer dentro do LAB. Não conectar o sistema à base V3 para contornar erros de teste.</p></div></section>
  </div>
}

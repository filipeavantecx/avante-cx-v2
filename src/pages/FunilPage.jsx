import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, Search, TrendingUp } from 'lucide-react'
import { listarClientes, dashboardCrm } from '../services/api'

const pickList=(r,keys)=>{for(const k of keys)if(Array.isArray(r?.[k]))return r[k];return []}
const etapas=['LEAD','CONTATO','DIAGNÓSTICO','PROPOSTA','NEGOCIAÇÃO','FECHADO']

function etapaCliente(c){
  const raw=String(c.etapa_funil||c.etapa||c.status_comercial||c.STATUS_COMERCIAL||c.status||c.STATUS||'').toUpperCase()
  if(raw.includes('LEAD'))return 'LEAD'
  if(raw.includes('CONTAT'))return 'CONTATO'
  if(raw.includes('DIAGN'))return 'DIAGNÓSTICO'
  if(raw.includes('PROPOST'))return 'PROPOSTA'
  if(raw.includes('NEGOC'))return 'NEGOCIAÇÃO'
  if(['ATIVO','CLIENTE','FECHADO','GANHO'].some(x=>raw.includes(x)))return 'FECHADO'
  return 'LEAD'
}

export default function FunilPage(){
  const [clientes,setClientes]=useState([])
  const [busca,setBusca]=useState('')
  const [resumo,setResumo]=useState({})
  const [carregando,setCarregando]=useState(false)
  const [erro,setErro]=useState('')

  async function load(){
    try{
      setCarregando(true);setErro('')
      const [r,d]=await Promise.all([listarClientes(),dashboardCrm().catch(()=>({}))])
      setClientes(pickList(r,['clientes','itens']))
      setResumo(d?.dashboard?.resumo||d?.resumo||{})
    }catch(e){setErro(e.message)}finally{setCarregando(false)}
  }
  useEffect(()=>{load()},[])

  const lista=useMemo(()=>{
    const q=busca.toLowerCase().trim()
    return clientes.filter(c=>!q||String(c.nome||c.NOME||c.razao_social||c.RAZAO_SOCIAL||'').toLowerCase().includes(q))
  },[clientes,busca])

  return <>
    <section className="v3-heading">
      <div><span className="eyebrow pink">CRM COMERCIAL</span><h1>Funil de oportunidades</h1><p>Acompanhe a evolução comercial e identifique onde agir primeiro.</p></div>
      <button className="btn-secondary" onClick={load}><RefreshCw size={15}/>{carregando?'Atualizando...':'Atualizar'}</button>
    </section>
    {erro&&<div className="error-box">{erro}</div>}
    <div className="v3-mini-kpis">
      <article><TrendingUp/><span>Leads</span><strong>{resumo.leads??lista.filter(c=>etapaCliente(c)==='LEAD').length}</strong></article>
      <article><TrendingUp/><span>Clientes</span><strong>{lista.length}</strong></article>
      <article><TrendingUp/><span>Fechados</span><strong>{lista.filter(c=>etapaCliente(c)==='FECHADO').length}</strong></article>
      <article><TrendingUp/><span>Conversão</span><strong>{lista.length?Math.round((lista.filter(c=>etapaCliente(c)==='FECHADO').length/lista.length)*100):0}%</strong></article>
    </div>
    <div className="panel v3-funnel-toolbar"><div className="search-box"><Search size={15}/><input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar no funil..."/></div></div>
    <div className="v3-kanban">
      {etapas.map(etapa=><section key={etapa} className="v3-kanban-col">
        <header><b>{etapa}</b><span>{lista.filter(c=>etapaCliente(c)===etapa).length}</span></header>
        <div>
          {lista.filter(c=>etapaCliente(c)===etapa).map(c=><article key={c.id||c.cliente_id||c.CLIENTE_ID}>
            <b>{c.nome||c.NOME||c.razao_social||c.RAZAO_SOCIAL||'Sem nome'}</b>
            <small>{c.telefone||c.TELEFONE||c.email||c.EMAIL||'Sem contato'}</small>
            <span>{c.status||c.STATUS||etapa}</span>
          </article>)}
          {!lista.some(c=>etapaCliente(c)===etapa)&&<p className="muted">Sem registros nesta etapa.</p>}
        </div>
      </section>)}
    </div>
    <div className="v3-note">A versão 3.0 já organiza a visão do funil. Para movimentação por arrastar e soltar entre etapas, o backend precisa registrar a etapa comercial de cada oportunidade.</div>
  </>
}

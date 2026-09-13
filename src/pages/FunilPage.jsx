import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, Search, TrendingUp, GripVertical } from 'lucide-react'
import { listarClientes, dashboardCrm, atualizarEtapaFunil } from '../services/api'

const pickList=(r,keys)=>{for(const k of keys)if(Array.isArray(r?.[k]))return r[k];return []}
const etapas=['LEAD','CONTATO','DIAGNÓSTICO','PROPOSTA','NEGOCIAÇÃO','FECHADO']

function nomeCliente(c={}){
  return String(
    c.nome_completo ??
    c.nome ??
    c.NOME_COMPLETO ??
    c.NOME ??
    c.razao_social ??
    c.RAZAO_SOCIAL ??
    c.nome_fantasia ??
    ''
  ).trim() || 'Cliente sem nome'
}

function idCliente(c={}){
  return c.id ?? c.cliente_id ?? c.id_cliente ?? c.CLIENTE_ID ?? c.ID_CLIENTE ?? ''
}

function contatoCliente(c={}){
  return c.whatsapp||c.telefone||c.WHATSAPP||c.TELEFONE||c.email||c.EMAIL||'Sem contato'
}

function etapaCliente(c={}){
  const raw=String(
    c.status_comercial ??
    c.etapa_funil ??
    c.etapa ??
    c.STATUS_COMERCIAL ??
    c.etapa_jornada ??
    c.ETAPA_JORNADA ??
    c.status_cliente ??
    c.STATUS_CLIENTE ??
    c.status ??
    c.STATUS ??
    ''
  ).trim().toUpperCase()

  if(raw.includes('CONTAT'))return 'CONTATO'
  if(raw.includes('DIAGN'))return 'DIAGNÓSTICO'
  if(raw.includes('PROPOST'))return 'PROPOSTA'
  if(raw.includes('NEGOC'))return 'NEGOCIAÇÃO'
  if(['ATIVO','CLIENTE','FECHADO','GANHO','CONTRATO'].some(x=>raw.includes(x)))return 'FECHADO'
  return 'LEAD'
}

function statusExibicao(c={}){
  return String(c.status_comercial||c.status_cliente||c.status||etapaCliente(c)).trim().toUpperCase()
}

export default function FunilPage(){
  const [clientes,setClientes]=useState([])
  const [busca,setBusca]=useState('')
  const [resumo,setResumo]=useState({})
  const [carregando,setCarregando]=useState(false)
  const [movendo,setMovendo]=useState('')
  const [dragId,setDragId]=useState('')
  const [dragOver,setDragOver]=useState('')
  const [erro,setErro]=useState('')
  const [sucesso,setSucesso]=useState('')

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
    return clientes.filter(c=>{
      if(!q)return true
      return [nomeCliente(c),contatoCliente(c),c.empresa,c.nome_fantasia]
        .filter(Boolean).join(' ').toLowerCase().includes(q)
    })
  },[clientes,busca])

  const fechados=lista.filter(c=>etapaCliente(c)==='FECHADO').length
  const leads=lista.filter(c=>etapaCliente(c)==='LEAD').length

  async function moverCliente(clienteId,novaEtapa){
    const atual=clientes.find(c=>String(idCliente(c))===String(clienteId))
    if(!atual || etapaCliente(atual)===novaEtapa)return
    try{
      setMovendo(String(clienteId));setErro('');setSucesso('')
      await atualizarEtapaFunil(clienteId,novaEtapa)
      setClientes(prev=>prev.map(c=>String(idCliente(c))===String(clienteId)
        ? {...c,status_comercial:novaEtapa}
        : c
      ))
      setSucesso(`${nomeCliente(atual)} movido para ${novaEtapa}.`)
      setTimeout(()=>setSucesso(''),1800)
    }catch(e){
      setErro(e.message||'Não foi possível mover o cliente.')
    }finally{
      setMovendo('')
      setDragId('')
      setDragOver('')
    }
  }

  function onDrop(etapa){
    if(dragId)moverCliente(dragId,etapa)
  }

  return <>
    <section className="v3-heading">
      <div><span className="eyebrow pink">CRM COMERCIAL</span><h1>Funil de oportunidades</h1><p>Arraste os clientes entre as etapas. A alteração é salva automaticamente.</p></div>
      <button className="btn-secondary" onClick={load}><RefreshCw size={15}/>{carregando?'Atualizando...':'Atualizar'}</button>
    </section>

    {erro&&<div className="error-box">{erro}</div>}
    {sucesso&&<div className="success-box">{sucesso}</div>}

    <div className="v3-mini-kpis">
      <article><TrendingUp/><span>Leads</span><strong>{resumo.leads??leads}</strong></article>
      <article><TrendingUp/><span>Clientes</span><strong>{lista.length}</strong></article>
      <article><TrendingUp/><span>Fechados</span><strong>{fechados}</strong></article>
      <article><TrendingUp/><span>Conversão</span><strong>{lista.length?Math.round((fechados/lista.length)*100):0}%</strong></article>
    </div>

    <div className="panel v3-funnel-toolbar">
      <div className="search-box"><Search size={15}/><input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar no funil..."/></div>
    </div>

    <div className="v3-kanban">
      {etapas.map(etapa=>{
        const itens=lista.filter(c=>etapaCliente(c)===etapa)
        return <section
          key={etapa}
          className={`v3-kanban-col ${dragOver===etapa?'drag-over':''}`}
          onDragOver={e=>{e.preventDefault();setDragOver(etapa)}}
          onDragLeave={()=>setDragOver('')}
          onDrop={e=>{e.preventDefault();onDrop(etapa)}}
        >
          <header><b>{etapa}</b><span>{itens.length}</span></header>
          <div>
            {itens.map(c=>{
              const id=idCliente(c)
              const busy=String(movendo)===String(id)
              return <article
                key={id}
                draggable={!busy}
                className={`v3-funil-card ${String(dragId)===String(id)?'dragging':''}`}
                onDragStart={()=>setDragId(String(id))}
                onDragEnd={()=>{setDragId('');setDragOver('')}}
              >
                <div className="v3-funil-card-head">
                  <GripVertical size={15}/>
                  <b>{nomeCliente(c)}</b>
                </div>
                <small>{contatoCliente(c)}</small>
                <span>{busy?'MOVENDO...':statusExibicao(c)}</span>
                <label className="v3-funil-mobile-move">
                  <small>Mover para</small>
                  <select
                    value={etapaCliente(c)}
                    disabled={busy}
                    onChange={e=>moverCliente(id,e.target.value)}
                  >
                    {etapas.map(op=><option value={op} key={op}>{op}</option>)}
                  </select>
                </label>
              </article>
            })}
            {!itens.length&&<p className="muted">Solte um cliente aqui.</p>}
          </div>
        </section>
      })}
    </div>

    <div className="v3-note">No computador, arraste o card entre as colunas. No celular, use “Mover para”. Cada mudança é gravada no cadastro do cliente.</div>
  </>
}

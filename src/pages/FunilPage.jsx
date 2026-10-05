import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, Search, TrendingUp, GripVertical, Plus, X, Paperclip, Upload, Download, Trash2 } from 'lucide-react'
import { listarClientes, dashboardCrm, atualizarEtapaFunil, criarCliente, listarAnexosCliente, anexarArquivoFunil, baixarAnexoCliente, excluirAnexoCliente } from '../services/api'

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
  return c.telefone||c.whatsapp||c.TELEFONE||c.WHATSAPP||'Telefone não informado'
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

const LIMITE_ANEXO=150*1024*1024
function telefoneFormatado(valor){
  const n=String(valor||'').replace(/\D/g,'').slice(0,11)
  if(n.length<=2)return n
  if(n.length<=6)return `(${n.slice(0,2)}) ${n.slice(2)}`
  const corte=n.length===11?7:6
  return `(${n.slice(0,2)}) ${n.slice(2,corte)}-${n.slice(corte)}`
}
function tamanhoArquivo(n){return (Number(n||0)/1024/1024).toFixed(2)+' MB'}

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
  const [abrirNovoLead,setAbrirNovoLead]=useState(false)
  const [leadNome,setLeadNome]=useState('')
  const [leadTelefone,setLeadTelefone]=useState('')
  const [salvandoLead,setSalvandoLead]=useState(false)
  const [erroLead,setErroLead]=useState('')
  const [anexoCliente,setAnexoCliente]=useState(null)
  const [anexos,setAnexos]=useState([])
  const [loadingAnexos,setLoadingAnexos]=useState(false)
  const [enviandoAnexo,setEnviandoAnexo]=useState(false)
  const [arquivoSelecionado,setArquivoSelecionado]=useState(null)
  const [erroAnexos,setErroAnexos]=useState('')
  const [inputAnexoKey,setInputAnexoKey]=useState(0)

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

  async function cadastrarLead(e){
    e?.preventDefault()
    const nome=leadNome.trim().replace(/\s+/g,' ')
    const digits=leadTelefone.replace(/\D/g,'')
    if(nome.length<3){setErroLead('Informe o nome completo do lead.');return}
    if(digits.length!==10&&digits.length!==11){setErroLead('Informe um telefone válido com DDD.');return}
    const repetido=clientes.find(c=>String(contatoCliente(c)).replace(/\D/g,'').slice(-11)===digits)
    if(repetido){setErroLead('Este telefone já pertence a '+nomeCliente(repetido)+'.');return}
    try{
      setSalvandoLead(true);setErroLead('');setSucesso('')
      const r=await criarCliente({
        nome_completo:nome,
        telefone:telefoneFormatado(digits),
        whatsapp:telefoneFormatado(digits),
        origem_lead:'FUNIL_COMERCIAL',
        status_comercial:'LEAD',
        status_cliente:'PROSPECT',
        ativo:true
      })
      if(!r?.cliente)throw new Error('A API não confirmou o cadastro do lead.')
      setClientes(prev=>[r.cliente,...prev])
      setAbrirNovoLead(false);setLeadNome('');setLeadTelefone('')
      setSucesso('Lead criado! Ele já está na coluna LEAD.')
    }catch(e){setErroLead(e?.message||'Não foi possível cadastrar o lead.')}
    finally{setSalvandoLead(false)}
  }

  async function abrirArquivos(c){
    setAnexoCliente(c);setAnexos([]);setErroAnexos('')
    setArquivoSelecionado(null);setLoadingAnexos(true)
    try{
      const r=await listarAnexosCliente(idCliente(c))
      setAnexos(pickList(r,['anexos','itens']))
    }catch(e){setErroAnexos(e.message||'Não foi possível carregar arquivos.')}
    finally{setLoadingAnexos(false)}
  }

  async function enviarArquivo(e){
    e?.preventDefault()
    if(!anexoCliente||!arquivoSelecionado)return
    if(arquivoSelecionado.size>LIMITE_ANEXO){setErroAnexos('O arquivo excede 150 MB.');return}
    if(!arquivoSelecionado.size){setErroAnexos('O arquivo está vazio.');return}
    try{
      setEnviandoAnexo(true);setErroAnexos('')
      await anexarArquivoFunil(idCliente(anexoCliente),arquivoSelecionado)
      const r=await listarAnexosCliente(idCliente(anexoCliente))
      setAnexos(pickList(r,['anexos','itens']))
      setArquivoSelecionado(null);setInputAnexoKey(v=>v+1)
      setSucesso('Arquivo anexado com sucesso ao cliente.')
    }catch(e){setErroAnexos(e.message||'Falha ao anexar arquivo.')}
    finally{setEnviandoAnexo(false)}
  }

  async function excluirArquivo(anexo){
    if(!anexoCliente||!window.confirm('Excluir este anexo?'))return
    try{
      setErroAnexos('')
      await excluirAnexoCliente(idCliente(anexoCliente),anexo.id)
      setAnexos(prev=>prev.filter(x=>x.id!==anexo.id))
    }catch(e){setErroAnexos(e.message||'Falha ao excluir anexo.')}
  }

  function onDrop(etapa){
    if(dragId)moverCliente(dragId,etapa)
  }

  return <>
    <section className="v3-heading">
      <div><span className="eyebrow pink">CRM COMERCIAL</span><h1>Funil de oportunidades</h1><p>Arraste os clientes entre as etapas. A alteração é salva automaticamente.</p></div>
      <div className="funil-top-actions">
        <button type="button" className="btn-secondary" onClick={load}><RefreshCw size={15}/>{carregando?'Atualizando...':'Atualizar'}</button>
        <button type="button" className="funil-add-lead" onClick={()=>{setErroLead('');setAbrirNovoLead(true)}}><Plus size={16}/> Criar lead</button>
      </div>
    </section>

    {erro&&<div className="error-box">{erro}</div>}
    {sucesso&&<div className="success-box">{sucesso}</div>}

    <div className="v3-mini-kpis">
      <article><TrendingUp/><span>Leads</span><strong>{leads}</strong></article>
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
                <button type="button" draggable={false} className="funil-attachment-action"
                  onDragStart={e=>e.preventDefault()} onClick={()=>abrirArquivos(c)}
                  title="Anexos do lead/cliente"><Paperclip size={13}/> Anexos</button>
                {busy&&<small>Movendo...</small>}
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

    <div className="v3-note">Arraste os cartões entre as etapas. No celular, use “Mover para”. Leads novos precisam apenas de nome completo e telefone, e você pode anexar arquivos diretamente nos cartões.</div>

    {abrirNovoLead&&<div className="funil-modal-backdrop" onClick={()=>!salvandoLead&&setAbrirNovoLead(false)}>
      <form className="funil-modal" onClick={e=>e.stopPropagation()} onSubmit={cadastrarLead}>
        <header><div><span>FUNIL COMERCIAL</span><h2>Criar novo lead</h2></div><button type="button" onClick={()=>setAbrirNovoLead(false)} disabled={salvandoLead} aria-label="Fechar"><X size={18}/></button></header>
        <p>Registre um novo contato para acompanhar posteriormente. Você poderá complementar o cadastro em Clientes.</p>
        <label>Nome completo <input autoFocus required maxLength={180} value={leadNome} onChange={e=>setLeadNome(e.target.value)} placeholder="Nome completo do interessado"/></label>
        <label>Telefone para contato <input required type="tel" value={leadTelefone} onChange={e=>setLeadTelefone(telefoneFormatado(e.target.value))} placeholder="(75) 99999-9999" maxLength={16}/></label>
        {erroLead&&<div className="error-box">{erroLead}</div>}
        <footer><button type="button" className="btn-secondary" onClick={()=>setAbrirNovoLead(false)} disabled={salvandoLead}>Cancelar</button><button type="submit" disabled={salvandoLead} className="funil-add-lead">{salvandoLead?'Salvando...':'Cadastrar lead'}</button></footer>
      </form>
    </div>}

    {anexoCliente&&<div className="funil-modal-backdrop" onClick={()=>!enviandoAnexo&&setAnexoCliente(null)}>
      <section className="funil-modal funil-file-modal" onClick={e=>e.stopPropagation()}>
        <header><div><span>DOCUMENTOS DO FUNIL</span><h2>{nomeCliente(anexoCliente)}</h2><small>{contatoCliente(anexoCliente)}</small></div><button type="button" onClick={()=>setAnexoCliente(null)} disabled={enviandoAnexo} aria-label="Fechar"><X size={18}/></button></header>
        <form onSubmit={enviarArquivo} className="funil-file-upload">
          <label>Adicionar PDF ou outro arquivo (até 150 MB cada)
            <input key={inputAnexoKey} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.zip,.mp4,.mov,.webm,.mp3,.m4a"
              onChange={e=>{
                const a=e.target.files?.[0]||null
                setErroAnexos(a?.size>LIMITE_ANEXO?'O arquivo excede 150 MB.':'')
                setArquivoSelecionado(a?.size>LIMITE_ANEXO?null:a)
              }}/>
          </label>
          {arquivoSelecionado&&<small>{arquivoSelecionado.name} · {tamanhoArquivo(arquivoSelecionado.size)}</small>}
          <button type="submit" className="funil-add-lead" disabled={!arquivoSelecionado||enviandoAnexo}><Upload size={15}/>{enviandoAnexo?'Enviando...':'Anexar arquivo'}</button>
        </form>
        {erroAnexos&&<div className="error-box">{erroAnexos}</div>}
        <div className="funil-file-list">
          <h3>Arquivos vinculados</h3>
          {loadingAnexos?<p>Carregando anexos...</p>:!anexos.length?<p>Nenhum arquivo anexado.</p>:
            anexos.map(a=><div className="funil-file-item" key={a.id}>
              <Paperclip size={16}/><div><strong title={a.nome_original}>{a.nome_original}</strong><small>{tamanhoArquivo(a.tamanho_bytes)} · {a.categoria||'OUTRO'}</small></div>
              <button type="button" onClick={()=>baixarAnexoCliente(idCliente(anexoCliente),a.id,a.nome_original)} title="Baixar arquivo"><Download size={16}/></button>
              <button type="button" onClick={()=>excluirArquivo(a)} title="Excluir arquivo"><Trash2 size={16}/></button>
            </div>)
          }
        </div>
      </section>
    </div>}
  </>
}

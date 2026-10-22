import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, Search, TrendingUp, GripVertical, Plus, X, Paperclip, Upload, Download, Trash2 } from 'lucide-react'
import { listarClientes, dashboardCrm, atualizarEtapaFunil, criarCliente, listarAnexosCliente, anexarArquivoFunil, baixarAnexoCliente, excluirAnexoCliente } from '../services/api'

const pickList=(r,keys)=>{for(const k of keys)if(Array.isArray(r?.[k]))return r[k];return []}
const etapas=['LEAD','CONTATO','DIAGNÓSTICO','PROPOSTA','NEGOCIAÇÃO','FOLLOW UP 7 DIAS','FOLLOW UP 15 DIAS','FOLLOW UP 30 DIAS','FECHADO']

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
  if(raw.includes('FOLLOW') && raw.includes('30'))return 'FOLLOW UP 30 DIAS'
  if(raw.includes('FOLLOW') && raw.includes('15'))return 'FOLLOW UP 15 DIAS'
  if(raw.includes('FOLLOW') && raw.includes('7'))return 'FOLLOW UP 7 DIAS'
  if(raw.includes('NEGOC'))return 'NEGOCIAÇÃO'
  if(['ATIVO','CLIENTE','FECHADO','GANHO','CONTRATO'].some(x=>raw.includes(x)))return 'FECHADO'
  return 'LEAD'
}

const ORIGENS_PADRAO=['Instagram','WhatsApp','Facebook','Indicação','Evento AVANTE','Tráfego pago','Site','Prospecção ativa']
const normalizarOrigem=(valor)=>String(valor||'').trim().replace(/\s+/g,' ')
const chaveOrigem=(valor)=>normalizarOrigem(valor).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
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
  const [leadOrigem,setLeadOrigem]=useState('')
  const [salvandoLead,setSalvandoLead]=useState(false)
  const [erroLead,setErroLead]=useState('')
  const [arquivosNovoLead,setArquivosNovoLead]=useState([])
  const [leadCriado,setLeadCriado]=useState(null)
  const [progressoNovoLead,setProgressoNovoLead]=useState('')
  const [leadDetalhes,setLeadDetalhes]=useState(null)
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

  const origensDisponiveis=useMemo(()=>{
    const itens=new Map()
    for(const origem of [...ORIGENS_PADRAO,...clientes.map(c=>c.origem_lead||c.ORIGEM_LEAD)])
      if(normalizarOrigem(origem)&&!itens.has(chaveOrigem(origem)))itens.set(chaveOrigem(origem),normalizarOrigem(origem))
    return [...itens.values()].sort((a,b)=>a.localeCompare(b,'pt-BR'))
  },[clientes])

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

  function adicionarArquivosNovoLead(e){
    const selecionados=Array.from(e.target.files||[])
    e.target.value=''
    if(!selecionados.length)return
    const invalidos=selecionados.filter(a=>!a.size||a.size>LIMITE_ANEXO)
    if(invalidos.length){
      setErroLead('Cada arquivo deve ter entre 1 byte e 150 MB. Revise: '+invalidos.map(a=>a.name).join(', '))
      return
    }
    setErroLead('')
    setArquivosNovoLead(atual=>{
      const existentes=new Set(atual.map(a=>[a.name,a.size,a.lastModified].join(':')))
      return [...atual,...selecionados.filter(a=>!existentes.has([a.name,a.size,a.lastModified].join(':')))]
    })
  }

  function fecharNovoLead(){
    if(salvandoLead)return
    setAbrirNovoLead(false)
    setErroLead('');setLeadNome('');setLeadTelefone('');setLeadOrigem('')
    setArquivosNovoLead([]);setLeadCriado(null);setProgressoNovoLead('')
  }

  async function cadastrarLead(e){
    e?.preventDefault()
    if(salvandoLead)return
    const nome=leadNome.trim().replace(/\s+/g,' ')
    const digits=leadTelefone.replace(/\D/g,'')
    if(!leadCriado){
      if(nome.length<3){setErroLead('Informe o nome completo do lead.');return}
      if(digits.length!==10&&digits.length!==11){setErroLead('Informe um telefone válido com DDD.');return}
      if(!normalizarOrigem(leadOrigem)){setErroLead('Informe a origem do lead.');return}
      const repetido=clientes.find(c=>String(contatoCliente(c)).replace(/\D/g,'').slice(-11)===digits)
      if(repetido){setErroLead('Este telefone já pertence a '+nomeCliente(repetido)+'.');return}
    }
    try{
      setSalvandoLead(true);setErroLead('');setSucesso('')
      let novo=leadCriado
      if(!novo){
        setProgressoNovoLead('Cadastrando lead...')
        const r=await criarCliente({
          nome_completo:nome,
          telefone:telefoneFormatado(digits),
          whatsapp:telefoneFormatado(digits),
          origem_lead:origensDisponiveis.find(o=>chaveOrigem(o)===chaveOrigem(leadOrigem))||normalizarOrigem(leadOrigem),
          status_comercial:'LEAD',
          status_cliente:'PROSPECT',
          ativo:true
        })
        if(!r?.cliente||!idCliente(r.cliente))throw new Error('A API não confirmou o cadastro do lead.')
        novo=r.cliente
        setLeadCriado(novo)
        setClientes(prev=>[novo,...prev.filter(c=>String(idCliente(c))!==String(idCliente(novo)))])
      }
      // Se um upload falhar, os arquivos já enviados são retirados da fila.
      // A próxima tentativa usa o mesmo lead, evitando cadastros duplicados.
      for(let i=0;i<arquivosNovoLead.length;i++){
        const arquivo=arquivosNovoLead[i]
        setProgressoNovoLead(`Enviando ${i+1} de ${arquivosNovoLead.length}: ${arquivo.name}`)
        await anexarArquivoFunil(idCliente(novo),arquivo)
        setArquivosNovoLead(prev=>prev.filter(a=>a!==arquivo))
      }
      const tinhaArquivos=arquivosNovoLead.length>0
      fecharNovoLeadDepoisDeSalvar()
      setSucesso(tinhaArquivos?'Lead cadastrado e documentos anexados!':'Lead criado! Ele já está na coluna LEAD.')
    }catch(e){
      setErroLead((leadCriado?'Lead salvo. ':'')+(e?.message||'Não foi possível concluir o cadastro.'))
    }finally{
      setSalvandoLead(false);setProgressoNovoLead('')
    }
  }

  function fecharNovoLeadDepoisDeSalvar(){
    setAbrirNovoLead(false);setErroLead('')
    setLeadNome('');setLeadTelefone('');setLeadOrigem('')
    setArquivosNovoLead([]);setLeadCriado(null);setProgressoNovoLead('')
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
                role="button"
                tabIndex={0}
                aria-label={`Ver informações de ${nomeCliente(c)}`}
                onClick={()=>{if(!dragId)setLeadDetalhes(c)}}
                onKeyDown={e=>{
                  if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){
                    e.preventDefault()
                    setLeadDetalhes(c)
                  }
                }}
                onDragStart={()=>setDragId(String(id))}
                onDragEnd={()=>{setDragId('');setDragOver('')}}
              >
                <div className="v3-funil-card-head">
                  <GripVertical size={15}/>
                  <b>{nomeCliente(c)}</b>
                </div>
                <small>{contatoCliente(c)}</small>
                <button type="button" draggable={false} className="funil-attachment-action"
                  onDragStart={e=>e.preventDefault()} onClick={e=>{e.stopPropagation();abrirArquivos(c)}}
                  title="Anexos do lead/cliente"><Paperclip size={13}/> Anexos</button>
                {busy&&<small>Movendo...</small>}
                <label className="v3-funil-mobile-move" onClick={e=>e.stopPropagation()}>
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

    {abrirNovoLead&&<div className="funil-modal-backdrop" onClick={()=>fecharNovoLead()}>
      <form className="funil-modal" onClick={e=>e.stopPropagation()} onSubmit={cadastrarLead}>
        <header><div><span>FUNIL COMERCIAL</span><h2>Criar novo lead</h2></div><button type="button" onClick={fecharNovoLead} disabled={salvandoLead} aria-label="Fechar"><X size={18}/></button></header>
        <p>Registre um novo contato para acompanhar posteriormente. Você poderá complementar o cadastro em Clientes.</p>
        <label>Nome completo <input autoFocus required maxLength={180} value={leadNome} onChange={e=>setLeadNome(e.target.value)} placeholder="Nome completo do interessado"/></label>
        <label>Telefone para contato <input required type="tel" value={leadTelefone} onChange={e=>setLeadTelefone(telefoneFormatado(e.target.value))} placeholder="(75) 99999-9999" maxLength={16}/></label>
        <label>Origem do lead
          <input required list="origens-lead-funil" maxLength={100} value={leadOrigem} disabled={salvandoLead}
            onChange={e=>setLeadOrigem(e.target.value)} placeholder="Selecione ou digite uma nova origem"/>
          <datalist id="origens-lead-funil">{origensDisponiveis.map(o=><option key={chaveOrigem(o)} value={o}/>)}</datalist>
          <small>Você pode escolher uma sugestão ou digitar uma nova origem.</small>
        </label>
        <section className="funil-file-upload funil-lead-upload">
          <label>Anexar PDF ou outro arquivo (até 150 MB cada)
            <input type="file" multiple disabled={salvandoLead}
              accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.zip,.mp4,.mov,.webm,.mp3,.m4a"
              onChange={adicionarArquivosNovoLead}/>
          </label>
          {arquivosNovoLead.length>0&&<div className="funil-lead-files">
            {arquivosNovoLead.map((a,i)=><div key={[a.name,a.size,a.lastModified].join(':')} className="funil-file-item">
              <Paperclip size={15}/>
              <div><strong title={a.name}>{a.name}</strong><small>{tamanhoArquivo(a.size)}</small></div>
              <button type="button" title="Remover arquivo" disabled={salvandoLead}
                onClick={()=>setArquivosNovoLead(v=>v.filter((_,j)=>j!==i))}><X size={15}/></button>
            </div>)}
          </div>}
          <small>Opcional. Os arquivos serão enviados ao salvar o lead.</small>
        </section>
        {leadCriado&&<div className="success-box">Lead já cadastrado. Continue o envio dos arquivos pendentes sem criar outro registro.</div>}
        {progressoNovoLead&&<div className="funil-upload-progress" role="status">{progressoNovoLead}</div>}
        {erroLead&&<div className="error-box">{erroLead}</div>}
        <footer><button type="button" className="btn-secondary" onClick={fecharNovoLead} disabled={salvandoLead}>Cancelar</button><button type="submit" disabled={salvandoLead} className="funil-add-lead">{salvandoLead?'Salvando...':leadCriado?'Concluir anexos':'Cadastrar lead'}</button></footer>
      </form>
    </div>}

    {leadDetalhes&&<div className="funil-modal-backdrop" onClick={()=>setLeadDetalhes(null)}>
      <section className="funil-modal funil-details-modal" role="dialog" aria-modal="true" aria-label="Informações do lead" onClick={e=>e.stopPropagation()}>
        <header>
          <div><span>FUNIL COMERCIAL</span><h2>Informações do lead</h2></div>
          <button type="button" onClick={()=>setLeadDetalhes(null)} aria-label="Fechar"><X size={18}/></button>
        </header>
        <div className="funil-details-list">
          <div><span>Nome completo</span><strong>{nomeCliente(leadDetalhes)}</strong></div>
          <div><span>Telefone</span><strong>{contatoCliente(leadDetalhes)}</strong></div>
          <div><span>Etapa</span><strong>{etapaCliente(clientes.find(c=>String(idCliente(c))===String(idCliente(leadDetalhes)))||leadDetalhes)}</strong></div>
        </div>
        <footer>
          <button type="button" className="btn-secondary" onClick={()=>setLeadDetalhes(null)}>Fechar</button>
          <button type="button" className="funil-add-lead" onClick={()=>{
            const selecionado=leadDetalhes
            setLeadDetalhes(null)
            abrirArquivos(selecionado)
          }}><Paperclip size={15}/> Ver anexos</button>
        </footer>
      </section>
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

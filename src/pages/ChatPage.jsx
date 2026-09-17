import { useEffect, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import {
  Download, FileText, Image as ImageIcon, MessageCircle, MoreVertical,
  Paperclip, Pencil, Plus, Reply, Send, Trash2, Users, X
} from 'lucide-react'
import { apiFetch, getToken } from '../services/api'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import './ChatPage.css'

const API_BASE =
  import.meta.env.VITE_AVANTE_API_BASE ||
  'https://api-v3.avantecx.com.br'

function nomeConversa(conversa, meuId) {
  if (conversa.tipo === 'GRUPO') return conversa.nome || 'Grupo'
  const outro=(conversa.participantes||[]).find(p=>String(p.id)!==String(meuId))
  return outro?.nome || 'Conversa'
}

function outroUsuario(conversa, meuId) {
  return (conversa?.participantes||[]).find(p=>String(p.id)!==String(meuId))
}

function fotoConversa(conversa, meuId) {
  if (conversa.tipo === 'GRUPO') return ''
  return outroUsuario(conversa, meuId)?.fotoUrl || ''
}

function horario(valor) {
  if (!valor) return ''
  try {
    return new Date(valor).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
  } catch { return '' }
}

function tamanhoArquivo(bytes) {
  const n=Number(bytes||0)
  if(n<1024)return `${n} B`
  if(n<1024*1024)return `${(n/1024).toFixed(1)} KB`
  return `${(n/1024/1024).toFixed(1)} MB`
}

function isImagem(anexo) {
  return String(anexo?.mimeType||'').startsWith('image/')
}

export default function ChatPage() {
  const { user } = useAuth()
  const meuId=user?.id||user?.USUARIO_ID||user?.usuarioId||''

  const [conversas,setConversas]=useState([])
  const [usuarios,setUsuarios]=useState([])
  const [selecionada,setSelecionada]=useState(null)
  const [mensagens,setMensagens]=useState([])
  const [texto,setTexto]=useState('')
  const [erro,setErro]=useState('')
  const [conectado,setConectado]=useState(false)
  const [novoAberto,setNovoAberto]=useState(false)
  const [selecionados,setSelecionados]=useState([])
  const [nomeGrupo,setNomeGrupo]=useState('')
  const [busca,setBusca]=useState('')
  const [resposta,setResposta]=useState(null)
  const [editando,setEditando]=useState(null)
  const [menuMensagem,setMenuMensagem]=useState(null)
  const [arquivo,setArquivo]=useState(null)
  const [enviandoArquivo,setEnviandoArquivo]=useState(false)
  const [digitando,setDigitando]=useState('')
  const [onlineIds,setOnlineIds]=useState(()=>new Set())

  const socketRef=useRef(null)
  const fimRef=useRef(null)
  const selecionadaRef=useRef(null)
  const fileInputRef=useRef(null)
  const typingTimerRef=useRef(null)
  selecionadaRef.current=selecionada

  async function carregarConversas(){
    try{
      const r=await apiFetch('/chat/conversas')
      const lista=r.conversas||[]
      setConversas(lista)
      const atual=selecionadaRef.current
      if(atual){
        const nova=lista.find(c=>String(c.id)===String(atual.id))
        if(nova)setSelecionada(nova)
      }
    }catch(e){setErro(e.message)}
  }

  async function carregarUsuarios(){
    try{
      const r=await apiFetch('/chat/usuarios')
      setUsuarios(r.usuarios||[])
    }catch(e){setErro(e.message)}
  }

  async function abrirConversa(conversa){
    try{
      setErro('')
      setSelecionada(conversa)
      setResposta(null);setEditando(null);setMenuMensagem(null);setDigitando('')

      const r=await apiFetch(`/chat/conversas/${encodeURIComponent(conversa.id)}/mensagens`)
      setMensagens(r.mensagens||[])

      socketRef.current?.emit('chat:join',{conversaId:conversa.id})

      await apiFetch(`/chat/conversas/${encodeURIComponent(conversa.id)}/lidas`,{
        method:'POST',body:'{}'
      })

      setConversas(lista=>lista.map(c=>
        String(c.id)===String(conversa.id)?{...c,naoLidas:0}:c
      ))

      window.dispatchEvent(new CustomEvent('avante:chat-read'))
    }catch(e){setErro(e.message)}
  }

  useEffect(()=>{
    carregarConversas()
    carregarUsuarios()

    const token=getToken()
    const socket=io(`${API_BASE}/chat`,{
      path:'/socket.io',auth:{token},
      transports:['polling','websocket'],upgrade:true,tryAllTransports:true,
      reconnection:true,reconnectionAttempts:Infinity,
      reconnectionDelay:1000,reconnectionDelayMax:5000,timeout:20000
    })

    socketRef.current=socket
    socket.on('connect',()=>{setConectado(true);setErro('')})
    socket.on('disconnect',()=>setConectado(false))
    socket.on('connect_error',e=>{
      setConectado(false)
      setErro(e?.message==='websocket error'?'Conectando ao chat...':(e.message||'Falha na conexão do chat.'))
    })

    socket.on('chat:presenca-lista',({usuarios:ids=[]})=>{
      setOnlineIds(new Set(ids.map(String)))
    })

    socket.on('chat:presenca',({usuarioId,online})=>{
      setOnlineIds(atual=>{
        const proximo=new Set(atual)
        const chave=String(usuarioId)
        if(online)proximo.add(chave);else proximo.delete(chave)
        return proximo
      })
    })

    socket.on('chat:digitando',evento=>{
      const atual=selecionadaRef.current
      if(!atual||String(atual.id)!==String(evento.conversaId))return
      setDigitando(evento.digitando?`${evento.usuarioNome} está digitando...`:'')
    })

    socket.on('chat:mensagem',msg=>{
      const atual=selecionadaRef.current
      if(atual&&String(atual.id)===String(msg.conversaId)){
        setMensagens(lista=>{
          if(lista.some(m=>String(m.id)===String(msg.id)))return lista
          return [...lista,msg]
        })
        apiFetch(`/chat/conversas/${encodeURIComponent(msg.conversaId)}/lidas`,{
          method:'POST',body:'{}'
        }).catch(()=>{})
      }
      carregarConversas()
    })

    socket.on('chat:mensagem-atualizada',msg=>{
      setMensagens(lista=>lista.map(m=>String(m.id)===String(msg.id)?msg:m))
      carregarConversas()
    })

    socket.on('chat:atualizar',()=>carregarConversas())

    return ()=>{socket.disconnect();socketRef.current=null}
  },[])

  useEffect(()=>{
    fimRef.current?.scrollIntoView({behavior:'smooth'})
  },[mensagens])

  function avisarDigitando(valor){
    setTexto(valor)
    if(!selecionada||!socketRef.current)return

    socketRef.current.emit('chat:digitando',{conversaId:selecionada.id,digitando:true})
    clearTimeout(typingTimerRef.current)
    typingTimerRef.current=setTimeout(()=>{
      socketRef.current?.emit('chat:digitando',{conversaId:selecionada.id,digitando:false})
    },900)
  }

  async function enviar(e){
    e?.preventDefault()
    if(editando)return salvarEdicao()

    const mensagem=texto.trim()
    if(arquivo)return enviarAnexo(mensagem)
    if(!mensagem||!selecionada)return

    if(!socketRef.current?.connected){
      setErro('Chat desconectado. Aguarde a reconexão.')
      return
    }

    setTexto('');setErro('')
    socketRef.current.emit('chat:digitando',{conversaId:selecionada.id,digitando:false})

    socketRef.current.emit('chat:mensagem',{
      conversaId:selecionada.id,
      mensagem,
      respostaParaId:resposta?.id||null
    },ack=>{
      if(!ack?.sucesso){
        setTexto(mensagem)
        setErro(ack?.erro||'Não foi possível enviar a mensagem.')
        return
      }
      setResposta(null)
    })
  }

  async function enviarAnexo(mensagem=''){
    if(!arquivo||!selecionada)return
    try{
      setEnviandoArquivo(true);setErro('')
      const form=new FormData()
      form.append('arquivo',arquivo)
      if(mensagem)form.append('mensagem',mensagem)
      if(resposta?.id)form.append('respostaParaId',String(resposta.id))

      await apiFetch(`/chat/conversas/${encodeURIComponent(selecionada.id)}/anexos`,{
        method:'POST',body:form
      })

      setArquivo(null);setTexto('');setResposta(null)
      if(fileInputRef.current)fileInputRef.current.value=''
    }catch(e){setErro(e.message)}
    finally{setEnviandoArquivo(false)}
  }

  function iniciarResposta(m){setMenuMensagem(null);setEditando(null);setResposta(m)}
  function iniciarEdicao(m){setMenuMensagem(null);setResposta(null);setEditando(m);setTexto(m.mensagem||'')}

  function salvarEdicao(){
    const nova=texto.trim()
    if(!nova||!editando)return

    socketRef.current?.emit('chat:editar',{
      mensagemId:editando.id,mensagem:nova
    },ack=>{
      if(!ack?.sucesso){
        setErro(ack?.erro||'Não foi possível editar a mensagem.')
        return
      }
      setEditando(null);setTexto('')
    })
  }

  function excluirMensagem(m){
    setMenuMensagem(null)
    if(!confirm('Excluir esta mensagem?'))return
    socketRef.current?.emit('chat:excluir',{mensagemId:m.id},ack=>{
      if(!ack?.sucesso)setErro(ack?.erro||'Não foi possível excluir a mensagem.')
    })
  }

  async function abrirAnexo(anexo,download=false){
    try{
      const token=getToken()
      const response=await fetch(
        `${API_BASE}/chat/anexos/${encodeURIComponent(anexo.id)}${download?'?download=1':''}`,
        {headers:token?{Authorization:`Bearer ${token}`}:{}})

      if(!response.ok)throw new Error('Não foi possível abrir o anexo.')
      const blob=await response.blob()
      const url=URL.createObjectURL(blob)

      if(download){
        const a=document.createElement('a')
        a.href=url;a.download=anexo.nome||'arquivo'
        document.body.appendChild(a);a.click();a.remove()
      }else{
        window.open(url,'_blank','noopener,noreferrer')
      }
      setTimeout(()=>URL.revokeObjectURL(url),30000)
    }catch(e){setErro(e.message)}
  }

  function alternarUsuario(id){
    setSelecionados(lista=>lista.includes(id)?lista.filter(x=>x!==id):[...lista,id])
  }

  async function criarConversa(){
    try{
      setErro('')
      if(!selecionados.length){setErro('Selecione pelo menos um usuário.');return}
      if(selecionados.length>1&&!nomeGrupo.trim()){setErro('Informe o nome do grupo.');return}

      const r=await apiFetch('/chat/conversas',{
        method:'POST',
        body:JSON.stringify({participantes:selecionados,nome:nomeGrupo.trim()})
      })

      setNovoAberto(false);setSelecionados([]);setNomeGrupo('')

      const lista=await apiFetch('/chat/conversas')
      const conversa=(lista.conversas||[]).find(c=>String(c.id)===String(r.conversaId))
      setConversas(lista.conversas||[])
      if(conversa)await abrirConversa(conversa)
    }catch(e){setErro(e.message)}
  }

  const conversasFiltradas=useMemo(()=>{
    const q=busca.trim().toLowerCase()
    if(!q)return conversas
    return conversas.filter(c=>
      (nomeConversa(c,meuId)+' '+(c.ultimaMensagem||'')).toLowerCase().includes(q)
    )
  },[conversas,busca,meuId])

  const outro=selecionada?outroUsuario(selecionada,meuId):null
  const conversaOnline=selecionada?.tipo==='INDIVIDUAL'&&outro&&onlineIds.has(String(outro.id))

  return <div className="avante-chat-page">
    <div className="chat-heading">
      <div><span className="eyebrow">COMUNICAÇÃO INTERNA</span><h1>Chat AVANTE</h1>
      <p>Converse com os usuários do AVANTE CX em tempo real.</p></div>
      <div className={`chat-status ${conectado?'online':''}`}><span/>{conectado?'Online':'Reconectando...'}</div>
    </div>

    {erro&&<div className="error-box chat-error">{erro}<button type="button" onClick={()=>setErro('')}>×</button></div>}

    <div className="chat-shell">
      <aside className={`chat-sidebar ${selecionada?'has-selected':''}`}>
        <div className="chat-sidebar-top">
          <input placeholder="Buscar conversa..." value={busca} onChange={e=>setBusca(e.target.value)}/>
          <button type="button" className="chat-new-button" onClick={()=>setNovoAberto(true)} title="Nova conversa"><Plus size={18}/></button>
        </div>

        <div className="chat-conversation-list">
          {conversasFiltradas.length===0&&<div className="chat-empty-list"><MessageCircle size={28}/><b>Nenhuma conversa</b><span>Comece uma nova conversa.</span></div>}

          {conversasFiltradas.map(c=>{
            const ativo=String(selecionada?.id)===String(c.id)
            const outroLista=outroUsuario(c,meuId)
            const estaOnline=c.tipo==='INDIVIDUAL'&&outroLista&&onlineIds.has(String(outroLista.id))
            return <button type="button" key={c.id} className={`chat-conversation-item ${ativo?'active':''}`} onClick={()=>abrirConversa(c)}>
              <span className="chat-avatar-wrap"><Avatar name={nomeConversa(c,meuId)} src={fotoConversa(c,meuId)} size="md"/>{estaOnline&&<i className="chat-online-dot"/>}</span>
              <span className="chat-conversation-body">
                <span className="chat-conversation-line"><b>{nomeConversa(c,meuId)}</b><small>{horario(c.ultimaMensagemEm)}</small></span>
                <span className="chat-conversation-line bottom"><span className="chat-last-message">{c.ultimaMensagem||'Conversa iniciada'}</span>
                {Number(c.naoLidas||0)>0&&<i className="chat-badge">{Number(c.naoLidas)}</i>}</span>
              </span>
            </button>
          })}
        </div>
      </aside>

      <section className={`chat-main ${selecionada?'open':''}`}>
        {!selecionada?<div className="chat-welcome"><div className="chat-welcome-icon"><MessageCircle size={46}/></div><h2>Chat AVANTE</h2><p>Selecione uma conversa ou clique em + para iniciar.</p></div>:<>
          <header className="chat-main-header">
            <button type="button" className="chat-back-mobile" onClick={()=>setSelecionada(null)}>‹</button>
            <span className="chat-avatar-wrap"><Avatar name={nomeConversa(selecionada,meuId)} src={fotoConversa(selecionada,meuId)} size="md"/>{conversaOnline&&<i className="chat-online-dot"/>}</span>
            <div><b>{nomeConversa(selecionada,meuId)}</b>
            <small>{digitando||(selecionada.tipo==='GRUPO'?`${(selecionada.participantes||[]).length} participantes`:(conversaOnline?'Online':'Offline'))}</small></div>
          </header>

          <div className="chat-messages">
            {mensagens.length===0&&<div className="chat-no-messages">Esta conversa ainda não possui mensagens.</div>}
            {mensagens.map(m=>{
              const minha=String(m.usuarioId)===String(meuId)
              return <div key={m.id} className={`chat-message-row ${minha?'mine':''}`}>
                <div className={`chat-message-bubble ${m.excluido?'deleted':''}`}>
                  {!m.excluido&&<button type="button" className="chat-message-menu-button" onClick={()=>setMenuMensagem(String(menuMensagem)===String(m.id)?null:m.id)}><MoreVertical size={15}/></button>}

                  {String(menuMensagem)===String(m.id)&&<div className="chat-message-menu">
                    <button type="button" onClick={()=>iniciarResposta(m)}><Reply size={14}/>Responder</button>
                    {minha&&!m.anexo&&<button type="button" onClick={()=>iniciarEdicao(m)}><Pencil size={14}/>Editar</button>}
                    {minha&&<button type="button" className="danger" onClick={()=>excluirMensagem(m)}><Trash2 size={14}/>Excluir</button>}
                  </div>}

                  {!minha&&selecionada.tipo==='GRUPO'&&!m.excluido&&<b className="chat-message-author">{m.usuarioNome}</b>}

                  {m.excluido?<div className="chat-deleted-text">Mensagem excluída</div>:<>
                    {m.resposta&&<div className="chat-reply-quote"><b>{m.resposta.usuarioNome}</b><span>{m.resposta.mensagem||'Mensagem'}</span></div>}
                    {m.mensagem&&<div className="chat-message-text">{m.mensagem}</div>}
                    {m.anexo&&<div className="chat-attachment">
                      <button type="button" className={isImagem(m.anexo)?'chat-image-attachment':'chat-file-attachment'} onClick={()=>abrirAnexo(m.anexo,false)}>
                        {isImagem(m.anexo)?<ImageIcon size={22}/>:<FileText size={22}/>}
                        <span><b>{m.anexo.nome}</b><small>{tamanhoArquivo(m.anexo.tamanho)}</small></span>
                      </button>
                      <button type="button" className="chat-download-button" title="Baixar" onClick={()=>abrirAnexo(m.anexo,true)}><Download size={16}/></button>
                    </div>}
                  </>}

                  <small className="chat-message-time">{horario(m.criadoEm)}{m.editadoEm&&!m.excluido?' · editada':''}</small>
                </div>
              </div>
            })}
            <div ref={fimRef}/>
          </div>

          {(resposta||editando||arquivo)&&<div className="chat-compose-context">
            <div><b>{editando?'Editando mensagem':arquivo?'Arquivo selecionado':`Respondendo a ${resposta?.usuarioNome||'mensagem'}`}</b>
            <span>{arquivo?`${arquivo.name} · ${tamanhoArquivo(arquivo.size)}`:editando?editando.mensagem:(resposta?.mensagem||'Mensagem')}</span></div>
            <button type="button" onClick={()=>{
              setResposta(null);setEditando(null);setArquivo(null)
              if(editando)setTexto('')
              if(fileInputRef.current)fileInputRef.current.value=''
            }}><X size={16}/></button>
          </div>}

          <form className="chat-compose" onSubmit={enviar}>
            <input ref={fileInputRef} type="file" hidden accept=".jpg,.jpeg,.png,.webp,.pdf,.txt,.doc,.docx,.xls,.xlsx" onChange={e=>{
              const selecionado=e.target.files?.[0]||null
              if(selecionado&&selecionado.size>8*1024*1024){
                setErro('O arquivo deve ter no máximo 8 MB.')
                e.target.value='';return
              }
              setArquivo(selecionado)
            }}/>
            <button type="button" className="chat-attach-button" title="Anexar arquivo" disabled={enviandoArquivo||!!editando} onClick={()=>fileInputRef.current?.click()}><Paperclip size={18}/></button>
            <textarea rows="1" placeholder={editando?'Edite a mensagem...':arquivo?'Adicione uma mensagem ao arquivo...':'Digite uma mensagem...'}
              value={texto} onChange={e=>avisarDigitando(e.target.value)}
              onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();enviar()}}}/>
            <button type="submit" disabled={enviandoArquivo||(!texto.trim()&&!arquivo)}><Send size={18}/></button>
          </form>
        </>}
      </section>
    </div>

    {novoAberto&&<div className="modal-backdrop"><div className="modal-card chat-new-modal">
      <div className="modal-head"><div><h2>Nova conversa</h2><p>Selecione uma pessoa ou várias para criar um grupo.</p></div>
      <button type="button" onClick={()=>{setNovoAberto(false);setSelecionados([]);setNomeGrupo('')}}><X size={20}/></button></div>

      {selecionados.length>1&&<label className="chat-group-name">Nome do grupo
        <input placeholder="Ex.: Equipe Paulo Afonso" value={nomeGrupo} onChange={e=>setNomeGrupo(e.target.value)} maxLength={150}/>
      </label>}

      <div className="chat-user-picker">
        {usuarios.map(u=><label key={u.id} className="chat-user-option">
          <input type="checkbox" checked={selecionados.includes(u.id)} onChange={()=>alternarUsuario(u.id)}/>
          <Avatar name={u.nome} src={u.fotoUrl} size="sm"/>
          <span><b>{u.nome}</b><small>{u.perfil||u.email}</small></span>
        </label>)}
      </div>

      <div className="modal-actions">
        <button className="btn-secondary" type="button" onClick={()=>{setNovoAberto(false);setSelecionados([]);setNomeGrupo('')}}>Cancelar</button>
        <button className="btn-primary" type="button" onClick={criarConversa}><Users size={16}/>{selecionados.length>1?'Criar grupo':'Iniciar conversa'}</button>
      </div>
    </div></div>}
  </div>
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { MessageCircle, Plus, Send, Users, X } from 'lucide-react'
import { apiFetch, getToken } from '../services/api'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import './ChatPage.css'

const API_BASE =
  import.meta.env.VITE_AVANTE_API_BASE ||
  'https://api-v3.avantecx.com.br'

function nomeConversa(conversa, meuId) {
  if (conversa.tipo === 'GRUPO') {
    return conversa.nome || 'Grupo'
  }

  const outro =
    (conversa.participantes || [])
      .find((p) => String(p.id) !== String(meuId))

  return outro?.nome || 'Conversa'
}

function fotoConversa(conversa, meuId) {
  if (conversa.tipo === 'GRUPO') return ''

  const outro =
    (conversa.participantes || [])
      .find((p) => String(p.id) !== String(meuId))

  return outro?.fotoUrl || ''
}

function horario(valor) {
  if (!valor) return ''
  try {
    return new Date(valor).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return ''
  }
}

export default function ChatPage() {
  const { user } = useAuth()
  const meuId = user?.id || user?.USUARIO_ID || user?.usuarioId || ''

  const [conversas, setConversas] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [selecionada, setSelecionada] = useState(null)
  const [mensagens, setMensagens] = useState([])
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const [conectado, setConectado] = useState(false)
  const [novoAberto, setNovoAberto] = useState(false)
  const [selecionados, setSelecionados] = useState([])
  const [nomeGrupo, setNomeGrupo] = useState('')
  const [busca, setBusca] = useState('')

  const socketRef = useRef(null)
  const fimRef = useRef(null)
  const selecionadaRef = useRef(null)

  selecionadaRef.current = selecionada

  async function carregarConversas() {
    try {
      const r = await apiFetch('/chat/conversas')
      const lista = r.conversas || []
      setConversas(lista)

      const atual = selecionadaRef.current
      if (atual) {
        const nova =
          lista.find((c) => String(c.id) === String(atual.id))
        if (nova) setSelecionada(nova)
      }
    } catch (e) {
      setErro(e.message)
    }
  }

  async function carregarUsuarios() {
    try {
      const r = await apiFetch('/chat/usuarios')
      setUsuarios(r.usuarios || [])
    } catch (e) {
      setErro(e.message)
    }
  }

  async function abrirConversa(conversa) {
    try {
      setErro('')
      setSelecionada(conversa)

      const r = await apiFetch(
        `/chat/conversas/${encodeURIComponent(conversa.id)}/mensagens`
      )

      setMensagens(r.mensagens || [])

      socketRef.current?.emit(
        'chat:join',
        { conversaId: conversa.id }
      )

      await apiFetch(
        `/chat/conversas/${encodeURIComponent(conversa.id)}/lidas`,
        { method: 'POST', body: '{}' }
      )

      setConversas((lista) =>
        lista.map((c) =>
          String(c.id) === String(conversa.id)
            ? { ...c, naoLidas: 0 }
            : c
        )
      )

      window.dispatchEvent(
        new CustomEvent('avante:chat-read')
      )
    } catch (e) {
      setErro(e.message)
    }
  }

  useEffect(() => {
    carregarConversas()
    carregarUsuarios()

    const token = getToken()

    const socket = io(`${API_BASE}/chat`, {
      path: '/socket.io',
      auth: { token },

      // Railway / proxy reverso:
      // inicia por HTTP long-polling e só depois tenta upgrade para WebSocket.
      // Isso evita o erro "websocket error" quando o upgrade direto é bloqueado.
      transports: ['polling', 'websocket'],
      upgrade: true,
      tryAllTransports: true,

      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000
    })

    socketRef.current = socket

    socket.on('connect', () => setConectado(true))
    socket.on('disconnect', () => setConectado(false))
    socket.on('connect_error', (e) => {
      setConectado(false)
      setErro(
        e?.message === 'websocket error'
          ? 'Conectando ao chat...'
          : (e.message || 'Falha na conexão do chat.')
      )
    })

    socket.io.on('upgrade', () => {
      setErro('')
    })

    socket.on('chat:mensagem', (msg) => {
      const atual = selecionadaRef.current

      if (
        atual &&
        String(atual.id) === String(msg.conversaId)
      ) {
        setMensagens((lista) => {
          if (lista.some((m) => String(m.id) === String(msg.id))) {
            return lista
          }
          return [...lista, msg]
        })

        apiFetch(
          `/chat/conversas/${encodeURIComponent(msg.conversaId)}/lidas`,
          { method: 'POST', body: '{}' }
        ).catch(() => {})
      }

      carregarConversas()
    })

    socket.on('chat:atualizar', () => {
      carregarConversas()
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [])

  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensagens])

  async function enviar(e) {
    e?.preventDefault()

    const mensagem = texto.trim()
    if (!mensagem || !selecionada) return

    if (!socketRef.current?.connected) {
      setErro('Chat desconectado. Aguarde a reconexão.')
      return
    }

    setTexto('')
    setErro('')

    socketRef.current.emit(
      'chat:mensagem',
      {
        conversaId: selecionada.id,
        mensagem
      },
      (ack) => {
        if (!ack?.sucesso) {
          setTexto(mensagem)
          setErro(ack?.erro || 'Não foi possível enviar a mensagem.')
        }
      }
    )
  }

  function alternarUsuario(id) {
    setSelecionados((lista) =>
      lista.includes(id)
        ? lista.filter((x) => x !== id)
        : [...lista, id]
    )
  }

  async function criarConversa() {
    try {
      setErro('')

      if (!selecionados.length) {
        setErro('Selecione pelo menos um usuário.')
        return
      }

      if (selecionados.length > 1 && !nomeGrupo.trim()) {
        setErro('Informe o nome do grupo.')
        return
      }

      const r = await apiFetch('/chat/conversas', {
        method: 'POST',
        body: JSON.stringify({
          participantes: selecionados,
          nome: nomeGrupo.trim()
        })
      })

      setNovoAberto(false)
      setSelecionados([])
      setNomeGrupo('')

      await carregarConversas()

      const lista = await apiFetch('/chat/conversas')
      const conversa =
        (lista.conversas || [])
          .find((c) => String(c.id) === String(r.conversaId))

      if (conversa) {
        setConversas(lista.conversas || [])
        await abrirConversa(conversa)
      }
    } catch (e) {
      setErro(e.message)
    }
  }

  const conversasFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (!q) return conversas

    return conversas.filter((c) =>
      (
        nomeConversa(c, meuId) + ' ' +
        (c.ultimaMensagem || '')
      )
        .toLowerCase()
        .includes(q)
    )
  }, [conversas, busca, meuId])

  return (
    <div className="avante-chat-page">
      <div className="chat-heading">
        <div>
          <span className="eyebrow">COMUNICAÇÃO INTERNA</span>
          <h1>Chat AVANTE</h1>
          <p>
            Converse com os usuários do AVANTE CX em tempo real.
          </p>
        </div>

        <div className={`chat-status ${conectado ? 'online' : ''}`}>
          <span />
          {conectado ? 'Online' : 'Reconectando...'}
        </div>
      </div>

      {erro && (
        <div className="error-box chat-error">
          {erro}
          <button type="button" onClick={() => setErro('')}>×</button>
        </div>
      )}

      <div className="chat-shell">
        <aside className={`chat-sidebar ${selecionada ? 'has-selected' : ''}`}>
          <div className="chat-sidebar-top">
            <input
              placeholder="Buscar conversa..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />

            <button
              type="button"
              className="chat-new-button"
              onClick={() => setNovoAberto(true)}
              title="Nova conversa"
            >
              <Plus size={18}/>
            </button>
          </div>

          <div className="chat-conversation-list">
            {conversasFiltradas.length === 0 && (
              <div className="chat-empty-list">
                <MessageCircle size={28}/>
                <b>Nenhuma conversa</b>
                <span>Comece uma nova conversa.</span>
              </div>
            )}

            {conversasFiltradas.map((c) => {
              const ativo =
                String(selecionada?.id) === String(c.id)

              return (
                <button
                  type="button"
                  key={c.id}
                  className={`chat-conversation-item ${ativo ? 'active' : ''}`}
                  onClick={() => abrirConversa(c)}
                >
                  <Avatar
                    name={nomeConversa(c, meuId)}
                    src={fotoConversa(c, meuId)}
                    size="md"
                  />

                  <span className="chat-conversation-body">
                    <span className="chat-conversation-line">
                      <b>{nomeConversa(c, meuId)}</b>
                      <small>{horario(c.ultimaMensagemEm)}</small>
                    </span>

                    <span className="chat-conversation-line bottom">
                      <span className="chat-last-message">
                        {c.ultimaMensagem || 'Conversa iniciada'}
                      </span>

                      {Number(c.naoLidas || 0) > 0 && (
                        <i className="chat-badge">
                          {Number(c.naoLidas)}
                        </i>
                      )}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </aside>

        <section className={`chat-main ${selecionada ? 'open' : ''}`}>
          {!selecionada ? (
            <div className="chat-welcome">
              <div className="chat-welcome-icon">
                <MessageCircle size={46}/>
              </div>
              <h2>Chat AVANTE</h2>
              <p>
                Selecione uma conversa ou clique em + para iniciar.
              </p>
            </div>
          ) : (
            <>
              <header className="chat-main-header">
                <button
                  type="button"
                  className="chat-back-mobile"
                  onClick={() => setSelecionada(null)}
                >
                  ‹
                </button>

                <Avatar
                  name={nomeConversa(selecionada, meuId)}
                  src={fotoConversa(selecionada, meuId)}
                  size="md"
                />

                <div>
                  <b>{nomeConversa(selecionada, meuId)}</b>
                  <small>
                    {selecionada.tipo === 'GRUPO'
                      ? `${(selecionada.participantes || []).length} participantes`
                      : 'Conversa individual'}
                  </small>
                </div>
              </header>

              <div className="chat-messages">
                {mensagens.length === 0 && (
                  <div className="chat-no-messages">
                    Esta conversa ainda não possui mensagens.
                  </div>
                )}

                {mensagens.map((m) => {
                  const minha =
                    String(m.usuarioId) === String(meuId)

                  return (
                    <div
                      key={m.id}
                      className={`chat-message-row ${minha ? 'mine' : ''}`}
                    >
                      <div className="chat-message-bubble">
                        {!minha && selecionada.tipo === 'GRUPO' && (
                          <b className="chat-message-author">
                            {m.usuarioNome}
                          </b>
                        )}

                        <div>{m.mensagem}</div>

                        <small>{horario(m.criadoEm)}</small>
                      </div>
                    </div>
                  )
                })}

                <div ref={fimRef}/>
              </div>

              <form className="chat-compose" onSubmit={enviar}>
                <textarea
                  rows="1"
                  placeholder="Digite uma mensagem..."
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      enviar()
                    }
                  }}
                />

                <button type="submit" disabled={!texto.trim()}>
                  <Send size={18}/>
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      {novoAberto && (
        <div className="modal-backdrop">
          <div className="modal-card chat-new-modal">
            <div className="modal-head">
              <div>
                <h2>Nova conversa</h2>
                <p>Selecione uma pessoa ou várias para criar um grupo.</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setNovoAberto(false)
                  setSelecionados([])
                  setNomeGrupo('')
                }}
              >
                <X size={20}/>
              </button>
            </div>

            {selecionados.length > 1 && (
              <label className="chat-group-name">
                Nome do grupo
                <input
                  placeholder="Ex.: Equipe Paulo Afonso"
                  value={nomeGrupo}
                  onChange={(e) => setNomeGrupo(e.target.value)}
                  maxLength={150}
                />
              </label>
            )}

            <div className="chat-user-picker">
              {usuarios.map((u) => (
                <label key={u.id} className="chat-user-option">
                  <input
                    type="checkbox"
                    checked={selecionados.includes(u.id)}
                    onChange={() => alternarUsuario(u.id)}
                  />

                  <Avatar
                    name={u.nome}
                    src={u.fotoUrl}
                    size="sm"
                  />

                  <span>
                    <b>{u.nome}</b>
                    <small>{u.perfil || u.email}</small>
                  </span>
                </label>
              ))}
            </div>

            <div className="modal-actions">
              <button
                className="btn-secondary"
                type="button"
                onClick={() => {
                  setNovoAberto(false)
                  setSelecionados([])
                  setNomeGrupo('')
                }}
              >
                Cancelar
              </button>

              <button
                className="btn-primary"
                type="button"
                onClick={criarConversa}
              >
                <Users size={16}/>
                {selecionados.length > 1
                  ? 'Criar grupo'
                  : 'Iniciar conversa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

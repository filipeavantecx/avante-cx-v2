import { useEffect, useRef, useState } from 'react'
import { Bell, BellRing, Volume2, Eye, Smartphone, X } from 'lucide-react'
import { io } from 'socket.io-client'
import { Capacitor } from '@capacitor/core'
import { PushNotifications } from '@capacitor/push-notifications'
import { apiFetch, getToken } from '../services/api'
import { useAuth } from '../context/AuthContext'
import './ChatNotifications.css'

const API_BASE =
  import.meta.env.VITE_AVANTE_API_BASE ||
  'https://api-v3.avantecx.com.br'

const KEYS = {
  enabled: 'avanteChatNotifications',
  sound: 'avanteChatSound',
  preview: 'avanteChatPreview'
}

function lerBool(key, padrao = true) {
  const valor = localStorage.getItem(key)
  if (valor === null) return padrao
  return valor === '1'
}

function tocarSom() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return

    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.frequency.value = 740
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + 0.18
    )

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start()
    osc.stop(ctx.currentTime + 0.18)

    setTimeout(() => ctx.close().catch(() => {}), 300)
  } catch (_) {}
}

function tituloMensagem(msg) {
  return msg?.usuarioNome || 'AVANTE Chat'
}

function corpoMensagem(msg, preview) {
  if (!preview) return 'Você recebeu uma nova mensagem.'
  const texto = String(msg?.mensagem || '').trim()
  return texto || 'Você recebeu uma nova mensagem.'
}

export function ChatNotificationCenter({ onUnreadChange }) {
  const { user } = useAuth()
  const meuId =
    user?.id ||
    user?.USUARIO_ID ||
    user?.usuarioId ||
    ''

  const [toast, setToast] = useState(null)
  const portalSeenRef = useRef(new Set())
  const settingsRef = useRef({
    enabled: lerBool(KEYS.enabled, true),
    sound: lerBool(KEYS.sound, true),
    preview: lerBool(KEYS.preview, true)
  })

  async function atualizarNaoLidas() {
    try {
      const [r, portal] = await Promise.all([
        apiFetch('/chat/conversas').catch(() => ({ conversas: [] })),
        apiFetch('/portal-admin/chat/notificacoes').catch(() => ({ mensagens: [], total: 0 }))
      ])
      const totalChat = (r.conversas || []).reduce(
        (soma, c) => soma + Number(c.naoLidas || 0),
        0
      )
      const portalMensagens = portal.mensagens || []
      const totalPortal = Number(portal.total || portalMensagens.length || 0)

      for (const msg of [...portalMensagens].reverse()) {
        const id = String(msg.id)
        if (portalSeenRef.current.has(id)) continue
        portalSeenRef.current.add(id)
        notificarPortalCliente(msg)
      }

      onUnreadChange?.(totalChat + totalPortal)
    } catch (_) {}
  }

  function atualizarSettings() {
    settingsRef.current = {
      enabled: lerBool(KEYS.enabled, true),
      sound: lerBool(KEYS.sound, true),
      preview: lerBool(KEYS.preview, true)
    }
  }

  function notificarPortalCliente(msg) {
    const settings = settingsRef.current
    if (!settings.enabled) return

    const cliente = String(msg?.cliente_nome || 'Cliente AVANTE')
    const corpo = settings.preview
      ? String(msg?.mensagem || 'Nova mensagem no Portal do Cliente.')
      : 'Você recebeu uma nova mensagem de cliente.'

    setToast({
      id: 'portal-' + String(msg?.id || Date.now()),
      titulo: cliente,
      corpo
    })

    if (settings.sound) tocarSom()

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        const n = new Notification('Portal do Cliente · ' + cliente, {
          body: corpo,
          tag: 'avante-portal-cliente-' + String(msg?.id || ''),
          renotify: true
        })
        n.onclick = () => {
          window.focus()
          window.location.assign('/jornada')
          n.close()
        }
      } catch (_) {}
    }
  }

  function notificarMensagem(msg) {
    if (String(msg?.usuarioId) === String(meuId)) return

    const settings = settingsRef.current
    if (!settings.enabled) return

    const dentroChat =
      window.location.pathname === '/chat'

    if (!dentroChat) {
      setToast({
        id: Date.now(),
        titulo: tituloMensagem(msg),
        corpo: corpoMensagem(msg, settings.preview)
      })

      if (settings.sound) {
        tocarSom()
      }

      if (
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          const n = new Notification(
            tituloMensagem(msg),
            {
              body: corpoMensagem(msg, settings.preview),
              tag: `avante-chat-${msg.conversaId}`,
              renotify: true
            }
          )

          n.onclick = () => {
            window.focus()
            window.location.assign(
              `/chat?conversa=${encodeURIComponent(msg.conversaId)}`
            )
            n.close()
          }
        } catch (_) {}
      }
    }
  }

  useEffect(() => {
    atualizarNaoLidas()

    const settingsHandler = () => atualizarSettings()
    const readHandler = () => atualizarNaoLidas()

    window.addEventListener(
      'avante:chat-settings',
      settingsHandler
    )
    window.addEventListener(
      'avante:chat-read',
      readHandler
    )

    const token = getToken()

    const socket = io(`${API_BASE}/chat`, {
      path: '/socket.io',
      auth: { token },
      transports: ['polling', 'websocket'],
      upgrade: true,
      tryAllTransports: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000
    })

    socket.on('chat:mensagem', (msg) => {
      notificarMensagem(msg)
      setTimeout(atualizarNaoLidas, 250)
    })

    socket.on('chat:atualizar', () => {
      setTimeout(atualizarNaoLidas, 250)
    })

    const interval = setInterval(
      atualizarNaoLidas,
      8000
    )

    return () => {
      clearInterval(interval)
      socket.disconnect()
      window.removeEventListener(
        'avante:chat-settings',
        settingsHandler
      )
      window.removeEventListener(
        'avante:chat-read',
        readHandler
      )
    }
  }, [meuId])

  useEffect(() => {
    if (!toast) return

    const timer = setTimeout(
      () => setToast(null),
      5000
    )

    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    let removidos = false

    async function configurarPushNativo() {
      try {
        await PushNotifications.createChannel({
          id: 'avante_chat',
          name: 'Chat AVANTE',
          description: 'Mensagens do Chat AVANTE CX e Portal do Cliente',
          importance: 5,
          visibility: 1,
          vibration: true
        }).catch(() => {})

        let permissao =
          await PushNotifications.checkPermissions()

        if (permissao.receive === 'prompt') {
          permissao =
            await PushNotifications.requestPermissions()
        }

        if (permissao.receive !== 'granted') {
          return
        }

        await PushNotifications.addListener(
          'registration',
          async (tokenInfo) => {
            if (removidos) return

            try {
              await apiFetch('/chat/push-token', {
                method: 'POST',
                body: JSON.stringify({
                  token: tokenInfo.value,
                  plataforma: Capacitor.getPlatform()
                })
              })
            } catch (_) {}
          }
        )

        await PushNotifications.addListener(
          'registrationError',
          (erro) => {
            console.warn(
              'Push registration error:',
              erro
            )
          }
        )

        // Em primeiro plano o Socket.IO já exibe o aviso.
        // Evitamos notificação duplicada.
        await PushNotifications.addListener(
          'pushNotificationReceived',
          () => {}
        )

        await PushNotifications.addListener(
          'pushNotificationActionPerformed',
          (acao) => {
            const conversaId =
              acao.notification?.data?.conversaId

            if (conversaId) {
              window.location.assign(
                `/chat?conversa=${encodeURIComponent(conversaId)}`
              )
            } else {
              window.location.assign(String(toast?.id || '').startsWith('portal-') ? '/jornada' : '/chat')
            }
          }
        )

        await PushNotifications.register()
      } catch (erro) {
        console.warn(
          'Push nativo ainda não configurado:',
          erro
        )
      }
    }

    configurarPushNativo()

    return () => {
      removidos = true
      PushNotifications.removeAllListeners().catch(() => {})
    }
  }, [])

  if (!toast) return null

  return (
    <button
      type="button"
      className="chat-global-toast"
      onClick={() => {
        setToast(null)
        window.location.assign('/chat')
      }}
    >
      <BellRing size={20}/>
      <span>
        <b>{toast.titulo}</b>
        <small>{toast.corpo}</small>
      </span>
      <X
        size={15}
        onClick={(e) => {
          e.stopPropagation()
          setToast(null)
        }}
      />
    </button>
  )
}

export function ChatNotificationSettings({
  open,
  onClose
}) {
  const [enabled, setEnabled] = useState(
    () => lerBool(KEYS.enabled, true)
  )
  const [sound, setSound] = useState(
    () => lerBool(KEYS.sound, true)
  )
  const [preview, setPreview] = useState(
    () => lerBool(KEYS.preview, true)
  )
  const [permission, setPermission] = useState(
    () =>
      'Notification' in window
        ? Notification.permission
        : 'unsupported'
  )
  const [pushStatus, setPushStatus] =
    useState(null)

  useEffect(() => {
    if (!open) return

    apiFetch('/chat/notificacoes/status')
      .then(setPushStatus)
      .catch(() => setPushStatus(null))
  }, [open])

  function salvar(chave, valor) {
    localStorage.setItem(chave, valor ? '1' : '0')
    window.dispatchEvent(
      new CustomEvent('avante:chat-settings')
    )
  }

  async function ativarNavegador() {
    if (!('Notification' in window)) return

    const p =
      await Notification.requestPermission()

    setPermission(p)
  }

  if (!open) return null

  const nativo = Capacitor.isNativePlatform()

  return (
    <div className="modal-backdrop">
      <div className="modal-card chat-notification-modal">
        <div className="modal-head">
          <div>
            <h2>Notificações do Chat</h2>
            <p>
              Configure avisos, som e notificações do Chat AVANTE e do Portal do Cliente
              no navegador e Android.
            </p>
          </div>

          <button type="button" onClick={onClose}>
            <X size={20}/>
          </button>
        </div>

        <div className="notification-setting-list">
          <label>
            <span className="notification-setting-icon">
              <Bell size={18}/>
            </span>
            <span>
              <b>Receber notificações</b>
              <small>Avisos de novas mensagens.</small>
            </span>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => {
                setEnabled(e.target.checked)
                salvar(KEYS.enabled, e.target.checked)
              }}
            />
          </label>

          <label>
            <span className="notification-setting-icon">
              <Volume2 size={18}/>
            </span>
            <span>
              <b>Som de nova mensagem</b>
              <small>Toca um aviso discreto.</small>
            </span>
            <input
              type="checkbox"
              checked={sound}
              onChange={(e) => {
                setSound(e.target.checked)
                salvar(KEYS.sound, e.target.checked)
              }}
            />
          </label>

          <label>
            <span className="notification-setting-icon">
              <Eye size={18}/>
            </span>
            <span>
              <b>Mostrar prévia</b>
              <small>
                Exibe o conteúdo da mensagem no aviso.
              </small>
            </span>
            <input
              type="checkbox"
              checked={preview}
              onChange={(e) => {
                setPreview(e.target.checked)
                salvar(KEYS.preview, e.target.checked)
              }}
            />
          </label>
        </div>

        <div className="notification-platform-box">
          <div>
            <BellRing size={18}/>
            <span>
              <b>Navegador</b>
              <small>
                Status: {
                  permission === 'granted'
                    ? 'Permitido'
                    : permission === 'denied'
                      ? 'Bloqueado'
                      : permission === 'unsupported'
                        ? 'Não suportado'
                        : 'Aguardando permissão'
                }
              </small>
            </span>
          </div>

          {permission === 'default' && (
            <button
              type="button"
              className="btn-primary"
              onClick={ativarNavegador}
            >
              Ativar
            </button>
          )}
        </div>

        <div className="notification-platform-box">
          <div>
            <Smartphone size={18}/>
            <span>
              <b>Android / Firebase</b>
              <small>
                {
                  nativo
                    ? (
                      pushStatus?.android
                        ? 'Firebase configurado no servidor'
                        : 'Aguardando configuração Firebase'
                    )
                    : 'Disponível no aplicativo Android'
                }
              </small>
            </span>
          </div>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={onClose}
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  )
}

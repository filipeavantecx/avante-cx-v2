import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { NativeBiometric } from '@capgo/capacitor-native-biometric'
import { useAuth } from '../context/AuthContext'
import { Rocket, Wallet, UsersRound, CalendarDays, ClipboardCheck, LayoutGrid } from 'lucide-react'

const BIOMETRIC_SERVER = 'app.avantecx.com.br'

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3.75 5.75h16.5v12.5H3.75z" />
      <path d="m4.5 7 7.5 6 7.5-6" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" />
      <path d="M12 14.5v2" />
    </svg>
  )
}

function EyeIcon({ hidden }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2.7 12s3.4-5 9.3-5 9.3 5 9.3 5-3.4 5-9.3 5-9.3-5-9.3-5Z" />
      <circle cx="12" cy="12" r="2.6" />
      {hidden ? <path d="M4 4 20 20" /> : null}
    </svg>
  )
}

function FingerprintIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="21" height="21">
      <path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"
        d="M12 2.8a8 8 0 0 0-8 8m16 0a8 8 0 0 0-4.7-7.3M7.1 18.4c1.1-1.8 1.5-4.1 1.5-7.3a3.4 3.4 0 1 1 6.8 0c0 4.9-1.2 8.2-3.4 10.1M5 15.8c.5-1.4.8-3 .8-4.7A6.2 6.2 0 0 1 18.2 11c0 4.7-.9 8.2-2.8 10.4M11.4 8.3A3.3 3.3 0 0 0 8.7 11c0 4-.7 6.8-2.2 9M12 11v.7c0 3.4-.5 6-1.7 8.2" />
    </svg>
  )
}

export default function LoginPage() {
  const { login, completeMfa, authenticated } = useAuth()
  const [identificador, setIdentificador] = useState('')
  const [senha, setSenha] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [biometriaDisponivel, setBiometriaDisponivel] = useState(false)
  const [biometriaSalva, setBiometriaSalva] = useState(false)
  const [mfa, setMfa] = useState(null)
  const [mfaCode, setMfaCode] = useState('')

  useEffect(() => {
    let active = true

    async function verificarBiometria() {
      try {
        const disponibilidade = await NativeBiometric.isAvailable({ useFallback: false })
        if (!active || !disponibilidade?.isAvailable) return

        setBiometriaDisponivel(true)

        const salvo = await NativeBiometric.isCredentialsSaved({
          server: BIOMETRIC_SERVER
        })

        if (active) setBiometriaSalva(Boolean(salvo?.isSaved))
      } catch {
        // No navegador/web a biometria nativa pode não existir. O login comum continua funcionando.
      }
    }

    verificarBiometria()
    return () => { active = false }
  }, [])

  if (authenticated) {
    return <Navigate to="/" replace />
  }

  async function oferecerBiometria(usuario, password) {
    if (!biometriaDisponivel || biometriaSalva) return

    const ativar = window.confirm(
      'Deseja ativar o acesso por biometria neste aparelho?'
    )
    if (!ativar) return

    try {
      await NativeBiometric.verifyIdentity({
        reason: 'Confirme sua biometria para ativar o acesso ao AVANTE CX',
        title: 'Ativar biometria',
        subtitle: 'AVANTE CX',
        description: 'Use sua biometria para proteger o acesso neste aparelho.',
        negativeButtonText: 'Cancelar',
        maxAttempts: 3
      })

      await NativeBiometric.setCredentials({
        username: usuario,
        password,
        server: BIOMETRIC_SERVER
      })

      setBiometriaSalva(true)
    } catch {
      // Se o usuário cancelar, o login já realizado permanece válido.
    }
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)

    try {
      const usuario = identificador.trim()

      if (mfa?.challengeId) {
        await completeMfa(mfa.challengeId, mfaCode, remember)
        setMfa(null)
        setMfaCode('')
        await oferecerBiometria(usuario, senha)
        return
      }

      const data = await login(usuario, senha, remember)
      if (data?.mfaRequired) {
        setMfa({
          challengeId:data.challengeId,
          emailDestino:data.emailDestino || 'seu e-mail'
        })
        setInfo('Enviamos um código de segurança para ' + (data.emailDestino || 'seu e-mail') + '.')
        return
      }

      await oferecerBiometria(usuario, senha)
    } catch (err) {
      setError(err?.message || 'Não foi possível entrar.')
    } finally {
      setBusy(false)
    }
  }

  async function entrarComBiometria() {
    setError('')
    setInfo('')
    setBusy(true)

    try {
      const disponibilidade = await NativeBiometric.isAvailable({ useFallback: false })
      if (!disponibilidade?.isAvailable) {
        throw new Error('Biometria não disponível neste aparelho.')
      }

      const salvo = await NativeBiometric.isCredentialsSaved({
        server: BIOMETRIC_SERVER
      })
      if (!salvo?.isSaved) {
        throw new Error('A biometria ainda não foi ativada para este aparelho.')
      }

      await NativeBiometric.verifyIdentity({
        reason: 'Confirme sua identidade para entrar no AVANTE CX',
        title: 'Entrar com biometria',
        subtitle: 'AVANTE CX',
        description: 'Use sua biometria cadastrada no aparelho.',
        negativeButtonText: 'Usar senha',
        maxAttempts: 3
      })

      const credentials = await NativeBiometric.getCredentials({
        server: BIOMETRIC_SERVER
      })

      if (!credentials?.username || !credentials?.password) {
        throw new Error('Credenciais biométricas não encontradas.')
      }

      const data = await login(credentials.username, credentials.password, true)
      if (data?.mfaRequired) {
        setIdentificador(credentials.username)
        setSenha(credentials.password)
        setRemember(true)
        setMfa({
          challengeId:data.challengeId,
          emailDestino:data.emailDestino || 'seu e-mail'
        })
        setInfo('Biometria confirmada. Digite agora o código enviado para ' + (data.emailDestino || 'seu e-mail') + '.')
      }
    } catch (err) {
      const msg = String(err?.message || '')
      if (/cancel|canceled|cancelado|user_cancel/i.test(msg)) {
        setInfo('Autenticação biométrica cancelada.')
      } else {
        setError(msg || 'Não foi possível entrar com biometria.')
      }
    } finally {
      setBusy(false)
    }
  }

  function orientarRecuperacao() {
    setError('')
    setInfo('Para recuperar seu acesso, fale com o administrador do AVANTE CX.')
  }

  return (
    <main className="login-v2-screen">
      <section className="login-v2-visual" aria-label="AVANTE CX — Sistema de Gestão">
        <img
          src="/assets/login-avante-v2-visual.png"
          alt="AVANTE CX — Gestão que impulsiona"
          className="login-v2-visual-image"
        />
        <div className="login-desktop-brand" aria-hidden="true">
          <Rocket className="login-desktop-watermark" strokeWidth={1.2} />
          <div className="login-desktop-identity">
            <Rocket className="login-desktop-rocket" strokeWidth={1.8} />
            <div className="login-desktop-wordmark">AVANTE</div>
            <div className="login-desktop-mark-line" />
          </div>
          <h2>Sistema de Gestão</h2>
          <p>Organização, controle e resultados<br />para o seu negócio.</p>
          <div className="login-desktop-features">
            <div><Wallet aria-hidden="true" /><span>Financeiro</span></div>
            <div><UsersRound aria-hidden="true" /><span>Clientes</span></div>
            <div><CalendarDays aria-hidden="true" /><span>Agenda</span></div>
            <div><ClipboardCheck aria-hidden="true" /><span>Processos</span></div>
            <div><LayoutGrid aria-hidden="true" /><span>e muito +</span></div>
          </div>
        </div>
      </section>

      <section className="login-v2-access" aria-label="Acesso ao AVANTE CX">
        <form className="login-v2-card" onSubmit={submit}>
          <header className="login-v2-heading">
            <h1><span className="login-desktop-title">Acesse sua conta</span><span className="login-mobile-title">Bem-vindo(a) de volta!</span></h1>
            <span className="login-v2-title-line" aria-hidden="true" />
            <p className="login-desktop-subtitle">Entre no sistema AVANTE e gerencie<br className="login-v2-desktop-break" /> tudo em um só lugar.</p>
            <p className="login-mobile-subtitle">Acesse sua conta e continue impulsionando seus resultados.</p>
          </header>

          <div className="login-v2-fields">
            {mfa ? (
              <label className="login-v2-field">
                <span className="sr-only">Código de segurança</span>
                <span className="login-v2-field-icon"><LockIcon /></span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={mfaCode}
                  onChange={event => setMfaCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  autoComplete="one-time-code"
                  placeholder="Código de 6 dígitos"
                  required
                  disabled={busy}
                  autoFocus
                />
              </label>
            ) : (
              <>
            <label className="login-v2-field">
              <span className="sr-only">E-mail ou login</span>
              <span className="login-v2-field-icon"><MailIcon /></span>
              <input
                type="text"
                value={identificador}
                onChange={event => setIdentificador(event.target.value)}
                autoComplete="username"
                placeholder="Seu e-mail"
                required
                disabled={busy}
              />
            </label>

            <label className="login-v2-field">
              <span className="sr-only">Senha</span>
              <span className="login-v2-field-icon"><LockIcon /></span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={senha}
                onChange={event => setSenha(event.target.value)}
                autoComplete="current-password"
                placeholder="Sua senha"
                required
                disabled={busy}
              />
              <button
                className="login-v2-eye"
                type="button"
                onClick={() => setShowPassword(value => !value)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                <EyeIcon hidden={showPassword} />
              </button>
            </label>
              </>
            )}
          </div>

          {!mfa ? <div className="login-v2-options">
            <label className="login-v2-remember">
              <input
                type="checkbox"
                checked={remember}
                onChange={event => setRemember(event.target.checked)}
                disabled={busy}
              />
              <span className="login-v2-check" aria-hidden="true">✓</span>
              <span>Lembrar de mim</span>
            </label>

            <button className="login-v2-link" type="button" onClick={orientarRecuperacao}>
              Esqueceu sua senha?
            </button>
          </div> : null}

          {error ? <div className="login-v2-message login-v2-message-error" role="alert">{error}</div> : null}
          {info ? <div className="login-v2-message login-v2-message-info" role="status">{info}</div> : null}

          <button className="login-v2-submit" type="submit" disabled={busy}>
            <span>{busy ? (mfa ? 'Validando...' : 'Entrando...') : (mfa ? 'Confirmar código' : 'Entrar')}</span>
            <span className="login-v2-arrow" aria-hidden="true">→</span>
          </button>

          {!mfa && biometriaDisponivel && biometriaSalva ? (
            <button
              className="login-v2-submit"
              style={{ marginTop: 10 }}
              type="button"
              disabled={busy}
              onClick={entrarComBiometria}
            >
              <span style={{ display:'inline-flex', alignItems:'center', gap:8 }}>
                <FingerprintIcon />
                {busy ? 'Validando...' : 'Entrar com biometria'}
              </span>
              <span className="login-v2-arrow" aria-hidden="true">→</span>
            </button>
          ) : null}

          <div className="login-v2-divider" aria-hidden="true">
            <Rocket className="login-desktop-divider-rocket" />
          </div>

          <p className="login-v2-admin">
            Ainda não tem acesso?{' '}
            <button type="button" onClick={orientarRecuperacao}>
              Fale com o administrador.
            </button>
          </p>
        </form>
      </section>
    </main>
  )
}

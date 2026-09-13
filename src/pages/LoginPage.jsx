import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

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

export default function LoginPage() {
  const { login, authenticated } = useAuth()
  const [identificador, setIdentificador] = useState('')
  const [senha, setSenha] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  if (authenticated) {
    return <Navigate to="/" replace />
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)

    try {
      await login(identificador.trim(), senha, remember)
    } catch (err) {
      setError(err?.message || 'Não foi possível entrar.')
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
      <section className="login-v2-visual" aria-label="AVANTE CX — Gestão que impulsiona">
        <img
          src="/assets/login-avante-v2-visual.png"
          alt="AVANTE CX — Gestão que impulsiona"
          className="login-v2-visual-image"
        />
      </section>

      <section className="login-v2-access" aria-label="Acesso ao AVANTE CX">
        <form className="login-v2-card" onSubmit={submit}>
          <header className="login-v2-heading">
            <h1>Bem-vindo(a) de volta!</h1>
            <span className="login-v2-title-line" aria-hidden="true" />
            <p>Acesse sua conta e continue impulsionando<br className="login-v2-desktop-break" /> seus resultados.</p>
          </header>

          <div className="login-v2-fields">
            <label className="login-v2-field">
              <span className="sr-only">E-mail ou login</span>
              <span className="login-v2-field-icon"><MailIcon /></span>
              <input
                type="text"
                value={identificador}
                onChange={event => setIdentificador(event.target.value)}
                autoComplete="username"
                placeholder="E-mail"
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
                placeholder="Senha"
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
          </div>

          <div className="login-v2-options">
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
          </div>

          {error ? <div className="login-v2-message login-v2-message-error" role="alert">{error}</div> : null}
          {info ? <div className="login-v2-message login-v2-message-info" role="status">{info}</div> : null}

          <button className="login-v2-submit" type="submit" disabled={busy}>
            <span>{busy ? 'Entrando...' : 'Entrar'}</span>
            <span className="login-v2-arrow" aria-hidden="true">→</span>
          </button>

          <div className="login-v2-divider" aria-hidden="true" />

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

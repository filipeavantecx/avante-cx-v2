import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  TrendingUp,
  UsersRound
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { login, authenticated } = useAuth()
  const [identificador, setIdentificador] = useState('')
  const [senha, setSenha] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  if (authenticated) return <Navigate to="/" replace />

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
    <main className="login-v3-screen">
      <div className="login-v3-glow login-v3-glow-one" aria-hidden="true" />
      <div className="login-v3-glow login-v3-glow-two" aria-hidden="true" />
      <div className="login-v3-orbit login-v3-orbit-one" aria-hidden="true" />
      <div className="login-v3-orbit login-v3-orbit-two" aria-hidden="true" />

      <section className="login-v3-story" aria-label="AVANTE CX — Gestão que impulsiona">
        <div className="login-v3-brand-row">
          <div className="login-v3-wordmark">
            <span>AVANTE</span><strong>CX</strong>
            <i className="login-v3-rocket" aria-hidden="true">↗</i>
          </div>
          <span className="login-v3-version">v3.0</span>
        </div>

        <p className="login-v3-kicker">GESTÃO QUE IMPULSIONA</p>

        <div className="login-v3-story-copy">
          <span className="login-v3-accent-line" aria-hidden="true" />
          <h1>
            Bem-vindo(a)<br />
            <em>de volta.</em>
          </h1>
          <p>Gestão, performance, clientes e crescimento em um só lugar.</p>
        </div>

        <div className="login-v3-pillars" aria-label="Pilares AVANTE CX">
          <article>
            <span><BarChart3 size={20} /></span>
            <strong>Mais resultados</strong>
            <small>Decisões com clareza</small>
          </article>
          <article>
            <span><UsersRound size={20} /></span>
            <strong>Clientes melhores</strong>
            <small>Relacionamentos mais fortes</small>
          </article>
          <article>
            <span><TrendingUp size={20} /></span>
            <strong>Crescimento</strong>
            <small>Com mais liberdade</small>
          </article>
        </div>

        <div className="login-v3-quote">
          <strong>Grandes negócios</strong>
          <span>começam com boas decisões.</span>
        </div>
      </section>

      <section className="login-v3-access" aria-label="Acesso ao AVANTE CX">
        <form className="login-v3-card" onSubmit={submit}>
          <div className="login-v3-card-brand">
            <div className="login-v3-card-logo">AVANTE <strong>CX</strong></div>
            <span>GESTÃO QUE IMPULSIONA</span>
          </div>

          <header className="login-v3-heading">
            <span className="login-v3-card-version">v3.0</span>
            <h2>Acesse sua conta</h2>
            <p>Continue sua jornada e impulsione ainda mais os seus resultados.</p>
          </header>

          <div className="login-v3-fields">
            <label className="login-v3-field">
              <Mail size={19} />
              <span className="sr-only">E-mail ou login</span>
              <input
                type="text"
                value={identificador}
                onChange={event => setIdentificador(event.target.value)}
                autoComplete="username"
                placeholder="E-mail ou login"
                required
                disabled={busy}
              />
            </label>

            <label className="login-v3-field">
              <LockKeyhole size={19} />
              <span className="sr-only">Senha</span>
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
                className="login-v3-eye"
                type="button"
                onClick={() => setShowPassword(value => !value)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </label>
          </div>

          <div className="login-v3-options">
            <label className="login-v3-remember">
              <input
                type="checkbox"
                checked={remember}
                onChange={event => setRemember(event.target.checked)}
                disabled={busy}
              />
              <span className="login-v3-check" aria-hidden="true">✓</span>
              <span>Lembrar-me</span>
            </label>

            <button className="login-v3-link" type="button" onClick={orientarRecuperacao}>
              Esqueci minha senha
            </button>
          </div>

          {error ? <div className="login-v3-message login-v3-message-error" role="alert">{error}</div> : null}
          {info ? <div className="login-v3-message login-v3-message-info" role="status">{info}</div> : null}

          <button className="login-v3-submit" type="submit" disabled={busy}>
            <span>{busy ? 'Entrando...' : 'Entrar'}</span>
            <ArrowRight size={20} />
          </button>

          <div className="login-v3-secure">
            <ShieldCheck size={17} />
            <span>Seus dados estão protegidos.</span>
          </div>

          <p className="login-v3-signature">AVANTE CX v3.0</p>
        </form>

        <p className="login-v3-footnote">Mais que gestão. Pessoas, decisões e possibilidades.</p>
      </section>
    </main>
  )
}

import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { login, authenticated } = useAuth()
  const [identificador, setIdentificador] = useState('')
  const [senha, setSenha] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (authenticated) {
    return <Navigate to="/" replace />
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)

    try {
      await login(identificador.trim(), senha, remember)
    } catch (err) {
      setError(err?.message || 'Não foi possível entrar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-screen">
      <div className="login-glow" />
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <div className="brand-mark">A</div>
          <div>
            <strong>AVANTE CX</strong>
            <span>CRM DE GESTÃO • 2.0</span>
          </div>
        </div>

        <span className="eyebrow pink">ACESSO AO SISTEMA</span>
        <h1>Bem-vindo</h1>
        <p>Entre com seu login e senha para acessar o AVANTE CX.</p>

        <label>
          Login
          <input
            value={identificador}
            onChange={e => setIdentificador(e.target.value)}
            autoComplete="username"
            required
          />
        </label>

        <label>
          Senha
          <input
            type="password"
            value={senha}
            onChange={e => setSenha(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        <label className="remember">
          <input
            type="checkbox"
            checked={remember}
            onChange={e => setRemember(e.target.checked)}
          />
          Lembrar acesso
        </label>

        {error ? <div className="error-box">{error}</div> : null}

        <button className="primary-button" disabled={busy}>
          {busy ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}

import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { LockKeyhole } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function TrocarSenhaPage() {
  const { user, concluirPrimeiroAcesso } = useAuth()
  const navigate = useNavigate()
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  if (user?.primeiroAcesso !== true) {
    return <Navigate to="/" replace />
  }

  async function salvar(e) {
    e.preventDefault()
    setErro('')

    if (senha !== confirmacao) {
      setErro('As senhas não coincidem.')
      return
    }

    try {
      setSalvando(true)
      await concluirPrimeiroAcesso(senha)
      navigate('/', { replace: true })
    } catch (e) {
      setErro(e.message || 'Não foi possível definir a nova senha.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <main className="first-access-screen">
      <section className="first-access-card">
        <div className="first-access-icon"><LockKeyhole size={26}/></div>
        <span className="eyebrow pink">SEGURANÇA AVANTE CX</span>
        <h1>Crie sua senha definitiva</h1>
        <p>
          Sua senha temporária atingiu o limite de 2 acessos.
          Para continuar, defina uma nova senha pessoal.
        </p>

        <form onSubmit={salvar}>
          <label>
            Nova senha
            <input
              type="password"
              value={senha}
              onChange={e => setSenha(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>

          <label>
            Confirmar nova senha
            <input
              type="password"
              value={confirmacao}
              onChange={e => setConfirmacao(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>

          {erro && <div className="error-box">{erro}</div>}

          <button className="btn-primary first-access-submit" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Definir senha e continuar'}
          </button>
        </form>

        <small>A senha deve ter pelo menos 8 caracteres, com letras e números.</small>
      </section>
    </main>
  )
}

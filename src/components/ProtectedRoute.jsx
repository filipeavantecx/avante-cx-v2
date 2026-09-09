import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, permission }) {
  const { authenticated, loading, user } = useAuth()

  if (loading) {
    return <div className="loading-screen">Carregando AVANTE CX...</div>
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />
  }

  if (permission && user?.permissoes?.[permission] !== true) {
    return (
      <div className="error-box">
        Você não possui permissão para acessar este módulo.
      </div>
    )
  }

  return children
}

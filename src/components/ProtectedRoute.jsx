import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, permission, adminOnly = false }) {
  const { authenticated, loading, user } = useAuth()
  const location = useLocation()

  if (loading) {
    return <div className="loading-screen">Carregando AVANTE CX...</div>
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />
  }

  if (user?.primeiroAcesso === true && location.pathname !== '/primeiro-acesso') {
    return <Navigate to="/primeiro-acesso" replace />
  }

  if (adminOnly && String(user?.perfil || '').trim().toUpperCase() !== 'ADMINISTRADOR') {
    return <div className="error-box">Este módulo é exclusivo do Administrador do sistema.</div>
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

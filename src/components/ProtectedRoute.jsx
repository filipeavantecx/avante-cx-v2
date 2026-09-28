import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, permission, adminOnly = false, allowedProfiles = null }) {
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

  const perfil = String(user?.perfil || '').trim().toUpperCase()
  const perfilPermitido = Array.isArray(allowedProfiles) && allowedProfiles.includes(perfil)
  const acessoAline = location.pathname !== '/ponto-avante' || String(user?.nome || '').trim().toUpperCase().startsWith('ALINE')
  const permissaoDireta = permission && user?.permissoes?.[permission] === true && acessoAline

  if (Array.isArray(allowedProfiles) && !perfilPermitido && !permissaoDireta) {
    return <div className="error-box">Você não possui permissão para acessar este módulo.</div>
  }

  if (permission && !Array.isArray(allowedProfiles) && !permissaoDireta) {
    return (
      <div className="error-box">
        Você não possui permissão para acessar este módulo.
      </div>
    )
  }

  return children
}

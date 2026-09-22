import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react'
import {
  clearToken,
  getToken,
  loginCrm,
  verificarMfaCrm,
  meCrm,
  definirSenhaPrimeiroAcesso,
  saveToken,
  registrarHeartbeatCrm,
  desconectarSessaoCrm
} from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function restore() {
      const token = getToken()

      if (!token) {
        setLoading(false)
        return
      }

      try {
        const data = await meCrm()
        if (data?.autenticado && data?.usuario) {
          setUser(data.usuario)
        } else {
          clearToken()
        }
      } catch {
        clearToken()
      } finally {
        setLoading(false)
      }
    }

    restore()
  }, [])

  useEffect(() => {
    if (!user) return

    registrarHeartbeatCrm().catch(() => {})
    const id = setInterval(() => registrarHeartbeatCrm().catch(() => {}), 60000)

    function visibilityHeartbeat() {
      if (document.visibilityState === 'visible') registrarHeartbeatCrm().catch(() => {})
    }

    document.addEventListener('visibilitychange', visibilityHeartbeat)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', visibilityHeartbeat)
    }
  }, [user?.id])

  useEffect(() => {
    function handleSessionExpired() {
      setUser(null)
    }

    window.addEventListener('avante:session-expired', handleSessionExpired)
    return () => window.removeEventListener('avante:session-expired', handleSessionExpired)
  }, [])

  async function login(identificador, senha, remember) {
    const data = await loginCrm(identificador, senha)

    if (data?.mfaRequired) {
      return data
    }

    if (!data?.sessionToken) {
      throw new Error('O servidor não retornou uma sessão válida.')
    }

    saveToken(data.sessionToken, remember)
    setUser(data.usuario || null)
    return data
  }

  async function completeMfa(challengeId, code, remember) {
    const data = await verificarMfaCrm(challengeId, code)

    if (!data?.sessionToken) {
      throw new Error('O servidor não retornou uma sessão válida após o MFA.')
    }

    saveToken(data.sessionToken, remember)
    setUser(data.usuario || null)
    return data
  }

  async function concluirPrimeiroAcesso(senha) {
    const data = await definirSenhaPrimeiroAcesso(senha)

    if (!data?.sessionToken) {
      throw new Error('O servidor não retornou uma nova sessão válida.')
    }

    const remember = localStorage.getItem('avanteCxRemember') === '1'
    saveToken(data.sessionToken, remember)
    setUser(data.usuario || null)
    return data
  }

  function logout() {
    desconectarSessaoCrm().catch(() => {})
    clearToken()
    setUser(null)
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      completeMfa,
      concluirPrimeiroAcesso,
      logout,
      authenticated: !!user
    }),
    [user, loading]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

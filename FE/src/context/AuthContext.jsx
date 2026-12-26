import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authService } from '../services/auth.service'
import { onSessionExpired } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading') // loading | authed | anon

  const loadSession = useCallback(async () => {
    await authService.bootstrapCsrf()
    try {
      const me = await authService.me()
      setUser(me?.user ?? me ?? null)
      setStatus('authed')
    } catch {
      setUser(null)
      setStatus('anon')
    }
  }, [])

  useEffect(() => {
    loadSession()
  }, [loadSession])

  useEffect(
    () =>
      onSessionExpired(() => {
        setUser(null)
        setStatus('anon')
      }),
    [],
  )

  const finish = useCallback(async (result) => {
    setUser(result?.user ?? result)
    setStatus('authed')
    await authService.bootstrapCsrf()
    return result
  }, [])

  const login = useCallback(
    async (payload) => {
      const result = await authService.login(payload)
      if (result?.mfaRequired) return result // caller shows the 2FA step
      return finish(result)
    },
    [finish],
  )

  const complete2fa = useCallback(
    async (payload) => finish(await authService.loginWith2fa(payload)),
    [finish],
  )

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      setUser(null)
      setStatus('anon')
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthed: status === 'authed',
      isLoading: status === 'loading',
      login,
      complete2fa,
      logout,
      refresh: loadSession,
      setUser,
    }),
    [user, status, login, complete2fa, logout, loadSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

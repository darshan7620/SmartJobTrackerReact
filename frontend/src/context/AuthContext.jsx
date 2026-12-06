import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContextObject'
import * as authService from '../services/authService'
import { clearSession, getSession, saveSession } from '../services/storage/sessionStore.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // Block UI only while restoring an existing local session.
  const [initializing, setInitializing] = useState(() => Boolean(getSession()))

  useEffect(() => {
    const session = getSession()
    if (!session) {
      return undefined
    }

    let active = true
    authService
      .fetchCurrentUser()
      .then((current) => {
        if (active) setUser(current)
      })
      .catch(() => {
        if (active) {
          clearSession()
          setUser(null)
        }
      })
      .finally(() => {
        if (active) setInitializing(false)
      })

    return () => {
      active = false
    }
  }, [])

  // Resolves with the authenticated user so the caller can route by role.
  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials)
    // Preserve response contract; local auth uses session storage (no JWT).
    if (data?.user) {
      saveSession({ userId: data.user.id, role: data.user.role, username: data.user.username })
      setUser(data.user)
      return data.user
    }
    throw new Error('Login failed.')
  }, [])

  const register = useCallback(async (payload) => {
    return authService.register(payload)
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      initializing,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
    }),
    [user, initializing, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

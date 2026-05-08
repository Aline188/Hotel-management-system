import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import client from '../api/client'

const AUTH_STORAGE_KEY = 'hotelpro_auth'
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || '{}')
    } catch {
      return {}
    }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (auth?.token) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth))
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY)
    }
  }, [auth])

  useEffect(() => {
    const validateSession = async () => {
      if (!auth?.token) {
        setLoading(false)
        return
      }

      try {
        const response = await client.get('/auth/me')
        setAuth((prev) => ({ ...prev, user: response.data.user }))
      } catch {
        setAuth({})
      } finally {
        setLoading(false)
      }
    }

    validateSession()
  }, [auth?.token])

  const login = async ({ username, password }) => {
    const response = await client.post('/auth/login', { username, password })
    const nextAuth = { token: response.data.token, user: response.data.user }
    setAuth(nextAuth)
    return nextAuth
  }

  const register = async ({ username, password }) => {
    const response = await client.post('/auth/register', { username, password })
    const nextAuth = { token: response.data.token, user: response.data.user }
    setAuth(nextAuth)
    return nextAuth
  }

  const logout = () => {
    setAuth({})
  }

  const value = useMemo(
    () => ({
      auth,
      loading,
      isAuthenticated: Boolean(auth?.token),
      login,
      register,
      logout,
    }),
    [auth, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

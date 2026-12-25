import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const base64Url = parts[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    const json = new TextDecoder().decode(bytes)
    return JSON.parse(json)
  } catch {
    return null
  }
}

function isTokenValid(token) {
  const payload = decodeJwtPayload(token)
  if (!payload) return false
  if (!payload.exp) return true
  return payload.exp * 1000 > Date.now()
}

function clearSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  sessionStorage.removeItem('lastPrediction')
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('token')
    const stored = localStorage.getItem('user')
    if (!stored || !isTokenValid(token)) {
      clearSession()
      return null
    }
    try {
      return JSON.parse(stored)
    } catch {
      clearSession()
      return null
    }
  })

  useEffect(() => {
    const handleExpired = () => {
      clearSession()
      setUser(null)
    }
    window.addEventListener('auth:expired', handleExpired)
    return () => window.removeEventListener('auth:expired', handleExpired)
  }, [])

  const login = async (username, password) => {
    sessionStorage.removeItem('lastPrediction')
    const { data } = await api.post('/auth/login', { username: username.trim(), password })
    const payload = decodeJwtPayload(data.access_token)
    const canonicalUsername = payload?.sub || username.trim()
    localStorage.setItem('token', data.access_token)
    localStorage.setItem('user', JSON.stringify({ username: canonicalUsername }))
    setUser({ username: canonicalUsername })
    return data
  }

  const register = async (username, email, password) => {
    const { data } = await api.post('/auth/register', { username: username.trim(), email: email.trim(), password })
    return data
  }

  const logout = () => {
    clearSession()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

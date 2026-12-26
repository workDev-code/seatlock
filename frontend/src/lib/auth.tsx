import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, getStoredToken, storeToken } from './api'

export interface AuthUser {
  id: string
  email: string
  roles: string[]
  exp?: number
}

type AuthMode = 'login' | 'register'

interface AuthModalState {
  open: boolean
  mode: AuthMode
  onSuccess?: () => void
}

interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isAdmin: boolean
  authModal: AuthModalState
  login: (email: string, password: string) => Promise<AuthUser>
  register: (email: string, password: string) => Promise<AuthUser>
  logout: () => void
  openAuth: (mode?: AuthMode, onSuccess?: () => void) => void
  closeAuth: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function decodeToken(token: string): AuthUser | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const data = JSON.parse(atob(padded)) as {
      sub?: string
      email?: string
      roles?: string[] | string
      exp?: number
    }
    if (!data.sub || !data.email) return null
    if (data.exp && data.exp * 1000 <= Date.now()) return null
    return {
      id: data.sub,
      email: data.email,
      roles: Array.isArray(data.roles) ? data.roles : data.roles ? [data.roles] : [],
      exp: data.exp,
    }
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken())
  const [user, setUser] = useState<AuthUser | null>(() => {
    const stored = getStoredToken()
    return stored ? decodeToken(stored) : null
  })
  const [authModal, setAuthModal] = useState<AuthModalState>({ open: false, mode: 'login' })

  useEffect(() => {
    if (!token) return
    const decoded = decodeToken(token)
    if (!decoded) {
      storeToken(null)
      setToken(null)
      setUser(null)
    } else {
      setUser(decoded)
    }
  }, [token])

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.login(email.trim(), password)
    const decoded = decodeToken(response.accessToken)
    if (!decoded) {
      throw new Error('Không thể đọc thông tin đăng nhập từ token')
    }
    storeToken(response.accessToken)
    setToken(response.accessToken)
    setUser(decoded)
    return decoded
  }, [])

  const register = useCallback(
    async (email: string, password: string) => {
      await api.register(email.trim(), password)
      return login(email, password)
    },
    [login],
  )

  const logout = useCallback(() => {
    storeToken(null)
    setToken(null)
    setUser(null)
  }, [])

  const openAuth = useCallback((mode: AuthMode = 'login', onSuccess?: () => void) => {
    setAuthModal({ open: true, mode, onSuccess })
  }, [])

  const closeAuth = useCallback(() => {
    setAuthModal((current) => ({ ...current, open: false }))
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: Boolean(user?.roles.includes('ADMIN')),
      authModal,
      login,
      register,
      logout,
      openAuth,
      closeAuth,
    }),
    [user, authModal, login, register, logout, openAuth, closeAuth],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}

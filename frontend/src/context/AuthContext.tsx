import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { apiClient } from '../api/client'
import type { ApiResponse, User, UserRole } from '../types/models'

export interface AuthData {
  accessToken: string
  tokenType: string
  email: string
  name: string
  role: UserRole
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  role?: UserRole
}

interface AuthContextValue {
  user: User | null
  token: string | null
  isLoading: boolean
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
  hasRole: (...roles: UserRole[]) => boolean
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function persistSession(token: string, user: User) {
  localStorage.setItem('qa_token', token)
  localStorage.setItem('qa_user', JSON.stringify(user))
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadMe = useCallback(async (storedToken: string) => {
    const { data } = await apiClient.get<ApiResponse<User>>('/api/auth/me', {
      headers: { Authorization: `Bearer ${storedToken}` },
    })
    if (data.success && data.data) {
      setUser(data.data)
      setToken(storedToken)
      persistSession(storedToken, data.data)
    } else {
      localStorage.removeItem('qa_token')
      localStorage.removeItem('qa_user')
    }
  }, [])

  useEffect(() => {
    const storedToken = localStorage.getItem('qa_token')
    const storedUser = localStorage.getItem('qa_user')

    if (storedToken && storedUser) {
      try {
        setUser(JSON.parse(storedUser) as User)
        setToken(storedToken)
        loadMe(storedToken).catch(() => {
          setUser(null)
          setToken(null)
        })
      } catch {
        localStorage.clear()
      }
    }
    setIsLoading(false)
  }, [loadMe])

  const login = useCallback(async (payload: LoginPayload) => {
    const { data } = await apiClient.post<ApiResponse<AuthData>>('/api/auth/login', payload)
    if (!data.success || !data.data) {
      throw new Error(data.message || 'Échec de la connexion')
    }
    const auth = data.data
    const sessionUser: User = {
      id: 0,
      name: auth.name,
      email: auth.email,
      role: auth.role,
      isActive: true,
    }
    const me = await apiClient.get<ApiResponse<User>>('/api/auth/me', {
      headers: { Authorization: `Bearer ${auth.accessToken}` },
    })
    const fullUser = me.data.data ?? sessionUser
    persistSession(auth.accessToken, fullUser)
    setToken(auth.accessToken)
    setUser(fullUser)
  }, [])

  const register = useCallback(async (payload: RegisterPayload) => {
    await apiClient.post<ApiResponse<User>>('/api/auth/register', payload)
  }, [])

  const logout = useCallback(async () => {
    try {
      if (token) {
        await apiClient.post('/api/auth/logout')
      }
    } catch {
      // Ignorer les erreurs de déconnexion réseau
    } finally {
      localStorage.removeItem('qa_token')
      localStorage.removeItem('qa_user')
      setUser(null)
      setToken(null)
    }
  }, [token])

  const hasRole = useCallback(
    (...roles: UserRole[]) => (user ? roles.includes(user.role) : false),
    [user],
  )

  const value = useMemo(
    () => ({ user, token, isLoading, login, register, logout, hasRole }),
    [user, token, isLoading, login, register, logout, hasRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

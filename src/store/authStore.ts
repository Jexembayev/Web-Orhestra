import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type UserRole = 'admin' | 'user'

interface AuthState {
  username: string | null
  token: string | null
  role: UserRole
  login: (username: string, token: string, role: UserRole) => void
  logout: () => void
  isAuthenticated: () => boolean
  isAdmin: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      username: null,
      token: null,
      role: 'user',
      login: (username, token, role) => set({ username, token, role }),
      logout: () => set({ username: null, token: null, role: 'user' }),
      isAuthenticated: () => !!get().username,
      isAdmin: () => get().role === 'admin',
    }),
    { name: 'orhestra_auth' }
  )
)

/** Read token directly from localStorage — safe to call outside React */
export function getAdminToken(): string | null {
  try {
    const raw = localStorage.getItem('orhestra_auth')
    if (!raw) return null
    const parsed = JSON.parse(raw) as { state?: { token?: string } }
    return parsed?.state?.token ?? null
  } catch {
    return null
  }
}

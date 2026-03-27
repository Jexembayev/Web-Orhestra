import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { setBaseUrl, invalidateClient } from '@/api/client'

interface SettingsState {
  baseUrl: string
  setBaseUrl: (url: string) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      baseUrl: localStorage.getItem('orhestra_base_url') || 'http://localhost:8080',
      setBaseUrl: (url: string) => {
        setBaseUrl(url)
        invalidateClient()
        set({ baseUrl: url })
      },
    }),
    {
      name: 'orhestra_settings',
    }
  )
)

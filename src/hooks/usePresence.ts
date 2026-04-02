import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/store/authStore'

const STORAGE_KEY  = 'orhestra_presence'
const CHANNEL_NAME = 'orhestra_presence'
const PING_INTERVAL_MS = 10_000
const STALE_MS         = 30_000

export interface PresenceEntry {
  id: string        // tab-unique ID
  username: string
  lastSeen: number  // Date.now()
}

function readPresence(): PresenceEntry[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as PresenceEntry[]
  } catch {
    return []
  }
}

function writePresence(entries: PresenceEntry[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
}

function pruneStale(entries: PresenceEntry[]): PresenceEntry[] {
  const cutoff = Date.now() - STALE_MS
  return entries.filter((e) => e.lastSeen >= cutoff)
}

function upsert(entries: PresenceEntry[], me: PresenceEntry): PresenceEntry[] {
  const without = entries.filter((e) => e.id !== me.id)
  return [...without, me]
}

// Stable tab ID for this session
const TAB_ID = `${Date.now()}-${Math.random().toString(36).slice(2)}`

export function usePresence() {
  const username = useAuthStore((s) => s.username) ?? 'Anonymous'
  const [online, setOnline] = useState<PresenceEntry[]>([])

  const refresh = useCallback(() => {
    const entries = pruneStale(readPresence())
    setOnline([...entries].sort((a, b) => b.lastSeen - a.lastSeen))
  }, [])

  const ping = useCallback(() => {
    const me: PresenceEntry = { id: TAB_ID, username, lastSeen: Date.now() }
    const entries = upsert(pruneStale(readPresence()), me)
    writePresence(entries)
    setOnline([...entries].sort((a, b) => b.lastSeen - a.lastSeen))

    // Broadcast so other tabs update immediately
    try {
      const ch = new BroadcastChannel(CHANNEL_NAME)
      ch.postMessage({ type: 'ping', entry: me })
      ch.close()
    } catch { /* BroadcastChannel not supported */ }
  }, [username])

  useEffect(() => {
    ping() // immediate first ping

    const timer = setInterval(ping, PING_INTERVAL_MS)

    // Listen for pings from other tabs
    let channel: BroadcastChannel | null = null
    try {
      channel = new BroadcastChannel(CHANNEL_NAME)
      channel.onmessage = () => refresh()
    } catch { /* not supported */ }

    // Also react to storage events (cross-browser fallback)
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) refresh()
    }
    window.addEventListener('storage', onStorage)

    return () => {
      clearInterval(timer)
      channel?.close()
      window.removeEventListener('storage', onStorage)

      // Remove self on unmount
      const entries = pruneStale(readPresence()).filter((e) => e.id !== TAB_ID)
      writePresence(entries)
      try {
        const ch = new BroadcastChannel(CHANNEL_NAME)
        ch.postMessage({ type: 'leave' })
        ch.close()
      } catch { /* */ }
    }
  }, [ping, refresh])

  return online
}

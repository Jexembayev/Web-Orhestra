import { useState, useRef, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchHealth } from '@/api/health'
import { Settings, Wifi, WifiOff, LogOut, Users } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { formatDistanceToNow } from 'date-fns'
import { useAuthStore } from '@/store/authStore'
import { usePresence, PresenceEntry } from '@/hooks/usePresence'
import { invalidateClient } from '@/api/client'

const routeLabels: Record<string, string> = {
  '/': 'Overview',
  '/spots': 'SPOTs',
  '/jobs': 'Jobs',
  '/results': 'Results',
  '/parameters': 'Parameters',
  '/admin': 'Admin',
  '/infrastructure': 'Infrastructure',
}

function getPageLabel(pathname: string): string {
  if (routeLabels[pathname]) return routeLabels[pathname]
  if (pathname.startsWith('/jobs/')) return 'Job Details'
  if (pathname.startsWith('/results/')) return 'Job Results'
  return 'Orhestra'
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

const AVATAR_COLORS = [
  'bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-yellow-500',
  'bg-pink-500', 'bg-cyan-500', 'bg-orange-500', 'bg-teal-500',
]
function avatarColor(username: string): string {
  let h = 0
  for (let i = 0; i < username.length; i++) h = (h * 31 + username.charCodeAt(i)) & 0xffffffff
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length]
}

function formatLastSeen(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000)
  if (diff < 5)  return 'just now'
  if (diff < 60) return `${diff}s ago`
  return `${Math.floor(diff / 60)}m ago`
}

function Avatar({ entry, size = 'sm' }: { entry: PresenceEntry; size?: 'sm' | 'md' }) {
  const sz = size === 'sm' ? 'w-7 h-7 text-[11px]' : 'w-8 h-8 text-xs'
  return (
    <div
      className={clsx('rounded-full flex items-center justify-center font-semibold text-white shrink-0', sz, avatarColor(entry.username))}
      title={entry.username}
    >
      {initials(entry.username)}
    </div>
  )
}

function OnlinePanel({ entries, onClose }: { entries: PresenceEntry[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  return (
    <div
      ref={ref}
      className="absolute right-0 top-full mt-2 w-60 bg-surface-1 border border-border rounded-xl shadow-xl z-50 overflow-hidden"
    >
      <div className="px-3 py-2.5 border-b border-border flex items-center gap-2">
        <Users className="w-3.5 h-3.5 text-gray-500" />
        <span className="text-xs font-semibold text-gray-300">Online now</span>
        <span className="ml-auto text-xs text-green-400 font-mono">{entries.length}</span>
      </div>
      <div className="py-1 max-h-64 overflow-y-auto">
        {entries.map((e) => (
          <div key={e.id} className="flex items-center gap-2.5 px-3 py-2 hover:bg-surface-2 transition-colors">
            <Avatar entry={e} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-200 truncate">{e.username}</p>
              <p className="text-[10px] text-gray-600">{formatLastSeen(e.lastSeen)}</p>
            </div>
            <span className="w-2 h-2 rounded-full bg-green-400 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function TopBar() {
  const location  = useLocation()
  const navigate  = useNavigate()
  const { username, logout } = useAuthStore()
  const online    = usePresence()
  const [showPanel, setShowPanel] = useState(false)

  const { data, isError, dataUpdatedAt } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    refetchInterval: 5000,
    retry: false,
  })

  const isHealthy  = data?.status === 'healthy'
  const isDegraded = data?.status === 'degraded'

  const handleLogout = () => {
    logout()
    invalidateClient()
    navigate('/', { replace: true })
  }

  const me = username ? online.find((e) => e.username === username) : null

  return (
    <header className="h-14 border-b border-border flex items-center justify-between px-5 bg-surface-1/80 backdrop-blur sticky top-0 z-10">
      <div>
        <h1 className="text-sm font-semibold text-gray-200">
          {getPageLabel(location.pathname)}
        </h1>
        {dataUpdatedAt > 0 && (
          <p className="text-[10px] text-gray-600">
            Updated {formatDistanceToNow(new Date(dataUpdatedAt), { addSuffix: true })}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Health badge */}
        <div
          className={clsx(
            'flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium',
            isError
              ? 'bg-red-500/10 border-red-500/20 text-red-400'
              : isHealthy
              ? 'bg-green-500/10 border-green-500/20 text-green-400'
              : isDegraded
              ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400'
              : 'bg-surface-2 border-border text-gray-500'
          )}
        >
          {isError ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
          <span>
            {isError
              ? 'Disconnected'
              : data?.status
              ? data.status.charAt(0).toUpperCase() + data.status.slice(1)
              : 'Connecting...'}
          </span>
          {(isHealthy || isDegraded) && !isError && (
            <span className={clsx('w-1.5 h-1.5 rounded-full animate-pulse', isHealthy ? 'bg-green-400' : 'bg-yellow-400')} />
          )}
        </div>

        {/* Online users avatars */}
        {online.length > 0 && (
          <div className="relative">
            <button
              onClick={() => setShowPanel(!showPanel)}
              className="flex items-center gap-1 hover:opacity-80 transition-opacity"
              title="Online users"
            >
              {/* Stack avatars (max 3 visible) */}
              <div className="flex -space-x-2">
                {online.slice(0, 3).map((e) => (
                  <Avatar key={e.id} entry={e} />
                ))}
                {online.length > 3 && (
                  <div className="w-7 h-7 rounded-full bg-surface-3 border border-border flex items-center justify-center text-[10px] text-gray-400 font-semibold">
                    +{online.length - 3}
                  </div>
                )}
              </div>
              <span className="ml-1.5 text-xs text-gray-500 hidden sm:block">
                {online.length}
              </span>
            </button>

            {showPanel && (
              <OnlinePanel entries={online} onClose={() => setShowPanel(false)} />
            )}
          </div>
        )}

        {/* Admin link */}
        <Link
          to="/admin"
          className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-surface-2 transition-colors"
          title="Settings / Admin"
        >
          <Settings className="w-4 h-4" />
        </Link>

        {/* User + logout */}
        {username && (
          <div className="flex items-center gap-2 pl-2 border-l border-border">
            {me && <Avatar entry={me} />}
            <span className="text-xs text-gray-400 hidden sm:block max-w-[80px] truncate">{username}</span>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}

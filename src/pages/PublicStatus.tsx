import { useQuery } from '@tanstack/react-query'
import { fetchHealth } from '@/api/health'
import { Link } from 'react-router-dom'
import { Wifi, WifiOff, LogIn, Clock, Tag, Database, Activity } from 'lucide-react'
import clsx from 'clsx'

function StatBox({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="bg-surface-1 border border-border rounded-2xl px-5 py-4 flex items-center gap-4">
      <div className="w-10 h-10 rounded-xl bg-surface-2 border border-border flex items-center justify-center text-gray-400 shrink-0">
        {icon}
      </div>
      <div>
        <p className="text-[11px] text-gray-600 uppercase tracking-wide font-medium">{label}</p>
        <p className="text-lg font-bold text-gray-100 font-mono leading-tight">{value}</p>
        {sub && <p className="text-[11px] text-gray-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

export function PublicStatusPage() {
  const { data, isError, isLoading } = useQuery({
    queryKey: ['health-public'],
    queryFn: fetchHealth,
    refetchInterval: 10_000,
    retry: 2,
  })

  const isHealthy  = data?.status === 'healthy'
  const isDegraded = data?.status === 'degraded'

  return (
    <div className="min-h-screen bg-surface-0 flex flex-col">
      {/* Top bar */}
      <header className="h-14 border-b border-border flex items-center justify-between px-6 bg-surface-1/80 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
            <span className="text-blue-400 text-xs font-bold">O</span>
          </div>
          <span className="text-sm font-semibold text-gray-200">Orhestra</span>
        </div>
        <Link
          to="/login"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <LogIn className="w-4 h-4" />
          Admin Login
        </Link>
      </header>

      {/* Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg space-y-8">
          {/* Status badge */}
          <div className="text-center space-y-4">
            <div className={clsx(
              'inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border text-sm font-semibold',
              isError
                ? 'bg-red-500/10 border-red-500/25 text-red-400'
                : isHealthy
                ? 'bg-green-500/10 border-green-500/25 text-green-400'
                : isDegraded
                ? 'bg-yellow-500/10 border-yellow-500/25 text-yellow-400'
                : 'bg-surface-1 border-border text-gray-500'
            )}>
              {isError
                ? <WifiOff className="w-4 h-4" />
                : <Wifi className="w-4 h-4" />
              }
              {isLoading ? 'Connecting…' :
               isError ? 'Coordinator Unreachable' :
               isHealthy ? 'All Systems Operational' :
               isDegraded ? 'Degraded' : data?.status ?? 'Unknown'}
              {(isHealthy || isDegraded) && (
                <span className={clsx('w-2 h-2 rounded-full animate-pulse', isHealthy ? 'bg-green-400' : 'bg-yellow-400')} />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-100">Coordinator Status</h1>
              <p className="text-sm text-gray-500 mt-1">Orhestra Distributed Optimization Platform</p>
            </div>
          </div>

          {/* Stats grid */}
          {data && (
            <div className="grid grid-cols-2 gap-3">
              <StatBox
                icon={<Activity className="w-5 h-5" />}
                label="Status"
                value={data.status ?? '—'}
              />
              <StatBox
                icon={<Database className="w-5 h-5" />}
                label="Database"
                value={String(data.database ?? '—')}
              />
              <StatBox
                icon={<Clock className="w-5 h-5" />}
                label="Uptime"
                value={String(data.uptime ?? '—')}
              />
              <StatBox
                icon={<Tag className="w-5 h-5" />}
                label="Version"
                value={String(data.version ?? '—')}
              />
            </div>
          )}

          {isError && (
            <div className="text-center py-8 text-gray-600 text-sm">
              Cannot reach coordinator. Check your network connection.
            </div>
          )}

          {/* Login prompt */}
          <div className="text-center pt-4 border-t border-border">
            <p className="text-sm text-gray-500 mb-3">Want to manage jobs and SPOTs?</p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-surface-1 border border-border hover:border-blue-500/50 hover:text-blue-400 text-gray-300 text-sm font-medium rounded-xl transition-colors"
            >
              <LogIn className="w-4 h-4" />
              Sign in as Admin
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

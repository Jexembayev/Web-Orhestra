import { useQuery } from '@tanstack/react-query'
import { fetchHealth } from '@/api/health'
import { Settings, Wifi, WifiOff } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import clsx from 'clsx'
import { formatDistanceToNow } from 'date-fns'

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

export function TopBar() {
  const location = useLocation()
  const { data, isError, dataUpdatedAt } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    refetchInterval: 5000,
    retry: false,
  })

  const isHealthy = data?.status === 'healthy'
  const isDegraded = data?.status === 'degraded'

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

      <div className="flex items-center gap-3">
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
          {isError ? (
            <WifiOff className="w-3.5 h-3.5" />
          ) : (
            <Wifi className="w-3.5 h-3.5" />
          )}
          <span>
            {isError
              ? 'Disconnected'
              : data?.status
              ? data.status.charAt(0).toUpperCase() + data.status.slice(1)
              : 'Connecting...'}
          </span>
          {(isHealthy || isDegraded) && !isError && (
            <span
              className={clsx(
                'w-1.5 h-1.5 rounded-full animate-pulse',
                isHealthy ? 'bg-green-400' : 'bg-yellow-400'
              )}
            />
          )}
        </div>

        <Link
          to="/admin"
          className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-surface-2 transition-colors"
          title="Settings / Admin"
        >
          <Settings className="w-4 h-4" />
        </Link>
      </div>
    </header>
  )
}

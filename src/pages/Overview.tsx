import { useQuery } from '@tanstack/react-query'
import { fetchHealth } from '@/api/health'
import { Card, CardHeader } from '@/components/ui/Card'
import { StatCard } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'
import { ErrorState } from '@/components/ui/ErrorState'
import {
  Activity,
  Server,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Cpu,
  Timer,
  Tag,
  RefreshCw,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

function formatUptime(uptime: number | string | undefined): string {
  if (uptime === undefined || uptime === null) return '—'
  if (typeof uptime === 'string') return uptime
  const s = Number(uptime)
  if (isNaN(s)) return String(uptime)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60)
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${sec}s`
  return `${sec}s`
}

export function OverviewPage() {
  const { data, isLoading, isError, error, dataUpdatedAt, refetch, isFetching } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    refetchInterval: 4000,
    retry: 1,
  })

  const statusVariant =
    data?.status === 'healthy' ? 'green' : data?.status === 'degraded' ? 'yellow' : 'red'

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-100">System Overview</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Coordinator health and cluster at a glance
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dataUpdatedAt > 0 && (
            <span className="text-xs text-gray-600">
              Last refresh: {formatDistanceToNow(new Date(dataUpdatedAt), { addSuffix: true })}
            </span>
          )}
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-surface-2 border border-border rounded-lg text-gray-400 hover:text-gray-200 hover:border-blue-500/40 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {isError && !data && <ErrorState error={error} onRetry={() => refetch()} />}

      {(data || isLoading) && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <StatCard
              label="System Status"
              value={data?.status ? data.status.charAt(0).toUpperCase() + data.status.slice(1) : '—'}
              icon={<Activity className="w-5 h-5" />}
              color={
                data?.status === 'healthy' ? 'green' : data?.status === 'degraded' ? 'yellow' : 'gray'
              }
              loading={isLoading}
            />
            <StatCard
              label="Active SPOTs"
              value={data?.activeSpots ?? '—'}
              icon={<Server className="w-5 h-5" />}
              color="blue"
              loading={isLoading}
            />
            <StatCard
              label="Running Tasks"
              value={data?.runningTasks ?? '—'}
              icon={<Cpu className="w-5 h-5" />}
              color="cyan"
              loading={isLoading}
            />
            <StatCard
              label="Pending Tasks"
              value={data?.pendingTasks ?? '—'}
              icon={<Clock className="w-5 h-5" />}
              color="yellow"
              loading={isLoading}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader title="Coordinator Status" icon={<CheckCircle2 className="w-4 h-4" />} />
              {isLoading ? (
                <div className="space-y-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-8 bg-surface-2 rounded animate-pulse" />
                  ))}
                </div>
              ) : data ? (
                <div className="space-y-3">
                  <InfoRow
                    label="Status"
                    value={
                      <Badge variant={statusVariant} dot>
                        {data.status ?? 'unknown'}
                      </Badge>
                    }
                  />
                  <InfoRow
                    label="Uptime"
                    value={
                      <span className="font-mono text-cyan-400">
                        {formatUptime(data.uptime)}
                      </span>
                    }
                    icon={<Timer className="w-3.5 h-3.5 text-gray-500" />}
                  />
                  <InfoRow
                    label="Version"
                    value={
                      <span className="font-mono text-purple-400">{data.version ?? '—'}</span>
                    }
                    icon={<Tag className="w-3.5 h-3.5 text-gray-500" />}
                  />
                  {isError && (
                    <div className="flex items-center gap-2 text-xs text-yellow-400">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Last fetch had errors — showing stale data</span>
                    </div>
                  )}
                </div>
              ) : null}
            </Card>

            <Card>
              <CardHeader title="Raw Health Response" subtitle="Direct API payload" />
              {isLoading ? (
                <div className="h-32 bg-surface-2 rounded-lg animate-pulse" />
              ) : data ? (
                <pre className="font-mono text-xs text-gray-400 bg-surface-2 rounded-lg p-3 overflow-auto max-h-52 leading-5">
                  {JSON.stringify(data, null, 2)}
                </pre>
              ) : (
                <p className="text-xs text-gray-500">No data</p>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

function InfoRow({
  label,
  value,
  icon,
}: {
  label: string
  value: React.ReactNode
  icon?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
      <div className="flex items-center gap-1.5 text-xs text-gray-500">
        {icon}
        {label}
      </div>
      <div className="text-sm">{value}</div>
    </div>
  )
}

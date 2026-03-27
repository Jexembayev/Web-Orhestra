import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchSpots, SpotNode } from '@/api/spots'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { LoadingState } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { Table } from '@/components/ui/Table'
import { formatDistanceToNow } from 'date-fns'
import { LayoutGrid, List, Server, RefreshCw, AlertTriangle } from 'lucide-react'
import clsx from 'clsx'

function isStale(lastHeartbeat: string | number | undefined): boolean {
  if (!lastHeartbeat) return true
  const ts =
    typeof lastHeartbeat === 'string'
      ? new Date(lastHeartbeat).getTime()
      : Number(lastHeartbeat) > 1e10
      ? Number(lastHeartbeat)
      : Number(lastHeartbeat) * 1000
  return Date.now() - ts > 30_000
}

function formatHeartbeat(lastHeartbeat: string | number | undefined): string {
  if (!lastHeartbeat) return 'Never'
  try {
    const ts =
      typeof lastHeartbeat === 'string'
        ? new Date(lastHeartbeat).getTime()
        : Number(lastHeartbeat) > 1e10
        ? Number(lastHeartbeat)
        : Number(lastHeartbeat) * 1000
    return formatDistanceToNow(new Date(ts), { addSuffix: true })
  } catch {
    return String(lastHeartbeat)
  }
}

function SpotCard({ spot }: { spot: SpotNode }) {
  const stale = isStale(spot.lastHeartbeat)
  const cpuPct = spot.cpuLoad != null ? Math.round(spot.cpuLoad * 100) : null

  return (
    <div
      className={clsx(
        'bg-surface-1 border rounded-xl p-4 space-y-3 transition-colors',
        stale && spot.status === 'UP' ? 'border-yellow-500/30' : 'border-border',
        spot.status === 'DOWN' && 'opacity-60'
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div
            className={clsx(
              'w-8 h-8 rounded-lg flex items-center justify-center',
              spot.status === 'UP' ? 'bg-green-500/10' : 'bg-red-500/10'
            )}
          >
            <Server
              className={clsx(
                'w-4 h-4',
                spot.status === 'UP' ? 'text-green-400' : 'text-red-400'
              )}
            />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-200 font-mono">{spot.spotId}</p>
            {spot.totalCores != null && (
              <p className="text-[10px] text-gray-500">{spot.totalCores} cores</p>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant={spot.status === 'UP' ? 'green' : 'red'} dot={spot.status === 'UP'}>
            {spot.status}
          </Badge>
          {stale && spot.status === 'UP' && (
            <Badge variant="yellow">
              <AlertTriangle className="w-2.5 h-2.5" />
              stale
            </Badge>
          )}
        </div>
      </div>

      {cpuPct !== null && (
        <ProgressBar
          value={cpuPct}
          label="CPU Load"
          showPercent
          color={cpuPct > 80 ? 'red' : cpuPct > 60 ? 'yellow' : 'green'}
        />
      )}

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-surface-2 rounded-lg p-2">
          <p className="text-gray-500">Running Tasks</p>
          <p className="text-gray-200 font-semibold mt-0.5">{spot.runningTasks ?? '—'}</p>
        </div>
        <div className="bg-surface-2 rounded-lg p-2">
          <p className="text-gray-500">Heartbeat</p>
          <p className={clsx('font-medium mt-0.5', stale ? 'text-yellow-400' : 'text-gray-200')}>
            {formatHeartbeat(spot.lastHeartbeat)}
          </p>
        </div>
      </div>
    </div>
  )
}

const tableColumns = [
  {
    key: 'spotId',
    header: 'Spot ID',
    render: (row: SpotNode) => (
      <span className="font-mono text-xs text-blue-300">{row.spotId}</span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    render: (row: SpotNode) => (
      <Badge variant={row.status === 'UP' ? 'green' : 'red'} dot={row.status === 'UP'}>
        {row.status}
      </Badge>
    ),
  },
  {
    key: 'cpuLoad',
    header: 'CPU Load',
    render: (row: SpotNode) =>
      row.cpuLoad != null ? (
        <div className="flex items-center gap-2 min-w-[120px]">
          <ProgressBar
            value={Math.round(row.cpuLoad * 100)}
            size="sm"
            color={row.cpuLoad > 0.8 ? 'red' : row.cpuLoad > 0.6 ? 'yellow' : 'green'}
            className="flex-1"
          />
          <span className="text-xs text-gray-400 w-8">{Math.round(row.cpuLoad * 100)}%</span>
        </div>
      ) : (
        <span className="text-gray-600">—</span>
      ),
  },
  {
    key: 'runningTasks',
    header: 'Running Tasks',
    render: (row: SpotNode) => (
      <span className="text-cyan-400 font-medium">{row.runningTasks ?? '—'}</span>
    ),
  },
  {
    key: 'totalCores',
    header: 'Cores',
    render: (row: SpotNode) => <span className="text-gray-400">{row.totalCores ?? '—'}</span>,
  },
  {
    key: 'lastHeartbeat',
    header: 'Last Heartbeat',
    render: (row: SpotNode) => {
      const stale = isStale(row.lastHeartbeat)
      return (
        <span className={clsx('text-xs', stale ? 'text-yellow-400' : 'text-gray-400')}>
          {formatHeartbeat(row.lastHeartbeat)}
        </span>
      )
    },
  },
]

export function SpotsPage() {
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table')
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['spots'],
    queryFn: fetchSpots,
    refetchInterval: 5000,
    retry: 1,
  })

  const spots = data ?? []
  const upCount = spots.filter((s) => s.status === 'UP').length
  const staleCount = spots.filter((s) => isStale(s.lastHeartbeat) && s.status === 'UP').length

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-100">SPOT Nodes</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {spots.length > 0 ? `${upCount}/${spots.length} UP` : 'Cluster nodes'}
            {staleCount > 0 && (
              <span className="text-yellow-400 ml-2">· {staleCount} stale</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-surface-2 border border-border rounded-lg text-gray-400 hover:text-gray-200 hover:border-blue-500/40 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <div className="flex border border-border rounded-lg overflow-hidden">
            {(['table', 'grid'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={clsx(
                  'p-2 transition-colors',
                  viewMode === mode
                    ? 'bg-blue-500/20 text-blue-400'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-surface-2'
                )}
              >
                {mode === 'table' ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading && <LoadingState label="Fetching SPOT nodes..." />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}

      {!isLoading && !isError && (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {spots.length === 0 ? (
                <div className="col-span-full text-center py-16 text-gray-500 text-sm">
                  No SPOT nodes registered
                </div>
              ) : (
                spots.map((spot) => <SpotCard key={spot.spotId} spot={spot} />)
              )}
            </div>
          ) : (
            <Card padding="none">
              <Table
                columns={tableColumns}
                data={spots}
                keyField="spotId"
                emptyMessage="No SPOT nodes registered"
              />
            </Card>
          )}
        </>
      )}
    </div>
  )
}

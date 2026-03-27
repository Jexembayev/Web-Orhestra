import { useState, useRef, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchSpots, SpotNode } from '@/api/spots'
import { createClient } from '@/api/client'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { LoadingState } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { Table } from '@/components/ui/Table'
import { RawJson } from '@/components/ui/JsonViewer'
import {
  LayoutGrid, List, Server, RefreshCw, AlertTriangle,
  Bug, ChevronDown, ChevronRight, Wifi, Cpu, MemoryStick,
  Globe, Activity, Zap,
} from 'lucide-react'
import clsx from 'clsx'

// ── CPU normalisation ─────────────────────────────────────────────────────────
// Agent sends percentage (e.g. 32.51 = 32.51%).
// Coordinator may normalise to 0-1 ratio or pass through raw.
// Rule: if value > 1 → already %, if ≤ 1 → ratio × 100.
function normalizeCpu(v: number): number {
  const pct = v > 1 ? v : v * 100
  return Math.min(100, Math.max(0, Math.round(pct * 10) / 10))
}

// ── Heartbeat helpers ─────────────────────────────────────────────────────────
function hbToMs(hb: string | number | undefined): number | null {
  if (hb == null) return null
  if (typeof hb === 'string') return new Date(hb).getTime()
  return Number(hb) > 1e10 ? Number(hb) : Number(hb) * 1000
}

function formatAgo(ms: number): string {
  const diff = Math.floor((Date.now() - ms) / 1000)
  if (diff < 0)   return 'just now'
  if (diff < 60)  return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ${diff % 60}s ago`
  return `${Math.floor(diff / 3600)}h ago`
}

function isStale(hb: string | number | undefined): boolean {
  const ms = hbToMs(hb)
  return ms == null || Date.now() - ms > 30_000
}

// ── Rolling average store (keyed by spotId) ───────────────────────────────────
const HISTORY_SIZE = 8

function useSpotHistory() {
  const history = useRef<Map<string, number[]>>(new Map())

  const push = (spotId: string, cpu: number) => {
    const h = history.current.get(spotId) ?? []
    h.push(cpu)
    if (h.length > HISTORY_SIZE) h.shift()
    history.current.set(spotId, h)
  }

  const avg = (spotId: string): number | null => {
    const h = history.current.get(spotId)
    if (!h || h.length === 0) return null
    return Math.round((h.reduce((a, b) => a + b, 0) / h.length) * 10) / 10
  }

  const sparkline = (spotId: string): number[] =>
    history.current.get(spotId) ?? []

  return { push, avg, sparkline }
}

// ── Mini sparkline SVG ────────────────────────────────────────────────────────
function Sparkline({ values, color = '#3b82f6' }: { values: number[]; color?: string }) {
  if (values.length < 2) return null
  const w = 56
  const h = 20
  const max = Math.max(...values, 1)
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w
    const y = h - (v / max) * (h - 2) - 1
    return `${x},${y}`
  }).join(' ')
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ── Live heartbeat ticker ─────────────────────────────────────────────────────
function HeartbeatTicker({ hb, stale }: { hb: string | number | undefined; stale: boolean }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const ms = hbToMs(hb)
  if (ms == null) return <span className="text-gray-600">Never</span>
  return (
    <span className={clsx('tabular-nums', stale ? 'text-yellow-400' : 'text-green-400')}>
      {formatAgo(ms)}
    </span>
  )
}

// ── Spot card (grid view) ─────────────────────────────────────────────────────
function SpotCard({ spot, avgCpu, spark }: { spot: SpotNode; avgCpu: number | null; spark: number[] }) {
  const stale = isStale(spot.lastHeartbeat)
  const raw = spot.cpuLoad != null ? normalizeCpu(Number(spot.cpuLoad)) : null
  const displayCpu = avgCpu ?? raw
  const ramUsed  = spot.ramUsedMb  != null ? Number(spot.ramUsedMb)  : null
  const ramTotal = spot.ramTotalMb != null ? Number(spot.ramTotalMb) : null
  const ramPct   = ramUsed != null && ramTotal ? Math.round((ramUsed / ramTotal) * 100) : null

  const isUp = spot.status === 'UP'

  return (
    <div className={clsx(
      'bg-surface-1 border rounded-2xl overflow-hidden transition-colors',
      stale && isUp ? 'border-yellow-500/30' : isUp ? 'border-border' : 'border-red-500/20 opacity-60'
    )}>
      {/* header strip */}
      <div className={clsx(
        'flex items-center justify-between px-4 py-3',
        isUp ? 'bg-green-500/5' : 'bg-red-500/5'
      )}>
        <div className="flex items-center gap-3">
          {/* icon */}
          <div className={clsx(
            'w-9 h-9 rounded-xl flex items-center justify-center border',
            isUp ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'
          )}>
            <Server className={clsx('w-4 h-4', isUp ? 'text-green-400' : 'text-red-400')} />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-100 font-mono">SPOT-{spot.spotId}</p>
            {spot.ipAddress && (
              <p className="text-[10px] text-gray-500 font-mono flex items-center gap-1">
                <Globe className="w-2.5 h-2.5" />{String(spot.ipAddress)}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant={isUp ? 'green' : 'red'} dot={isUp}>{spot.status}</Badge>
          {stale && isUp && <Badge variant="yellow"><AlertTriangle className="w-2.5 h-2.5" />stale</Badge>}
        </div>
      </div>

      {/* body */}
      <div className="px-4 py-3 space-y-3">
        {/* CPU */}
        {displayCpu !== null && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-gray-500 flex items-center gap-1">
                <Cpu className="w-3 h-3" />CPU
                {avgCpu !== null && raw !== null && raw !== avgCpu && (
                  <span className="text-gray-700 ml-1">avg</span>
                )}
              </span>
              <div className="flex items-center gap-2">
                <Sparkline
                  values={spark}
                  color={displayCpu > 80 ? '#ef4444' : displayCpu > 60 ? '#eab308' : '#22c55e'}
                />
                <span className={clsx(
                  'text-xs font-bold tabular-nums w-12 text-right',
                  displayCpu > 80 ? 'text-red-400' : displayCpu > 60 ? 'text-yellow-400' : 'text-green-400'
                )}>
                  {displayCpu}%
                </span>
              </div>
            </div>
            <ProgressBar
              value={displayCpu}
              size="sm"
              color={displayCpu > 80 ? 'red' : displayCpu > 60 ? 'yellow' : 'green'}
            />
          </div>
        )}

        {/* RAM */}
        {ramPct !== null && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-gray-500 flex items-center gap-1">
                <MemoryStick className="w-3 h-3" />RAM
              </span>
              <span className="text-xs text-gray-400 tabular-nums">
                {ramUsed != null ? Math.round(ramUsed / 1024) : '?'} / {ramTotal != null ? Math.round(ramTotal / 1024) : '?'} GB
              </span>
            </div>
            <ProgressBar value={ramPct} size="sm" color={ramPct > 85 ? 'red' : ramPct > 70 ? 'yellow' : 'blue'} />
          </div>
        )}

        {/* stats row */}
        <div className="grid grid-cols-3 gap-2">
          <MiniStat icon={<Zap className="w-3 h-3" />} label="Tasks" value={String(spot.runningTasks ?? 0)} />
          <MiniStat icon={<Cpu className="w-3 h-3" />} label="Cores" value={String(spot.totalCores ?? '—')} />
          <MiniStat
            icon={<Activity className="w-3 h-3" />}
            label="Heartbeat"
            value={<HeartbeatTicker hb={spot.lastHeartbeat} stale={stale} />}
          />
        </div>
      </div>
    </div>
  )
}

function MiniStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="bg-surface-2 rounded-lg px-2 py-2 text-center">
      <div className="flex items-center justify-center gap-1 text-gray-600 mb-0.5">{icon}</div>
      <p className="text-xs font-semibold text-gray-200">{value}</p>
      <p className="text-[9px] text-gray-600 uppercase tracking-wide mt-0.5">{label}</p>
    </div>
  )
}

// ── Table view ────────────────────────────────────────────────────────────────
function buildTableColumns(avgCpuMap: Map<string, number | null>, sparkMap: Map<string, number[]>) {
  return [
    {
      key: 'spotId',
      header: 'Spot',
      render: (row: SpotNode) => (
        <div>
          <span className="font-mono text-sm text-blue-300">SPOT-{row.spotId}</span>
          {row.ipAddress && (
            <p className="text-[10px] text-gray-600 font-mono mt-0.5">{String(row.ipAddress)}</p>
          )}
        </div>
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
      header: 'CPU (avg)',
      render: (row: SpotNode) => {
        const raw = row.cpuLoad != null ? normalizeCpu(Number(row.cpuLoad)) : null
        const avg = avgCpuMap.get(row.spotId) ?? raw
        const spark = sparkMap.get(row.spotId) ?? []
        if (avg == null) return <span className="text-gray-600">—</span>
        return (
          <div className="flex items-center gap-3 min-w-[160px]">
            <ProgressBar
              value={avg}
              size="sm"
              color={avg > 80 ? 'red' : avg > 60 ? 'yellow' : 'green'}
              className="w-20"
            />
            <span className={clsx('text-xs font-mono tabular-nums w-12',
              avg > 80 ? 'text-red-400' : avg > 60 ? 'text-yellow-400' : 'text-green-400')}>
              {avg}%
            </span>
            <Sparkline values={spark} color={avg > 80 ? '#ef4444' : avg > 60 ? '#eab308' : '#22c55e'} />
          </div>
        )
      },
    },
    {
      key: 'ram',
      header: 'RAM',
      render: (row: SpotNode) => {
        const used  = row.ramUsedMb  != null ? Number(row.ramUsedMb)  : null
        const total = row.ramTotalMb != null ? Number(row.ramTotalMb) : null
        if (used == null || total == null) {
          return row.totalCores != null
            ? <span className="text-xs text-gray-500">{row.totalCores} cores</span>
            : <span className="text-gray-700">—</span>
        }
        const pct = Math.round((used / total) * 100)
        return (
          <div className="flex items-center gap-2 min-w-[120px]">
            <ProgressBar value={pct} size="sm" color={pct > 85 ? 'red' : 'blue'} className="w-16" />
            <span className="text-xs text-gray-400 tabular-nums">
              {Math.round(used / 1024)}/{Math.round(total / 1024)} GB
            </span>
          </div>
        )
      },
    },
    {
      key: 'runningTasks',
      header: 'Tasks',
      render: (row: SpotNode) => (
        <span className={clsx('font-semibold text-sm', Number(row.runningTasks) > 0 ? 'text-cyan-400' : 'text-gray-600')}>
          {row.runningTasks ?? 0}
        </span>
      ),
    },
    {
      key: 'totalCores',
      header: 'Cores',
      render: (row: SpotNode) => <span className="text-gray-400">{row.totalCores ?? '—'}</span>,
    },
    {
      key: 'lastHeartbeat',
      header: 'Heartbeat',
      render: (row: SpotNode) => (
        <HeartbeatTicker hb={row.lastHeartbeat} stale={isStale(row.lastHeartbeat)} />
      ),
    },
  ]
}

// ── Diag panel ────────────────────────────────────────────────────────────────
interface DiagResult { label: string; url: string; status?: number; ok: boolean; body?: unknown; error?: string; ms: number }

function DiagPanel() {
  const [open, setOpen] = useState(false)
  const [running, setRunning] = useState(false)
  const [results, setResults] = useState<DiagResult[]>([])

  const PROBES = [
    { label: 'GET /api/v1/spots',      url: '/api/v1/spots' },
    { label: 'GET /api/v1/health',     url: '/api/v1/health' },
    { label: 'GET /internal/v1/spots', url: '/internal/v1/spots' },
  ]

  const runDiag = async () => {
    setRunning(true); setResults([])
    const client = createClient()
    const out: DiagResult[] = []
    for (const probe of PROBES) {
      const t0 = Date.now()
      try {
        const res = await client.get(probe.url)
        out.push({ label: probe.label, url: probe.url, status: res.status, ok: true, body: res.data, ms: Date.now() - t0 })
      } catch (e: unknown) {
        const ae = e as { status?: number; message?: string; data?: unknown }
        out.push({ label: probe.label, url: probe.url, status: ae.status, ok: false, error: ae.message, body: ae.data, ms: Date.now() - t0 })
      }
      setResults([...out])
    }
    setRunning(false)
  }

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-2 px-4 py-3 bg-surface-2 hover:bg-surface-3 transition-colors text-left">
        {open ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
        <Bug className="w-4 h-4 text-yellow-500" />
        <span className="text-sm font-medium text-gray-300">Diagnostics</span>
        <span className="text-xs text-gray-600 ml-1">— probe coordinator endpoints</span>
      </button>
      {open && (
        <div className="px-4 py-4 bg-surface-1 space-y-4">
          <button onClick={runDiag} disabled={running}
            className="flex items-center gap-2 px-4 py-2 bg-yellow-500/10 border border-yellow-500/30 hover:bg-yellow-500/20 text-yellow-400 text-sm font-medium rounded-xl transition-colors disabled:opacity-50">
            <Wifi className={clsx('w-4 h-4', running && 'animate-pulse')} />
            {running ? 'Probing...' : 'Run Diagnostics'}
          </button>
          {results.map((r) => (
            <div key={r.url} className={clsx('rounded-xl border overflow-hidden', r.ok ? 'border-green-500/20' : 'border-red-500/20')}>
              <div className={clsx('flex items-center gap-3 px-3 py-2', r.ok ? 'bg-green-500/10' : 'bg-red-500/10')}>
                <span className={clsx('text-xs font-bold', r.ok ? 'text-green-400' : 'text-red-400')}>{r.status ?? 'ERR'}</span>
                <span className="font-mono text-xs text-gray-300">{r.label}</span>
                <span className="ml-auto text-xs text-gray-600">{r.ms}ms</span>
              </div>
              {r.body !== undefined && <div className="p-3"><RawJson data={r.body} /></div>}
              {r.error && !r.body && <p className="px-3 py-2 font-mono text-xs text-red-400">{r.error}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export function SpotsPage() {
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('grid')
  const { push, avg, sparkline } = useSpotHistory()

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['spots'],
    queryFn: fetchSpots,
    refetchInterval: 3000,
    retry: 1,
  })

  const spots = data ?? []

  // Feed new readings into rolling history
  useEffect(() => {
    for (const s of spots) {
      if (s.cpuLoad != null) push(s.spotId, normalizeCpu(Number(s.cpuLoad)))
    }
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  const avgCpuMap = new Map(spots.map((s) => [s.spotId, avg(s.spotId)]))
  const sparkMap  = new Map(spots.map((s) => [s.spotId, sparkline(s.spotId)]))

  const upCount    = spots.filter((s) => s.status === 'UP').length
  const staleCount = spots.filter((s) => isStale(s.lastHeartbeat) && s.status === 'UP').length
  const totalTasks = spots.reduce((n, s) => n + Number(s.runningTasks ?? 0), 0)

  const tableColumns = buildTableColumns(avgCpuMap, sparkMap)

  return (
    <div className="space-y-5">
      {/* ── header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-100">SPOT Nodes</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {spots.length > 0
              ? <><span className="text-green-400">{upCount}</span>/{spots.length} UP · {totalTasks} running tasks</>
              : 'Cluster nodes'
            }
            {staleCount > 0 && <span className="text-yellow-400 ml-2">· {staleCount} stale</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} disabled={isFetching}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-surface-2 border border-border rounded-lg text-gray-400 hover:text-gray-200 hover:border-blue-500/40 transition-colors disabled:opacity-50">
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <div className="flex border border-border rounded-lg overflow-hidden">
            {(['grid', 'table'] as const).map((mode) => (
              <button key={mode} onClick={() => setViewMode(mode)}
                className={clsx('p-2 transition-colors',
                  viewMode === mode ? 'bg-blue-500/20 text-blue-400' : 'text-gray-500 hover:text-gray-300 hover:bg-surface-2')}>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {spots.length === 0
                ? <div className="col-span-full text-center py-16 text-gray-500 text-sm">No SPOT nodes registered</div>
                : spots.map((s) => (
                    <SpotCard
                      key={s.spotId}
                      spot={s}
                      avgCpu={avgCpuMap.get(s.spotId) ?? null}
                      spark={sparkMap.get(s.spotId) ?? []}
                    />
                  ))
              }
            </div>
          ) : (
            <Card padding="none">
              <Table columns={tableColumns} data={spots} keyField="spotId" emptyMessage="No SPOT nodes registered" />
            </Card>
          )}
        </>
      )}

      <DiagPanel />
    </div>
  )
}

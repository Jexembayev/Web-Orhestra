import { useState, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueries } from '@tanstack/react-query'
import { fetchJobResults, fetchJobResultsRaw, ResultEntry } from '@/api/results'
import { Card, CardHeader } from '@/components/ui/Card'
import { LoadingState, Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { Badge } from '@/components/ui/Badge'
import { RawJson } from '@/components/ui/JsonViewer'
import { useJobHistoryStore } from '@/store/jobHistoryStore'
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import {
  ArrowLeft,
  BarChart3,
  Table2,
  Search,
  ChevronUp,
  ChevronDown,
  Bug,
  Clock,
  Timer,
  Trophy,
  TrendingDown,
  Layers,
  RefreshCw,
  X,
  Briefcase,
  Plus,
} from 'lucide-react'
import clsx from 'clsx'

const ALGO_COLORS = [
  '#3b82f6', '#22c55e', '#a855f7', '#f59e0b', '#06b6d4',
  '#ef4444', '#f97316', '#ec4899', '#84cc16', '#14b8a6',
]

// ── Formatting helpers ────────────────────────────────────────────────────────

function fmtMs(ms: number | undefined | null): string {
  if (ms == null) return '—'
  if (ms < 1000)   return `${Math.round(ms)}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(2)}s`
  const m = Math.floor(ms / 60_000)
  const s = ((ms % 60_000) / 1000).toFixed(1)
  return `${m}m ${s}s`
}

function fmtMsFull(ms: number): string {
  if (ms < 60_000) return `${(ms / 1000).toFixed(3)}s`
  const m = Math.floor(ms / 60_000)
  const s = ((ms % 60_000) / 1000).toFixed(2)
  return `${m}m ${s}s`
}

// ── Stats summary bar ─────────────────────────────────────────────────────────

function JobStats({ data }: { data: (ResultEntry & { _jobId?: string })[] }) {
  const withTime = data.filter((r) => r.runtimeMs != null)
  const withFopt = data.filter((r) => r.fopt != null)

  if (data.length === 0) return null

  const totalMs  = withTime.reduce((s, r) => s + (r.runtimeMs ?? 0), 0)
  const maxMs    = withTime.length ? Math.max(...withTime.map((r) => r.runtimeMs!)) : null
  const minMs    = withTime.length ? Math.min(...withTime.map((r) => r.runtimeMs!)) : null
  const avgMs    = withTime.length ? totalMs / withTime.length : null
  const bestFopt = withFopt.length ? Math.min(...withFopt.map((r) => r.fopt!)) : null

  const uniqueJobs = new Set(data.map((r) => r._jobId).filter(Boolean)).size

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <StatTile icon={<Layers      className="w-4 h-4" />} label="Tasks"      value={String(data.length)}         color="blue"   />
      {uniqueJobs > 1
        ? <StatTile icon={<Briefcase className="w-4 h-4" />} label="Jobs"     value={String(uniqueJobs)}           color="purple" />
        : <StatTile icon={<Clock    className="w-4 h-4" />} label="Total CPU" value={fmtMs(totalMs)}               color="purple" title={`${totalMs.toLocaleString()} ms`} />
      }
      {uniqueJobs > 1 && (
        <StatTile icon={<Clock     className="w-4 h-4" />} label="Total CPU"  value={fmtMs(totalMs)}              color="cyan"   title={`${totalMs.toLocaleString()} ms`} />
      )}
      <StatTile icon={<Timer       className="w-4 h-4" />} label="Avg / task" value={fmtMs(avgMs ?? undefined)}   color="cyan"   />
      <StatTile icon={<TrendingDown className="w-4 h-4" />} label="Fastest"   value={fmtMs(minMs ?? undefined)}   color="green"  />
      <StatTile icon={<Timer       className="w-4 h-4" />} label="Slowest"    value={fmtMs(maxMs ?? undefined)}   color="yellow" />
      <StatTile icon={<Trophy      className="w-4 h-4" />} label="Best fopt"  value={bestFopt != null ? bestFopt.toExponential(3) : '—'} color="green" />
    </div>
  )
}

function StatTile({ icon, label, value, color, title }: {
  icon: React.ReactNode; label: string; value: string
  color: 'blue' | 'purple' | 'cyan' | 'green' | 'yellow'; title?: string
}) {
  const colors = {
    blue:   'bg-blue-500/10   text-blue-400   border-blue-500/20',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    cyan:   'bg-cyan-500/10   text-cyan-400   border-cyan-500/20',
    green:  'bg-green-500/10  text-green-400  border-green-500/20',
    yellow: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  }
  return (
    <div className={clsx('rounded-xl border px-3 py-2.5', colors[color])} title={title}>
      <div className="flex items-center gap-1.5 mb-1 opacity-70">{icon}<span className="text-[10px] uppercase tracking-wide">{label}</span></div>
      <p className="text-sm font-bold font-mono">{value}</p>
    </div>
  )
}

// ── Inline runtime bar ────────────────────────────────────────────────────────

function RuntimeBar({ ms, maxMs }: { ms: number; maxMs: number }) {
  const pct = maxMs > 0 ? (ms / maxMs) * 100 : 0
  const color = pct > 80 ? 'bg-red-500' : pct > 50 ? 'bg-yellow-500' : 'bg-green-500'
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-1.5 bg-surface-3 rounded-full overflow-hidden">
        <div className={clsx('h-full rounded-full transition-all', color)} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono tabular-nums text-gray-300 w-16">{fmtMsFull(ms)}</span>
    </div>
  )
}

// ── Parameter extraction ──────────────────────────────────────────────────────

// Fields that are NOT parameters — they're system/result fields
const SYSTEM_KEYS = new Set([
  'taskId', 'jobId', 'spotId', 'assignedTo', 'status',
  'runtimeMs', 'runtime', 'fopt', 'iter', 'iterations',
  'bestPos', 'error', 'retriable',
])

interface ParamCol { key: string; label: string; isNumeric: boolean }

/** Discover varying parameter columns from the result set.
 *  Handles both flat fields (result.dimension) and nested params objects
 *  (result.params["run.dimension"] or result.params.dimension).
 */
function discoverParamCols(data: ResultEntry[]): ParamCol[] {
  if (data.length === 0) return []

  // Flatten each row: merge top-level unknown fields + any nested params/payload/parameters object
  const flattenRow = (r: ResultEntry): Record<string, string | number> => {
    const out: Record<string, string | number> = {}

    // nested params objects
    for (const nestKey of ['params', 'payload', 'parameters', 'taskParams']) {
      const nested = r[nestKey]
      if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
        for (const [k, v] of Object.entries(nested as Record<string, unknown>)) {
          if (typeof v === 'string' || typeof v === 'number') {
            // strip group prefix: "run.dimension" → "dimension"
            const label = k.includes('.') ? k.split('.').pop()! : k
            out[label] = v
          }
        }
      }
    }

    // top-level non-system scalar fields
    for (const [k, v] of Object.entries(r)) {
      if (!SYSTEM_KEYS.has(k) && (typeof v === 'string' || typeof v === 'number')) {
        out[k] = v
      }
    }

    return out
  }

  const flatRows = data.map(flattenRow)

  // Collect all keys present in any row
  const allKeys = new Set<string>()
  flatRows.forEach((row) => Object.keys(row).forEach((k) => allKeys.add(k)))

  // Keep only keys that have at least 2 distinct values (i.e. they vary = parameter)
  // or that are present in all rows (important constant params like dimension)
  const cols: ParamCol[] = []
  for (const key of allKeys) {
    const values = flatRows.map((r) => r[key]).filter((v) => v != null)
    if (values.length === 0) continue
    const unique = new Set(values.map(String))
    // skip truly constant single-value columns UNLESS they're in every row (show once)
    const appearsInAll = values.length === data.length
    if (unique.size < 2 && !appearsInAll) continue

    const isNumeric = values.every((v) => typeof v === 'number' || !isNaN(Number(v)))
    cols.push({ key, label: key, isNumeric })
  }

  return cols
}

function getParamValue(r: ResultEntry, col: ParamCol): string | number | undefined {
  // check nested objects first
  for (const nestKey of ['params', 'payload', 'parameters', 'taskParams']) {
    const nested = r[nestKey]
    if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
      const obj = nested as Record<string, unknown>
      // exact match
      if (obj[col.key] != null) return obj[col.key] as string | number
      // match by suffix: "run.dimension" → col.key = "dimension"
      for (const [k, v] of Object.entries(obj)) {
        if ((k === col.key || k.endsWith('.' + col.key)) && (typeof v === 'string' || typeof v === 'number'))
          return v
      }
    }
  }
  const direct = r[col.key]
  if (typeof direct === 'string' || typeof direct === 'number') return direct
  return undefined
}

// ── Results table ─────────────────────────────────────────────────────────────

type SortDir = 'asc' | 'desc'

function ResultsTable({ data, jobColors }: { data: (ResultEntry & { _jobId?: string })[]; jobColors?: Record<string, string> }) {
  const [sort, setSort] = useState<{ key: string; dir: SortDir }>({ key: 'runtimeMs', dir: 'asc' })
  const [filter, setFilter] = useState('')

  const hasMultipleJobs = useMemo(() => {
    const ids = new Set(data.map((r) => (r as Record<string, unknown>)['_jobId']))
    return ids.size > 1
  }, [data])

  const paramCols = useMemo(() => discoverParamCols(data), [data])
  const maxMs = useMemo(() => Math.max(0, ...data.map((r) => r.runtimeMs ?? 0)), [data])
  const bestFoptVal = useMemo(() => {
    const vals = data.map(r => r.fopt).filter((v): v is number => v != null)
    return vals.length ? Math.min(...vals) : null
  }, [data])

  const flatData = useMemo(() =>
    data.map((r) => {
      const params: Record<string, string | number> = {}
      paramCols.forEach((c) => {
        const v = getParamValue(r, c)
        if (v != null) params[c.key] = v
      })
      return { ...r, ...params }
    }), [data, paramCols])

  const filtered = useMemo(() => {
    const q = filter.toLowerCase()
    if (!q) return flatData
    return flatData.filter((r) =>
      JSON.stringify(r).toLowerCase().includes(q)
    )
  }, [flatData, filter])

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const av = (a as Record<string, unknown>)[sort.key]
      const bv = (b as Record<string, unknown>)[sort.key]
      if (av == null) return 1
      if (bv == null) return -1
      const cmp = av < bv ? -1 : av > bv ? 1 : 0
      return sort.dir === 'asc' ? cmp : -cmp
    })
  }, [filtered, sort])

  const toggleSort = (key: string) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))

  const SortTh = ({ colKey, label, className }: { colKey: string; label: string; className?: string }) => (
    <th
      onClick={() => toggleSort(colKey)}
      className={clsx(
        'px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide cursor-pointer select-none whitespace-nowrap',
        'hover:text-gray-300 transition-colors',
        sort.key === colKey ? 'text-blue-400' : 'text-gray-500',
        className
      )}
    >
      <span className="flex items-center gap-1">
        {label}
        {sort.key === colKey
          ? sort.dir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
          : <span className="w-3" />
        }
      </span>
    </th>
  )

  const totalCols = 5 + paramCols.length + (hasMultipleJobs ? 1 : 0)

  return (
    <div className="space-y-3">
      {/* toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter anything..."
            className="bg-surface-2 border border-border rounded-lg pl-8 pr-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:border-blue-500/50 focus:outline-none w-56"
          />
        </div>
        {paramCols.length > 0 && (
          <div className="flex items-center gap-1.5 ml-2">
            <span className="text-xs text-gray-600">Params detected:</span>
            {paramCols.map((c) => (
              <Badge key={c.key} variant="purple" className="text-[10px]">{c.label}</Badge>
            ))}
          </div>
        )}
      </div>

      {/* table */}
      <div className="bg-surface-1 border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-2">
                {hasMultipleJobs && (
                  <SortTh colKey="_jobId" label="Job" />
                )}
                <SortTh colKey="taskId"    label="Task"    />
                {/* dynamic param columns — shown BEFORE results for quick scanning */}
                {paramCols.map((c) => (
                  <SortTh key={c.key} colKey={c.key} label={c.label} />
                ))}
                <SortTh colKey="runtimeMs" label="Runtime"  />
                <SortTh colKey="fopt"      label="fopt"     />
                <SortTh colKey="iter"      label="Iter"     />
                <SortTh colKey="spotId"    label="SPOT"     />
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={totalCols} className="text-center py-10 text-gray-600 text-xs">
                    No results match
                  </td>
                </tr>
              ) : sorted.map((r, i) => {
                const ms = r.runtimeMs
                const isBest    = r.fopt != null && r.fopt === bestFoptVal
                const isSlowest = ms != null && ms === maxMs && data.length > 1
                const jobId = (r as Record<string, unknown>)['_jobId'] as string | undefined
                const jColor = jobId && jobColors ? jobColors[jobId] : undefined

                return (
                  <tr key={r.taskId ?? i} className="border-b border-border/40 last:border-0 hover:bg-surface-2/40 transition-colors">
                    {/* Job ID column */}
                    {hasMultipleJobs && (
                      <td className="px-3 py-2.5 max-w-[110px]">
                        <span
                          className="font-mono text-[10px] truncate block px-1.5 py-0.5 rounded"
                          style={jColor ? { color: jColor, backgroundColor: `${jColor}18` } : {}}
                          title={jobId}
                        >
                          {jobId ?? '—'}
                        </span>
                      </td>
                    )}

                    {/* Task ID */}
                    <td className="px-3 py-2.5">
                      <span className="font-mono text-xs text-gray-600">{r.taskId ?? `#${i + 1}`}</span>
                    </td>

                    {/* Dynamic param cells */}
                    {paramCols.map((c) => {
                      const v = getParamValue(r, c)
                      return (
                        <td key={c.key} className="px-3 py-2.5">
                          <span className={clsx(
                            'font-mono text-xs tabular-nums',
                            typeof v === 'string' ? 'text-blue-300' : 'text-orange-300'
                          )}>
                            {v ?? <span className="text-gray-700">—</span>}
                          </span>
                        </td>
                      )
                    })}

                    {/* Runtime */}
                    <td className="px-3 py-2.5">
                      {ms != null ? (
                        <div className="flex items-center gap-1.5">
                          <RuntimeBar ms={ms} maxMs={maxMs} />
                          {isSlowest && (
                            <Badge variant="red" className="text-[10px] shrink-0">slow</Badge>
                          )}
                        </div>
                      ) : <span className="text-gray-700">—</span>}
                    </td>

                    {/* fopt */}
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1">
                        <span className={clsx(
                          'font-mono text-xs tabular-nums',
                          isBest ? 'text-green-400 font-bold' : 'text-cyan-400'
                        )}>
                          {r.fopt != null ? r.fopt.toExponential(4) : '—'}
                        </span>
                        {isBest && <Trophy className="w-3 h-3 text-green-400 shrink-0" />}
                      </div>
                    </td>

                    {/* Iter */}
                    <td className="px-3 py-2.5">
                      <span className="font-mono text-xs text-gray-400 tabular-nums">{r.iter ?? '—'}</span>
                    </td>

                    {/* SPOT */}
                    <td className="px-3 py-2.5">
                      {r.spotId
                        ? <span className="font-mono text-xs text-purple-400">SPOT-{r.spotId}</span>
                        : <span className="text-gray-700">—</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2 border-t border-border bg-surface-2/50 flex items-center justify-between">
          <span className="text-xs text-gray-600">{sorted.length} / {data.length} tasks</span>
          {data.some(r => r.runtimeMs != null) && (
            <span className="text-xs text-gray-600">
              Total CPU:{' '}
              <span className="text-gray-400 font-mono font-medium">
                {fmtMs(data.reduce((s, r) => s + (r.runtimeMs ?? 0), 0))}
              </span>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function ScatterPlot({ data }: { data: ResultEntry[] }) {
  const algorithms = useMemo(
    () => [...new Set(data.map((r) => r.algorithm ?? 'unknown'))],
    [data]
  )

  const seriesData = useMemo(
    () =>
      algorithms.map((algo) =>
        data
          .filter((r) => (r.algorithm ?? 'unknown') === algo)
          .map((r) => ({ x: r.iterations, y: r.fopt, ...r }))
      ),
    [data, algorithms]
  )

  return (
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2d3548" />
          <XAxis
            dataKey="x"
            name="Iterations"
            type="number"
            tick={{ fill: '#6b7280', fontSize: 11 }}
            label={{ value: 'Iterations', position: 'insideBottom', offset: -10, fill: '#6b7280', fontSize: 11 }}
          />
          <YAxis
            dataKey="y"
            name="fopt"
            type="number"
            tick={{ fill: '#6b7280', fontSize: 11 }}
            label={{ value: 'fopt', angle: -90, position: 'insideLeft', fill: '#6b7280', fontSize: 11 }}
          />
          <Tooltip
            contentStyle={{
              background: '#1e2433',
              border: '1px solid #2d3548',
              borderRadius: 8,
              fontSize: 12,
            }}
            itemStyle={{ color: '#d1d5db' }}
            labelStyle={{ color: '#9ca3af' }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: '#9ca3af' }} />
          {algorithms.map((algo, i) => (
            <Scatter
              key={algo}
              name={algo}
              data={seriesData[i]}
              fill={ALGO_COLORS[i % ALGO_COLORS.length]}
              fillOpacity={0.8}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}

// ── Per-job result loader (for Raw tab) ──────────────────────────────────────

function SingleJobRaw({ jobId }: { jobId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['results-raw', jobId],
    queryFn: () => fetchJobResultsRaw(jobId),
    retry: 1,
  })
  return isLoading
    ? <p className="text-xs text-gray-500 py-4">Loading…</p>
    : <RawJson data={data} />
}

// ── Job filter chip ───────────────────────────────────────────────────────────

const JOB_COLORS = [
  '#3b82f6', '#a855f7', '#22c55e', '#f59e0b', '#06b6d4',
  '#ef4444', '#f97316', '#ec4899', '#84cc16',
]

function jobColor(idx: number) { return JOB_COLORS[idx % JOB_COLORS.length] }

// ── Main page ─────────────────────────────────────────────────────────────────

export function ResultsPage() {
  const { jobId: paramJobId } = useParams<{ jobId: string }>()
  const { jobs: historyEntries, addJob } = useJobHistoryStore()
  const historyJobs = historyEntries.map((e) => e.jobId)

  // Seed the store if we arrived with a URL param
  const [seeded] = useState(() => {
    if (paramJobId) addJob(paramJobId)
    return true
  })
  void seeded

  // Extra job IDs typed in manually (not yet in history)
  const [extraInput, setExtraInput] = useState('')
  const [showAddInput, setShowAddInput] = useState(false)

  // Merge history + param, deduplicate, keep order
  const allJobIds = useMemo(() => {
    const ids = [...new Set([...(paramJobId ? [paramJobId] : []), ...historyJobs])]
    return ids
  }, [paramJobId, historyJobs])

  // Which jobs are active in filter (null = all)
  const [filteredJobs, setFilteredJobs] = useState<Set<string> | null>(null)

  const activeJobIds = useMemo(
    () => filteredJobs ? [...filteredJobs] : allJobIds,
    [filteredJobs, allJobIds]
  )

  const [tab, setTab] = useState<'chart' | 'table' | 'raw'>('table')
  const [rawJobId, setRawJobId] = useState<string | null>(null)

  // Parallel fetch for all jobs
  const queries = useQueries({
    queries: allJobIds.map((id) => ({
      queryKey: ['results', id],
      queryFn: () => fetchJobResults(id),
      retry: 1,
      staleTime: 30_000,
    })),
  })

  const isAnyLoading = queries.some((q) => q.isLoading)
  const isAnyError   = queries.some((q) => q.isError)

  // Combine results, tag each entry with _jobId
  const allResults = useMemo(() => {
    const combined: (ResultEntry & { _jobId: string })[] = []
    allJobIds.forEach((id, i) => {
      const rows = queries[i]?.data ?? []
      rows.forEach((r) => combined.push({ ...r, _jobId: id }))
    })
    return combined
  }, [allJobIds, queries])

  const visibleResults = useMemo(
    () => filteredJobs ? allResults.filter((r) => filteredJobs.has(r._jobId)) : allResults,
    [allResults, filteredJobs]
  )

  const handleAddJob = () => {
    const id = extraInput.trim()
    if (id) {
      addJob(id)
      setExtraInput('')
      setShowAddInput(false)
    }
  }

  const toggleJob = (id: string) => {
    setFilteredJobs((prev) => {
      if (prev === null) {
        // was "all" — switch to only this job
        return new Set([id])
      }
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
        if (next.size === 0) return null // back to "all"
      } else {
        next.add(id)
      }
      return next
    })
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        {paramJobId && (
          <Link
            to={`/jobs/${paramJobId}`}
            className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-surface-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
        )}
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-gray-100">Results</h2>
          <p className="text-sm text-gray-500 mt-0.5">All results across tracked jobs</p>
        </div>
        <div className="flex items-center gap-2">
          {isAnyLoading && <Spinner size="sm" />}
          <span className="text-xs text-gray-500 font-mono">
            {visibleResults.length} tasks · {activeJobIds.length} job{activeJobIds.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Job filter chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setFilteredJobs(null)}
          className={clsx(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
            filteredJobs === null
              ? 'bg-blue-500/20 border-blue-500/40 text-blue-300'
              : 'bg-surface-2 border-border text-gray-500 hover:text-gray-300'
          )}
        >
          <Briefcase className="w-3 h-3" />
          All jobs
        </button>

        {allJobIds.map((id, idx) => {
          const q = queries[idx]
          const count = q?.data?.length ?? 0
          const isActive = filteredJobs === null || filteredJobs.has(id)
          const color = jobColor(idx)
          return (
            <button
              key={id}
              onClick={() => toggleJob(id)}
              style={isActive ? { borderColor: `${color}55`, backgroundColor: `${color}15`, color } : undefined}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border transition-all',
                isActive ? '' : 'bg-surface-2 border-border text-gray-600 opacity-50 hover:opacity-75'
              )}
            >
              {q?.isLoading
                ? <span className="w-3 h-3 rounded-full border border-current border-t-transparent animate-spin" />
                : <span className="font-bold">{count}</span>
              }
              <span className="max-w-[120px] truncate">{id}</span>
              {q?.isError && <span className="text-red-400">!</span>}
            </button>
          )
        })}

        {showAddInput ? (
          <div className="flex items-center gap-1">
            <input
              value={extraInput}
              onChange={(e) => setExtraInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleAddJob(); if (e.key === 'Escape') setShowAddInput(false) }}
              placeholder="Job ID…"
              autoFocus
              className="bg-surface-1 border border-border rounded-lg px-2.5 py-1 text-xs text-gray-200 placeholder-gray-600 focus:border-blue-500/50 focus:outline-none font-mono w-40"
            />
            <button onClick={handleAddJob} className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs transition-colors">Add</button>
            <button onClick={() => setShowAddInput(false)} className="p-1.5 rounded-lg text-gray-500 hover:text-gray-300"><X className="w-3 h-3" /></button>
          </div>
        ) : (
          <button
            onClick={() => setShowAddInput(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-border text-gray-600 hover:text-gray-400 hover:border-gray-500 text-xs transition-colors"
          >
            <Plus className="w-3 h-3" /> Add job
          </button>
        )}

        {allJobIds.length > 0 && (
          <button
            onClick={() => queries.forEach((q) => q.refetch())}
            className="ml-auto flex items-center gap-1 text-xs text-gray-600 hover:text-gray-400 transition-colors"
          >
            <RefreshCw className={clsx('w-3 h-3', isAnyLoading && 'animate-spin')} />
            Refresh
          </button>
        )}
      </div>

      {/* Empty state */}
      {allJobIds.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-500">
          <Briefcase className="w-8 h-8 opacity-30" />
          <p className="text-sm">No jobs tracked yet.</p>
          <p className="text-xs text-gray-600">Create a job or add a job ID above.</p>
        </div>
      )}

      {isAnyError && !isAnyLoading && visibleResults.length === 0 && (
        <div className="text-sm text-red-400 px-1">Some jobs failed to load results.</div>
      )}

      {/* Content */}
      {allJobIds.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {visibleResults.length > 0
                ? <span className="text-sm text-gray-400"><span className="text-blue-400 font-semibold">{visibleResults.length}</span> results</span>
                : !isAnyLoading && <span className="text-sm text-yellow-400">0 results</span>
              }
            </div>
            <div className="flex border border-border rounded-lg overflow-hidden">
              {([
                { key: 'chart', icon: <BarChart3 className="w-3.5 h-3.5" />, label: 'Chart' },
                { key: 'table', icon: <Table2    className="w-3.5 h-3.5" />, label: 'Table' },
                { key: 'raw',   icon: <Bug        className="w-3.5 h-3.5" />, label: 'Raw'   },
              ] as const).map(({ key, icon, label }) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={clsx(
                    'flex items-center gap-1.5 px-3 py-2 text-xs transition-colors',
                    tab === key
                      ? 'bg-blue-500/20 text-blue-400'
                      : 'text-gray-500 hover:text-gray-300 hover:bg-surface-2'
                  )}
                >
                  {icon}{label}
                </button>
              ))}
            </div>
          </div>

          {visibleResults.length > 0 && tab !== 'raw' && <JobStats data={visibleResults} />}

          {tab === 'chart' && visibleResults.length > 0 && (
            <Card>
              <CardHeader
                title="Scatter: Iterations vs fopt"
                subtitle="Color-coded by algorithm"
                icon={<BarChart3 className="w-4 h-4" />}
              />
              <ScatterPlot data={visibleResults} />
            </Card>
          )}

          {tab === 'table' && visibleResults.length > 0 && (
            <ResultsTable data={visibleResults} jobColors={Object.fromEntries(allJobIds.map((id, i) => [id, jobColor(i)]))} />
          )}

          {tab === 'raw' && (
            <Card>
              <CardHeader
                title="Raw API Response"
                subtitle="Select a job to inspect"
                icon={<Bug className="w-4 h-4" />}
              />
              <div className="flex gap-2 flex-wrap px-4 pb-3 border-b border-border">
                {activeJobIds.map((id) => (
                  <button
                    key={id}
                    onClick={() => setRawJobId(id)}
                    className={clsx(
                      'px-2.5 py-1 rounded-lg text-xs font-mono border transition-colors',
                      rawJobId === id
                        ? 'bg-blue-500/20 border-blue-500/40 text-blue-300'
                        : 'bg-surface-2 border-border text-gray-500 hover:text-gray-300'
                    )}
                  >
                    {id}
                  </button>
                ))}
              </div>
              {rawJobId
                ? <SingleJobRaw jobId={rawJobId} />
                : <p className="text-xs text-gray-600 p-4">Select a job above.</p>
              }
            </Card>
          )}

          {(tab === 'chart' || tab === 'table') && !isAnyLoading && visibleResults.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-500">
              <p className="text-sm">No results yet for selected jobs.</p>
              <button
                onClick={() => setTab('raw')}
                className="flex items-center gap-2 text-xs text-yellow-400 hover:text-yellow-300 underline underline-offset-2"
              >
                <Bug className="w-3.5 h-3.5" /> Check Raw API response
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

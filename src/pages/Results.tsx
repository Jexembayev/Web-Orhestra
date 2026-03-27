import { useState, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchJobResults, ResultEntry } from '@/api/results'
import { Card, CardHeader } from '@/components/ui/Card'
import { LoadingState } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { Table } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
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
} from 'lucide-react'
import clsx from 'clsx'

const ALGO_COLORS = [
  '#3b82f6', '#22c55e', '#a855f7', '#f59e0b', '#06b6d4',
  '#ef4444', '#f97316', '#ec4899', '#84cc16', '#14b8a6',
]

type SortDir = 'asc' | 'desc'

function ResultsTable({ data }: { data: ResultEntry[] }) {
  const [sort, setSort] = useState<{ key: keyof ResultEntry; dir: SortDir }>({
    key: 'fopt',
    dir: 'asc',
  })
  const [filter, setFilter] = useState('')

  const filtered = useMemo(() => {
    const q = filter.toLowerCase()
    return data.filter(
      (r) =>
        !q ||
        r.algorithm?.toLowerCase().includes(q) ||
        r.assignedTo?.toLowerCase().includes(q) ||
        r.taskId?.toLowerCase().includes(q)
    )
  }, [data, filter])

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const av = a[sort.key]
      const bv = b[sort.key]
      if (av == null) return 1
      if (bv == null) return -1
      const cmp = av < bv ? -1 : av > bv ? 1 : 0
      return sort.dir === 'asc' ? cmp : -cmp
    })
  }, [filtered, sort])

  const toggleSort = (key: keyof ResultEntry) => {
    setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))
  }

  const SortIcon = ({ col }: { col: keyof ResultEntry }) =>
    sort.key === col ? (
      sort.dir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
    ) : null

  const columns = [
    {
      key: 'taskId',
      header: 'Task ID',
      render: (r: ResultEntry) => (
        <span className="font-mono text-xs text-gray-500">{r.taskId ?? '—'}</span>
      ),
    },
    {
      key: 'algorithm',
      header: 'Algorithm',
      render: (r: ResultEntry) => (
        r.algorithm ? <Badge variant="blue">{r.algorithm}</Badge> : <span className="text-gray-600">—</span>
      ),
    },
    {
      key: 'iterations',
      header: 'Iterations',
      render: (r: ResultEntry) => (
        <span className="text-gray-300 font-mono">{r.iterations ?? '—'}</span>
      ),
    },
    {
      key: 'runtime',
      header: 'Runtime (ms)',
      render: (r: ResultEntry) => (
        <span className="text-gray-300 font-mono">
          {r.runtime != null ? r.runtime.toLocaleString() : '—'}
        </span>
      ),
    },
    {
      key: 'fopt',
      header: 'fopt',
      render: (r: ResultEntry) => (
        <span className="text-cyan-400 font-mono font-medium">
          {r.fopt != null ? r.fopt.toFixed(6) : '—'}
        </span>
      ),
    },
    {
      key: 'assignedTo',
      header: 'Assigned To',
      render: (r: ResultEntry) => (
        <span className="font-mono text-xs text-gray-500">{r.assignedTo ?? '—'}</span>
      ),
    },
  ]

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter results..."
            className="w-full bg-surface-2 border border-border rounded-lg pl-8 pr-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:border-blue-500/50 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1">
          {(['algorithm', 'iterations', 'runtime', 'fopt'] as const).map((col) => (
            <button
              key={col}
              onClick={() => toggleSort(col)}
              className={clsx(
                'flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border transition-colors',
                sort.key === col
                  ? 'bg-blue-500/10 border-blue-500/30 text-blue-400'
                  : 'border-border text-gray-500 hover:text-gray-300'
              )}
            >
              {col}
              <SortIcon col={col} />
            </button>
          ))}
        </div>
      </div>

      <Card padding="none">
        <Table
          columns={columns}
          data={sorted}
          keyField="taskId"
          emptyMessage="No results match your filter"
        />
      </Card>

      <p className="text-xs text-gray-600">
        Showing {sorted.length} of {data.length} results
      </p>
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

export function ResultsPage() {
  const { jobId: paramJobId } = useParams<{ jobId: string }>()
  const [jobIdInput, setJobIdInput] = useState(paramJobId ?? '')
  const [activeJobId, setActiveJobId] = useState(paramJobId ?? '')
  const [tab, setTab] = useState<'chart' | 'table'>('chart')
  const addJob = useJobHistoryStore((s) => s.addJob)

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['results', activeJobId],
    queryFn: () => fetchJobResults(activeJobId),
    enabled: !!activeJobId,
    retry: 1,
  })

  const handleFetch = () => {
    const trimmed = jobIdInput.trim()
    if (trimmed) {
      setActiveJobId(trimmed)
      addJob(trimmed)
    }
  }

  const results = data ?? []

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        {paramJobId && (
          <Link
            to={`/jobs/${paramJobId}`}
            className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-surface-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
        )}
        <div>
          <h2 className="text-lg font-semibold text-gray-100">Results</h2>
          <p className="text-sm text-gray-500 mt-0.5">Analyze optimization results</p>
        </div>
      </div>

      <div className="flex gap-2">
        <input
          value={jobIdInput}
          onChange={(e) => setJobIdInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleFetch()}
          placeholder="Enter Job ID..."
          className="flex-1 bg-surface-1 border border-border rounded-xl px-4 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:border-blue-500/50 focus:outline-none font-mono"
        />
        <button
          onClick={handleFetch}
          disabled={!jobIdInput.trim()}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm font-medium rounded-xl transition-colors"
        >
          Fetch Results
        </button>
      </div>

      {isLoading && <LoadingState label="Loading results..." />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}

      {!isLoading && !isError && results.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-400">
                <span className="text-blue-400 font-semibold">{results.length}</span> results
              </span>
              {activeJobId && (
                <span className="text-xs text-gray-600 font-mono">{activeJobId}</span>
              )}
            </div>
            <div className="flex border border-border rounded-lg overflow-hidden">
              {(['chart', 'table'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={clsx(
                    'flex items-center gap-1.5 px-3 py-2 text-xs transition-colors',
                    tab === t
                      ? 'bg-blue-500/20 text-blue-400'
                      : 'text-gray-500 hover:text-gray-300 hover:bg-surface-2'
                  )}
                >
                  {t === 'chart' ? <BarChart3 className="w-3.5 h-3.5" /> : <Table2 className="w-3.5 h-3.5" />}
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {tab === 'chart' && (
            <Card>
              <CardHeader
                title="Scatter: Iterations vs fopt"
                subtitle="Color-coded by algorithm"
                icon={<BarChart3 className="w-4 h-4" />}
              />
              <ScatterPlot data={results} />
            </Card>
          )}

          {tab === 'table' && <ResultsTable data={results} />}
        </div>
      )}

      {!isLoading && !isError && activeJobId && results.length === 0 && (
        <div className="text-center py-16 text-gray-500 text-sm">
          No results found for this job
        </div>
      )}
    </div>
  )
}

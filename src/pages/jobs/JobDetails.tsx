import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { fetchJobStatus } from '@/api/jobs'
import { Card, CardHeader } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { LoadingState } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  XCircle,
  Clock,
  PlayCircle,
  Hash,
} from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'

function formatTs(ts: string | number | undefined): string {
  if (!ts) return '—'
  try {
    const d = typeof ts === 'string' ? new Date(ts) : new Date(Number(ts) > 1e10 ? Number(ts) : Number(ts) * 1000)
    return format(d, 'yyyy-MM-dd HH:mm:ss')
  } catch {
    return String(ts)
  }
}

function statusBadge(status: string) {
  switch (status?.toUpperCase()) {
    case 'COMPLETED':
      return <Badge variant="green" dot><CheckCircle2 className="w-3 h-3" />{status}</Badge>
    case 'RUNNING':
      return <Badge variant="blue" dot><PlayCircle className="w-3 h-3" />{status}</Badge>
    case 'PENDING':
      return <Badge variant="yellow" dot><Clock className="w-3 h-3" />{status}</Badge>
    case 'FAILED':
      return <Badge variant="red"><XCircle className="w-3 h-3" />{status}</Badge>
    default:
      return <Badge variant="gray">{status}</Badge>
  }
}

export function JobDetailsPage() {
  const { jobId } = useParams<{ jobId: string }>()

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['job', jobId],
    queryFn: () => fetchJobStatus(jobId!),
    refetchInterval: (query) => {
      const status = query.state.data?.status?.toUpperCase()
      return status === 'RUNNING' || status === 'PENDING' ? 3000 : false
    },
    enabled: !!jobId,
  })

  const progress = data?.totalTasks && data.totalTasks > 0
    ? (data.completedTasks ?? 0) / data.totalTasks
    : 0

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link
          to="/jobs"
          className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-surface-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h2 className="text-lg font-semibold text-gray-100">Job Details</h2>
          <p className="text-sm text-gray-500 font-mono">{jobId}</p>
        </div>
      </div>

      {isLoading && <LoadingState label="Loading job status..." />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}

      {data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <InfoCard label="Status" value={statusBadge(data.status)} />
            <InfoCard
              label="Progress"
              value={
                <span className="text-blue-400 font-semibold">
                  {data.completedTasks ?? 0} / {data.totalTasks ?? '?'}
                </span>
              }
            />
            <InfoCard
              label="Failed Tasks"
              value={
                <span className={data.failedTasks ? 'text-red-400' : 'text-gray-400'}>
                  {data.failedTasks ?? 0}
                </span>
              }
            />
            <InfoCard
              label="Created"
              value={
                <span className="text-xs text-gray-300 font-mono">{formatTs(data.createdAt)}</span>
              }
            />
          </div>

          {data.totalTasks != null && data.totalTasks > 0 && (
            <Card>
              <CardHeader title="Execution Progress" icon={<PlayCircle className="w-4 h-4" />} />
              <ProgressBar
                value={data.completedTasks ?? 0}
                max={data.totalTasks}
                showPercent
                label={`${data.completedTasks ?? 0} of ${data.totalTasks} tasks`}
                color={data.status === 'FAILED' ? 'red' : data.status === 'COMPLETED' ? 'green' : 'blue'}
              />
              {(data.startedAt || data.finishedAt) && (
                <div className="flex gap-6 mt-4 text-xs text-gray-500">
                  {data.startedAt && (
                    <span>Started: <span className="text-gray-300 font-mono">{formatTs(data.startedAt)}</span></span>
                  )}
                  {data.finishedAt && (
                    <span>Finished: <span className="text-gray-300 font-mono">{formatTs(data.finishedAt)}</span></span>
                  )}
                </div>
              )}
            </Card>
          )}

          {data.status?.toUpperCase() === 'COMPLETED' && (
            <div className="flex">
              <Link
                to={`/results/${jobId}`}
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
              >
                <BarChart3 className="w-4 h-4" />
                Open Results
              </Link>
            </div>
          )}

          <Card>
            <CardHeader title="Raw Job Response" icon={<Hash className="w-4 h-4" />} />
            <pre className="font-mono text-xs text-gray-400 bg-surface-2 rounded-lg p-3 overflow-auto max-h-64 leading-5">
              {JSON.stringify(data, null, 2)}
            </pre>
          </Card>
        </div>
      )}
    </div>
  )
}

function InfoCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="bg-surface-1 border border-border rounded-xl p-4">
      <p className="text-xs text-gray-500 mb-2">{label}</p>
      <div className="text-sm">{value}</div>
    </div>
  )
}

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchJobStatus } from '@/api/jobs'
import { useJobHistoryStore, JobHistoryEntry } from '@/store/jobHistoryStore'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Plus, Trash2, ExternalLink, BarChart3, RefreshCw, History } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

function JobRow({ entry }: { entry: JobHistoryEntry }) {
  const navigate = useNavigate()
  const removeJob = useJobHistoryStore((s) => s.removeJob)

  const { data, isFetching } = useQuery({
    queryKey: ['job', entry.jobId],
    queryFn: () => fetchJobStatus(entry.jobId),
    refetchInterval: (query) => {
      const status = query.state.data?.status?.toUpperCase()
      return status === 'RUNNING' || status === 'PENDING' ? 5000 : false
    },
    retry: 1,
  })

  const statusVariant = () => {
    switch (data?.status?.toUpperCase()) {
      case 'COMPLETED': return 'green'
      case 'RUNNING': return 'blue'
      case 'PENDING': return 'yellow'
      case 'FAILED': return 'red'
      default: return 'gray'
    }
  }

  const progress = data?.totalTasks && data.totalTasks > 0
    ? (data.completedTasks ?? 0) / data.totalTasks
    : null

  return (
    <div
      className="flex items-center gap-4 px-4 py-3 border-b border-border/50 last:border-0 hover:bg-surface-2/50 transition-colors cursor-pointer"
      onClick={() => navigate(`/jobs/${entry.jobId}`)}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-blue-300 truncate">{entry.jobId}</span>
          {isFetching && <RefreshCw className="w-3 h-3 text-gray-600 animate-spin shrink-0" />}
        </div>
        <p className="text-[10px] text-gray-600 mt-0.5">
          Added {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
        </p>
      </div>

      <div className="flex items-center gap-3">
        {data ? (
          <>
            <Badge variant={statusVariant()}>{data.status}</Badge>
            {progress !== null && (
              <div className="flex items-center gap-2">
                <ProgressBar
                  value={data.completedTasks ?? 0}
                  max={data.totalTasks}
                  size="sm"
                  color={data.status === 'FAILED' ? 'red' : data.status === 'COMPLETED' ? 'green' : 'blue'}
                  className="w-24"
                />
                <span className="text-xs text-gray-500 w-12 text-right">
                  {data.completedTasks}/{data.totalTasks}
                </span>
              </div>
            )}
          </>
        ) : (
          <Badge variant="gray">Loading...</Badge>
        )}

        {data?.status?.toUpperCase() === 'COMPLETED' && (
          <Link
            to={`/results/${entry.jobId}`}
            onClick={(e) => e.stopPropagation()}
            className="p-1.5 rounded-lg text-gray-500 hover:text-blue-400 hover:bg-surface-3 transition-colors"
            title="View Results"
          >
            <BarChart3 className="w-3.5 h-3.5" />
          </Link>
        )}

        <button
          onClick={(e) => {
            e.stopPropagation()
            removeJob(entry.jobId)
          }}
          className="p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-colors"
          title="Remove from history"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}

export function JobsPage() {
  const jobs = useJobHistoryStore((s) => s.jobs)
  const clear = useJobHistoryStore((s) => s.clear)
  const [jobIdInput, setJobIdInput] = useState('')
  const addJob = useJobHistoryStore((s) => s.addJob)

  const handleAddManual = () => {
    const trimmed = jobIdInput.trim()
    if (trimmed) {
      addJob(trimmed)
      setJobIdInput('')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-100">Jobs</h2>
          <p className="text-sm text-gray-500 mt-0.5">{jobs.length} tracked job{jobs.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          {jobs.length > 0 && (
            <button
              onClick={clear}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 hover:text-red-400 border border-border hover:border-red-500/30 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear History
            </button>
          )}
          <Link
            to="/jobs/create"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Job
          </Link>
        </div>
      </div>

      <div className="flex gap-2">
        <input
          value={jobIdInput}
          onChange={(e) => setJobIdInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddManual()}
          placeholder="Track job by ID..."
          className="flex-1 bg-surface-1 border border-border rounded-xl px-4 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:border-blue-500/50 focus:outline-none font-mono"
        />
        <button
          onClick={handleAddManual}
          disabled={!jobIdInput.trim()}
          className="px-4 py-2.5 bg-surface-2 border border-border rounded-xl text-sm text-gray-300 hover:border-blue-500/40 disabled:opacity-40 transition-colors"
        >
          Track
        </button>
      </div>

      <Card padding="none">
        {jobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-2 flex items-center justify-center">
              <History className="w-5 h-5 text-gray-600" />
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-400">No jobs tracked yet</p>
              <p className="text-xs text-gray-600 mt-1">
                Create a new job or enter a job ID to track
              </p>
            </div>
            <Link
              to="/jobs/create"
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors mt-2"
            >
              <Plus className="w-4 h-4" />
              Create First Job
            </Link>
          </div>
        ) : (
          jobs.map((entry) => <JobRow key={entry.jobId} entry={entry} />)
        )}
      </Card>
    </div>
  )
}

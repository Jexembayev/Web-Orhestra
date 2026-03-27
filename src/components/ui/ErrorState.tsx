import { AlertTriangle, RefreshCw } from 'lucide-react'
import { ApiError } from '@/api/client'

interface ErrorStateProps {
  error: unknown
  onRetry?: () => void
  label?: string
}

function getErrorMessage(error: unknown): string {
  if (!error) return 'An unknown error occurred'
  if (typeof error === 'string') return error
  const e = error as ApiError
  if (e.message) return e.message
  return JSON.stringify(error)
}

export function ErrorState({ error, onRetry, label }: ErrorStateProps) {
  const message = getErrorMessage(error)

  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4">
      <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
        <AlertTriangle className="w-5 h-5 text-red-400" />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-gray-200">{label || 'Failed to load data'}</p>
        <p className="text-xs text-gray-500 mt-1 max-w-md font-mono">{message}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="flex items-center gap-2 px-3 py-1.5 text-xs bg-surface-2 border border-border rounded-lg text-gray-300 hover:border-blue-500/50 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  )
}

export function InlineError({ error }: { error: unknown }) {
  const message = getErrorMessage(error)
  return (
    <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
      <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
      <div>
        <p className="text-xs text-red-300 font-medium">Error</p>
        <p className="text-xs text-red-400/80 font-mono mt-0.5 break-all">{message}</p>
      </div>
    </div>
  )
}

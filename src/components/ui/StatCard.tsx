import clsx from 'clsx'

interface StatCardProps {
  label: string
  value: string | number | null | undefined
  icon?: React.ReactNode
  trend?: 'up' | 'down' | 'neutral'
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'cyan' | 'gray'
  className?: string
  loading?: boolean
}

const colorMap = {
  blue: 'text-blue-400 bg-blue-500/10',
  green: 'text-green-400 bg-green-500/10',
  yellow: 'text-yellow-400 bg-yellow-500/10',
  red: 'text-red-400 bg-red-500/10',
  purple: 'text-purple-400 bg-purple-500/10',
  cyan: 'text-cyan-400 bg-cyan-500/10',
  gray: 'text-gray-400 bg-gray-500/10',
}

export function StatCard({ label, value, icon, color = 'blue', className, loading }: StatCardProps) {
  return (
    <div
      className={clsx(
        'bg-surface-1 border border-border rounded-xl p-4 flex items-center gap-4',
        className
      )}
    >
      {icon && (
        <div className={clsx('w-10 h-10 rounded-lg flex items-center justify-center shrink-0', colorMap[color])}>
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
        {loading ? (
          <div className="mt-1 h-6 w-16 bg-surface-3 rounded animate-pulse" />
        ) : (
          <p className="text-xl font-semibold text-gray-100 mt-0.5 truncate">
            {value ?? '—'}
          </p>
        )}
      </div>
    </div>
  )
}

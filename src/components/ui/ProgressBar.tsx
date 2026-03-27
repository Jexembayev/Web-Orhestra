import clsx from 'clsx'

interface ProgressBarProps {
  value: number
  max?: number
  label?: string
  showPercent?: boolean
  size?: 'sm' | 'md'
  color?: 'blue' | 'green' | 'yellow' | 'red'
  className?: string
}

const colorClasses = {
  blue: 'bg-blue-500',
  green: 'bg-green-500',
  yellow: 'bg-yellow-500',
  red: 'bg-red-500',
}

export function ProgressBar({
  value,
  max = 100,
  label,
  showPercent,
  size = 'md',
  color = 'blue',
  className,
}: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0

  return (
    <div className={clsx('w-full', className)}>
      {(label || showPercent) && (
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          {label && <span>{label}</span>}
          {showPercent && <span>{pct}%</span>}
        </div>
      )}
      <div
        className={clsx(
          'w-full bg-surface-3 rounded-full overflow-hidden',
          size === 'sm' ? 'h-1' : 'h-2'
        )}
      >
        <div
          className={clsx(
            'h-full rounded-full transition-all duration-500',
            colorClasses[color],
            pct > 90 ? 'opacity-100' : 'opacity-90'
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

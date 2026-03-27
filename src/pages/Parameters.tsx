import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchParameterSchema, ParameterGroup, ParameterDefinition } from '@/api/parameters'
import { Card, CardHeader } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { LoadingState } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { JsonViewer } from '@/components/ui/JsonViewer'
import { Sliders, ChevronDown, ChevronRight, Code2, LayoutList } from 'lucide-react'
import clsx from 'clsx'

const typeVariant: Record<string, 'blue' | 'green' | 'yellow' | 'purple' | 'gray'> = {
  CONSTANT: 'gray',
  INT_RANGE: 'blue',
  FLOAT_RANGE: 'cyan' as 'blue',
  ENUM_LIST: 'purple',
}

function ParamRow({ param }: { param: ParameterDefinition }) {
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-border/40 last:border-0">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-200 font-medium">{param.name}</span>
          <Badge variant={typeVariant[param.type] ?? 'gray'}>{param.type}</Badge>
        </div>
        {param.description && (
          <p className="text-xs text-gray-600 mt-0.5">{param.description}</p>
        )}
      </div>
      <div className="text-right shrink-0">
        {param.type === 'CONSTANT' && param.value != null && (
          <span className="font-mono text-xs text-cyan-400">{String(param.value)}</span>
        )}
        {(param.type === 'INT_RANGE' || param.type === 'FLOAT_RANGE') && (
          <span className="font-mono text-xs text-green-400">
            [{param.min} → {param.max}] step {param.step}
          </span>
        )}
        {param.type === 'ENUM_LIST' && param.values && (
          <span className="font-mono text-xs text-purple-400">
            [{(param.values as unknown[]).map(String).join(', ')}]
          </span>
        )}
      </div>
    </div>
  )
}

function GroupSection({ group }: { group: ParameterGroup }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-surface-2 hover:bg-surface-3 transition-colors"
      >
        <div className="flex items-center gap-2">
          {open ? (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronRight className="w-4 h-4 text-gray-500" />
          )}
          <span className="text-sm font-semibold text-gray-100">{group.groupName}</span>
          <Badge variant="blue">{group.parameters.length}</Badge>
        </div>
      </button>
      {open && (
        <div className="px-4 bg-surface-1">
          {group.parameters.map((p) => (
            <ParamRow key={p.name} param={p} />
          ))}
        </div>
      )}
    </div>
  )
}

export function ParametersPage() {
  const [viewMode, setViewMode] = useState<'structured' | 'json'>('structured')
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['parameter-schema'],
    queryFn: fetchParameterSchema,
    staleTime: 60_000,
  })

  const groups: ParameterGroup[] = Array.isArray(data) ? data : []
  const totalParams = groups.reduce((acc, g) => acc + g.parameters.length, 0)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-100">Parameter Schema</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {groups.length > 0
              ? `${groups.length} groups · ${totalParams} parameters`
              : 'API contract debug view'}
          </p>
        </div>
        <div className="flex border border-border rounded-lg overflow-hidden">
          {(['structured', 'json'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-2 text-xs transition-colors',
                viewMode === mode
                  ? 'bg-blue-500/20 text-blue-400'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-surface-2'
              )}
            >
              {mode === 'structured' ? (
                <LayoutList className="w-3.5 h-3.5" />
              ) : (
                <Code2 className="w-3.5 h-3.5" />
              )}
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {isLoading && <LoadingState label="Loading parameter schema..." />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}

      {!isLoading && !isError && data && (
        <>
          {viewMode === 'structured' && groups.length > 0 ? (
            <div className="space-y-3">
              {groups.map((group) => (
                <GroupSection key={group.groupName} group={group} />
              ))}
            </div>
          ) : viewMode === 'structured' ? (
            <Card>
              <p className="text-sm text-gray-500 text-center py-8">
                Schema is not in expected group format — use JSON view
              </p>
            </Card>
          ) : null}

          {viewMode === 'json' && <JsonViewer data={data} />}
        </>
      )}
    </div>
  )
}

import { useState } from 'react'
import { ChevronDown, ChevronRight, Copy, Check } from 'lucide-react'
import clsx from 'clsx'

interface JsonViewerProps {
  data: unknown
  defaultExpanded?: boolean
  className?: string
}

function JsonNode({ data, depth = 0 }: { data: unknown; depth?: number }) {
  const [collapsed, setCollapsed] = useState(depth > 1)

  if (data === null) return <span className="text-gray-500">null</span>
  if (data === undefined) return <span className="text-gray-500">undefined</span>
  if (typeof data === 'boolean') return <span className="text-purple-400">{String(data)}</span>
  if (typeof data === 'number') return <span className="text-cyan-400">{data}</span>
  if (typeof data === 'string') return <span className="text-green-400">"{data}"</span>

  if (Array.isArray(data)) {
    if (data.length === 0) return <span className="text-gray-400">[]</span>
    return (
      <span>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="inline-flex items-center text-yellow-400 hover:text-yellow-300"
        >
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          <span className="text-gray-400">[{data.length}]</span>
        </button>
        {!collapsed && (
          <div className="ml-4 border-l border-gray-700 pl-2">
            {data.map((item, i) => (
              <div key={i} className="flex gap-1">
                <span className="text-gray-600 text-xs">{i}:</span>
                <JsonNode data={item} depth={depth + 1} />
              </div>
            ))}
          </div>
        )}
      </span>
    )
  }

  if (typeof data === 'object') {
    const keys = Object.keys(data as Record<string, unknown>)
    if (keys.length === 0) return <span className="text-gray-400">{'{}'}</span>
    return (
      <span>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="inline-flex items-center text-yellow-400 hover:text-yellow-300"
        >
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          <span className="text-gray-400">{'{' + keys.length + '}'}</span>
        </button>
        {!collapsed && (
          <div className="ml-4 border-l border-gray-700 pl-2">
            {keys.map((key) => (
              <div key={key} className="flex gap-1">
                <span className="text-blue-300">"{key}"</span>
                <span className="text-gray-500">:</span>
                <JsonNode data={(data as Record<string, unknown>)[key]} depth={depth + 1} />
              </div>
            ))}
          </div>
        )}
      </span>
    )
  }

  return <span className="text-gray-300">{String(data)}</span>
}

export function JsonViewer({ data, className }: JsonViewerProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={clsx('relative group', className)}>
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 p-1.5 rounded bg-surface-3 opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-gray-200"
        title="Copy JSON"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
      <div className="bg-surface-2 rounded-xl p-4 font-mono text-xs leading-6 overflow-auto">
        <JsonNode data={data} depth={0} />
      </div>
    </div>
  )
}

export function RawJson({ data, className }: { data: unknown; className?: string }) {
  const [copied, setCopied] = useState(false)
  const json = JSON.stringify(data, null, 2)

  return (
    <div className={clsx('relative group', className)}>
      <button
        onClick={() => { navigator.clipboard.writeText(json); setCopied(true); setTimeout(() => setCopied(false), 2000) }}
        className="absolute top-2 right-2 p-1.5 rounded bg-surface-3 opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-gray-200"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
      <pre className="bg-surface-2 rounded-xl p-4 font-mono text-xs leading-6 overflow-auto text-gray-300 whitespace-pre-wrap">
        {json}
      </pre>
    </div>
  )
}

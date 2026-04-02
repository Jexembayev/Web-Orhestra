import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  fetchAdminConfig,
  uploadAdminConfigFile,
  createSpots,
  fetchSpotProvisionStatus,
} from '@/api/admin'
import { Card, CardHeader } from '@/components/ui/Card'
import { InlineError } from '@/components/ui/ErrorState'
import { LoadingState, Spinner } from '@/components/ui/Spinner'
import { JsonViewer } from '@/components/ui/JsonViewer'
import { Badge } from '@/components/ui/Badge'
import { ConfigPreview } from '@/components/ui/ConfigPreview'
import { getAdminToken } from '@/store/authStore'
import {
  Settings,
  Server,
  Upload,
  Send,
  Plus,
  RefreshCw,
  Link as LinkIcon,
  CheckCircle2,
  Eye,
  EyeOff,
  X,
  FileText,
  LayoutGrid,
  Code2,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import clsx from 'clsx'

// ── Auth tester ───────────────────────────────────────────────────────────────
const HEADER_VARIANTS = ['ORHESTRA_ADMIN_KEY', 'X-Orhestra-Admin-Key', 'X-Admin-Key', 'Authorization']

function AuthTester() {
  const [open, setOpen]       = useState(false)
  const [running, setRunning] = useState(false)
  const [results, setResults] = useState<{ header: string; status: number | string; ok: boolean; body: unknown }[]>([])

  const token = getAdminToken()

  const run = async () => {
    if (!token) return
    setRunning(true)
    setResults([])
    const out: typeof results = []
    for (const h of HEADER_VARIANTS) {
      try {
        const res = await axios.get('/api/v1/admin/config', {
          headers: { [h]: token },
          timeout: 6000,
        })
        out.push({ header: h, status: res.status, ok: true, body: res.data })
      } catch (e: unknown) {
        const ae = e as { response?: { status: number; data: unknown } }
        out.push({ header: h, status: ae.response?.status ?? 'ERR', ok: false, body: ae.response?.data })
      }
      setResults([...out])
    }
    setRunning(false)
  }

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-2 px-4 py-3 bg-surface-2 hover:bg-surface-3 transition-colors text-left">
        {open ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
        <ShieldCheck className="w-4 h-4 text-yellow-500" />
        <span className="text-sm font-medium text-gray-300">Auth Diagnostics</span>
        <span className="text-xs text-gray-600 ml-1">— find the right header name</span>
      </button>
      {open && (
        <div className="px-4 py-4 bg-surface-1 space-y-3">
          <div className="flex items-center gap-3 px-3 py-2 bg-surface-2 rounded-lg text-xs">
            <span className="text-gray-500">Token:</span>
            <span className={clsx('font-mono', token ? 'text-green-400' : 'text-red-400')}>
              {token ? `${token.slice(0, 6)}…${token.slice(-4)}` : '❌ not found — login first'}
            </span>
          </div>
          <button onClick={run} disabled={running || !token}
            className="flex items-center gap-2 px-4 py-2 bg-yellow-500/10 border border-yellow-500/30 hover:bg-yellow-500/20 text-yellow-400 text-sm font-medium rounded-xl transition-colors disabled:opacity-50">
            <ShieldCheck className={clsx('w-4 h-4', running && 'animate-pulse')} />
            {running ? 'Testing…' : 'Test all header variants on GET /api/v1/admin/config'}
          </button>
          <div className="space-y-2">
            {results.map((r) => (
              <div key={r.header} className={clsx('flex items-center gap-3 px-3 py-2 rounded-lg border text-xs',
                r.ok ? 'bg-green-500/10 border-green-500/20' : 'bg-surface-2 border-border')}>
                <span className={clsx('font-bold w-8 tabular-nums', r.ok ? 'text-green-400' : 'text-gray-500')}>{r.status}</span>
                <span className={clsx('font-mono flex-1', r.ok ? 'text-green-300' : 'text-gray-500')}>{r.header}</span>
                {r.ok && <span className="text-green-400 font-semibold">✓ USE THIS</span>}
              </div>
            ))}
          </div>
          {results.some(r => r.ok) && (
            <p className="text-xs text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2">
              Found working header! Update it in the app by re-logging in — or tell the developer which one works.
            </p>
          )}
          {results.length === HEADER_VARIANTS.length && !results.some(r => r.ok) && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              All headers rejected. Token may be wrong or expired — try logging out and back in.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function maskSecrets(text: string): string {
  return text.replace(
    /((?:password|secret|token|oauth_token)\s*=\s*)(.+)/gi,
    (_, prefix, val) => `${prefix}${'*'.repeat(Math.min(val.length, 20))}`
  )
}

// ── Step 1: pick file, preview, edit, apply ───────────────────────────────────
function ConfigUploadPanel({ onApplied }: { onApplied: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [pendingText, setPendingText] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'visual' | 'raw'>('visual')

  const uploadMutation = useMutation({
    mutationFn: (text: string) => {
      const blob = new Blob([text], { type: 'text/plain' })
      const file = new File([blob], fileName ?? 'config.ini', { type: 'text/plain' })
      return uploadAdminConfigFile(file)
    },
    onSuccess: () => {
      setPendingText(null)
      setFileName(null)
      onApplied()
    },
  })

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    setFileName(file.name)
    setPendingText(text)
    uploadMutation.reset()
    e.target.value = ''
  }

  const handleCancel = () => {
    setPendingText(null)
    setFileName(null)
    uploadMutation.reset()
  }

  return (
    <div className="space-y-4">
      {/* ── Drop zone (no file selected) ── */}
      {pendingText === null && (
        <>
          <input
            ref={fileRef}
            type="file"
            accept=".ini,.json,.yaml,.yml,.toml,.conf,.cfg,.txt"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            className={clsx(
              'group flex flex-col items-center justify-center gap-3 w-full py-10',
              'bg-surface-2 border-2 border-dashed border-border rounded-2xl',
              'hover:border-blue-500/60 hover:bg-blue-500/5 transition-all'
            )}
          >
            <div className="w-12 h-12 rounded-xl bg-surface-3 group-hover:bg-blue-500/10 border border-border group-hover:border-blue-500/30 flex items-center justify-center transition-all">
              <Upload className="w-5 h-5 text-gray-500 group-hover:text-blue-400 transition-colors" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-400 group-hover:text-gray-200 transition-colors">
                Choose config file
              </p>
              <p className="text-xs text-gray-600 mt-0.5">.ini · .json · .yaml · .toml</p>
            </div>
          </button>
        </>
      )}

      {/* ── File loaded ── */}
      {pendingText !== null && (
        <div className="space-y-4">
          {/* Header row */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="text-sm font-semibold text-gray-100">{fileName}</span>
              <Badge variant="yellow">not applied yet</Badge>
            </div>
            <div className="flex items-center gap-2">
              {/* Visual / Raw toggle */}
              <div className="flex border border-border rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('visual')}
                  className={clsx(
                    'flex items-center gap-1.5 px-2.5 py-1.5 text-xs transition-colors',
                    viewMode === 'visual'
                      ? 'bg-blue-500/20 text-blue-400'
                      : 'text-gray-500 hover:text-gray-300 hover:bg-surface-2'
                  )}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Visual
                </button>
                <button
                  onClick={() => setViewMode('raw')}
                  className={clsx(
                    'flex items-center gap-1.5 px-2.5 py-1.5 text-xs transition-colors',
                    viewMode === 'raw'
                      ? 'bg-blue-500/20 text-blue-400'
                      : 'text-gray-500 hover:text-gray-300 hover:bg-surface-2'
                  )}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Raw
                </button>
              </div>

              <button
                onClick={handleCancel}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-500 hover:text-red-400 border border-border hover:border-red-500/30 rounded-lg transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                Discard
              </button>
            </div>
          </div>

          {/* Visual preview */}
          {viewMode === 'visual' && (
            <ConfigPreview text={pendingText} />
          )}

          {/* Raw / editable view */}
          {viewMode === 'raw' && (
            <div className="space-y-2">
              <textarea
                value={pendingText}
                onChange={(e) => setPendingText(e.target.value)}
                rows={Math.min(32, (pendingText.match(/\n/g)?.length ?? 0) + 3)}
                spellCheck={false}
                className="w-full bg-surface-2 border border-border rounded-xl p-4 font-mono text-xs text-gray-300 focus:border-blue-500/50 focus:outline-none resize-y leading-5"
              />
              <p className="text-[10px] text-gray-600">
                Edits here are reflected in what gets sent to the coordinator
              </p>
            </div>
          )}

          {uploadMutation.error && <InlineError error={uploadMutation.error} />}
          {uploadMutation.isSuccess && (
            <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/20 rounded-xl text-green-400 text-sm">
              <CheckCircle2 className="w-4 h-4" />
              Config applied successfully
            </div>
          )}

          {/* Apply button */}
          <div className="flex items-center gap-4 pt-1">
            <button
              onClick={() => uploadMutation.mutate(pendingText)}
              disabled={uploadMutation.isPending || uploadMutation.isSuccess}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              {uploadMutation.isPending ? (
                <><Spinner size="xs" />Sending to coordinator...</>
              ) : (
                <><Send className="w-4 h-4" />Apply Config</>
              )}
            </button>
            <p className="text-xs text-gray-600">
              POSTs to <span className="font-mono text-gray-500">/api/v1/admin/config</span>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Active config viewer ───────────────────────────────────────────────────────
function ActiveConfigViewer() {
  const [showSecrets, setShowSecrets] = useState(false)

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-config'],
    queryFn: fetchAdminConfig,
    retry: 1,
  })

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Active config on coordinator</p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSecrets(!showSecrets)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-500 hover:text-gray-300 border border-border rounded-lg transition-colors"
          >
            {showSecrets ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showSecrets ? 'Hide' : 'Show'} secrets
          </button>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-500 hover:text-gray-300 border border-border rounded-lg transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reload
          </button>
        </div>
      </div>

      {isLoading && <LoadingState label="Loading active config..." />}
      {isError && <InlineError error={error} />}
      {data && (
        <JsonViewer
          data={
            showSecrets
              ? data
              : maskJsonSecrets(data as Record<string, unknown>)
          }
        />
      )}
    </div>
  )
}

function maskJsonSecrets(obj: Record<string, unknown>): Record<string, unknown> {
  const SECRET_KEYS = ['password', 'secret', 'token', 'key', 'credential', 'oauth']
  const result: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) {
    const isSecret = SECRET_KEYS.some((s) => k.toLowerCase().includes(s))
    if (isSecret && typeof v === 'string') {
      result[k] = '*'.repeat(Math.min(v.length, 20))
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      result[k] = maskJsonSecrets(v as Record<string, unknown>)
    } else {
      result[k] = v
    }
  }
  return result
}

function ConfigSection() {
  const qc = useQueryClient()

  return (
    <Card>
      <CardHeader title="Configuration" icon={<Settings className="w-4 h-4" />} />

      {/* Step 1+2: upload → preview → apply */}
      <div className="mb-6">
        <p className="text-xs text-gray-500 mb-3">
          Upload a new config file — preview and edit before sending to the coordinator.
        </p>
        <ConfigUploadPanel onApplied={() => qc.invalidateQueries({ queryKey: ['admin-config'] })} />
      </div>

      <AuthTester />

      {/* Divider */}
      <div className="border-t border-border my-5" />

      {/* Current active config */}
      <ActiveConfigViewer />
    </Card>
  )
}

function ProvisioningSection() {
  const [count, setCount] = useState(1)
  const [polling, setPolling] = useState(false)

  const createMutation = useMutation({
    mutationFn: () => createSpots(count),
    onSuccess: () => setPolling(true),
  })

  const { data: statusData, isFetching } = useQuery({
    queryKey: ['spot-provision-status'],
    queryFn: fetchSpotProvisionStatus,
    enabled: polling,
    refetchInterval: polling ? 3000 : false,
    retry: 1,
  })

  return (
    <Card>
      <CardHeader title="SPOT Provisioning" icon={<Server className="w-4 h-4" />} />
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div>
            <label className="text-xs text-gray-500 block mb-1.5">Number of SPOTs</label>
            <div className="flex items-center border border-border rounded-xl overflow-hidden">
              <button
                onClick={() => setCount(Math.max(1, count - 1))}
                className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-gray-200 hover:bg-surface-2 transition-colors text-lg font-medium"
              >
                −
              </button>
              <span className="w-12 text-center font-mono text-gray-200 text-sm">{count}</span>
              <button
                onClick={() => setCount(count + 1)}
                className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-gray-200 hover:bg-surface-2 transition-colors text-lg font-medium"
              >
                +
              </button>
            </div>
          </div>
          <div className="mt-5">
            <button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-colors"
            >
              {createMutation.isPending ? (
                <><Spinner size="xs" />Creating...</>
              ) : (
                <><Plus className="w-4 h-4" />Create {count} SPOT{count > 1 ? 's' : ''}</>
              )}
            </button>
          </div>
        </div>

        {createMutation.error && <InlineError error={createMutation.error} />}

        {polling && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-gray-400">
              {isFetching && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>Provisioning status</span>
            </div>
            {statusData && (
              <div className="bg-surface-2 rounded-xl p-3 font-mono text-xs text-gray-300 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">Status:</span>
                  <Badge variant={statusData.status === 'completed' ? 'green' : 'blue'} dot>
                    {statusData.status}
                  </Badge>
                </div>
                {statusData.created != null && (
                  <p>
                    <span className="text-gray-500">Created:</span>{' '}
                    <span className="text-green-400">{statusData.created}</span>/{statusData.total}
                  </p>
                )}
                {statusData.message && (
                  <p className="text-yellow-400">{statusData.message}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}

function BaseUrlSection() {
  const isDev = import.meta.env.DEV
  const apiTarget = import.meta.env.VITE_API_TARGET as string | undefined

  return (
    <Card>
      <CardHeader
        title="Coordinator Connection"
        icon={<LinkIcon className="w-4 h-4" />}
        subtitle={isDev ? 'Routed via Vite proxy (no CORS)' : 'Direct connection'}
      />
      <div className="space-y-3">
        {isDev ? (
          <>
            <div className="flex items-center gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <div className="text-xs text-blue-300">
                Dev mode: all <span className="font-mono">/api</span> requests are proxied to avoid CORS.
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Current proxy target (.env.local)</p>
              <p className="font-mono text-sm text-cyan-400 bg-surface-2 rounded-lg px-3 py-2">
                {apiTarget || 'http://localhost:8080'}
              </p>
            </div>
            <p className="text-xs text-gray-600">
              To change: edit <span className="font-mono text-gray-400">.env.local</span> → <span className="font-mono text-gray-400">VITE_API_TARGET=http://...</span> and restart the dev server.
            </p>
          </>
        ) : (
          <div>
            <p className="text-xs text-gray-500 mb-1.5">Coordinator URL</p>
            <p className="font-mono text-sm text-cyan-400 bg-surface-2 rounded-lg px-3 py-2">
              {import.meta.env.VITE_API_TARGET || 'Configured via environment'}
            </p>
          </div>
        )}
      </div>
    </Card>
  )
}

export function AdminPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h2 className="text-lg font-semibold text-gray-100">Admin Panel</h2>
        <p className="text-sm text-gray-500 mt-0.5">System configuration and infrastructure management</p>
      </div>

      <BaseUrlSection />
      <ConfigSection />
      <ProvisioningSection />
    </div>
  )
}

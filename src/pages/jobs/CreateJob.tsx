import { useState, useRef, useCallback } from 'react'
import { useMutation } from '@tanstack/react-query'
import { createJob } from '@/api/jobs'
import { useJobHistoryStore } from '@/store/jobHistoryStore'
import { Card, CardHeader } from '@/components/ui/Card'
import { InlineError } from '@/components/ui/ErrorState'
import { Spinner } from '@/components/ui/Spinner'
import { Badge } from '@/components/ui/Badge'
import {
  Upload, Send, CheckCircle2, Package, Calculator,
  ChevronDown, ChevronRight, FileJson, X, Repeat,
  Hash, List, Sliders,
} from 'lucide-react'
import clsx from 'clsx'
import { useNavigate } from 'react-router-dom'

// ── Types ─────────────────────────────────────────────────────────────────────

interface EnumParam  { type: 'ENUM_LIST';  values: (string | number)[]; _selected: (string | number)[] }
interface RangeParam { type: 'INT_RANGE' | 'FLOAT_RANGE'; min: number; max: number; step: number }
interface ConstParam { type: 'CONSTANT'; value: unknown }

type ParamState = EnumParam | RangeParam | ConstParam

interface GroupState {
  groupId: string
  params: Record<string, ParamState>
}

interface JobConfig {
  artifactBucket: string
  artifactKey: string
  artifactEndpoint: string
  mainClass: string
  parameters: GroupState[]
}

// ── Combinations math ─────────────────────────────────────────────────────────

function countParam(p: ParamState): number {
  if (p.type === 'ENUM_LIST') return Math.max(1, p._selected.length)
  if (p.type === 'INT_RANGE' || p.type === 'FLOAT_RANGE') {
    if (p.step <= 0 || p.max < p.min) return 1
    return Math.floor((p.max - p.min) / p.step) + 1
  }
  return 1
}

function totalCombinations(groups: GroupState[]): number {
  let total = 1
  for (const g of groups)
    for (const p of Object.values(g.params))
      total *= countParam(p)
  return total
}

// ── Parse incoming JSON into editable state ───────────────────────────────────

function parseJobConfig(raw: Record<string, unknown>): JobConfig {
  const parseParam = (def: Record<string, unknown>): ParamState => {
    const type = String(def.type ?? 'CONSTANT')
    if (type === 'ENUM_LIST') {
      const vals = (def.values as (string | number)[]) ?? []
      return { type: 'ENUM_LIST', values: vals, _selected: [...vals] }
    }
    if (type === 'INT_RANGE' || type === 'FLOAT_RANGE') {
      return {
        type: type as 'INT_RANGE' | 'FLOAT_RANGE',
        min:  Number(def.min  ?? 0),
        max:  Number(def.max  ?? 0),
        step: Number(def.step ?? 1),
      }
    }
    return { type: 'CONSTANT', value: def.value }
  }

  const rawGroups = (raw.parameters as Record<string, unknown>[]) ?? []
  const parameters: GroupState[] = rawGroups.map((g) => ({
    groupId: String(g.groupId ?? ''),
    params: Object.fromEntries(
      Object.entries((g.params as Record<string, Record<string, unknown>>) ?? {}).map(
        ([k, v]) => [k, parseParam(v)]
      )
    ),
  }))

  return {
    artifactBucket:   String(raw.artifactBucket   ?? ''),
    artifactKey:      String(raw.artifactKey      ?? ''),
    artifactEndpoint: String(raw.artifactEndpoint ?? ''),
    mainClass:        String(raw.mainClass        ?? ''),
    parameters,
  }
}

// ── Serialise back to API payload ─────────────────────────────────────────────

function serialiseConfig(cfg: JobConfig): Record<string, unknown> {
  return {
    artifactBucket:   cfg.artifactBucket,
    artifactKey:      cfg.artifactKey,
    artifactEndpoint: cfg.artifactEndpoint,
    mainClass:        cfg.mainClass,
    parameters: cfg.parameters.map((g) => ({
      groupId: g.groupId,
      params: Object.fromEntries(
        Object.entries(g.params).map(([k, p]) => {
          if (p.type === 'ENUM_LIST')
            return [k, { type: p.type, values: p._selected }]
          if (p.type === 'INT_RANGE' || p.type === 'FLOAT_RANGE')
            return [k, { type: p.type, min: p.min, max: p.max, step: p.step }]
          return [k, { type: p.type, value: (p as ConstParam).value }]
        })
      ),
    })),
  }
}

// ── Parameter editors ─────────────────────────────────────────────────────────

function EnumEditor({
  name, param, onChange,
}: { name: string; param: EnumParam; onChange: (p: EnumParam) => void }) {
  const toggle = (v: string | number) => {
    const sel = param._selected.includes(v)
      ? param._selected.filter((x) => x !== v)
      : [...param._selected, v]
    onChange({ ...param, _selected: sel })
  }
  return (
    <div className="flex flex-wrap gap-1.5 mt-1">
      {param.values.map((v) => {
        const active = param._selected.includes(v)
        return (
          <button
            key={String(v)}
            type="button"
            onClick={() => toggle(v)}
            className={clsx(
              'px-2.5 py-1 rounded-lg text-xs font-mono border transition-colors',
              active
                ? 'bg-blue-500/20 border-blue-500/40 text-blue-300'
                : 'bg-surface-3 border-border text-gray-600 line-through'
            )}
          >
            {String(v)}
          </button>
        )
      })}
      <span className="text-[10px] text-gray-600 self-center ml-1">
        {param._selected.length}/{param.values.length} selected
        · {param._selected.length} combo{param._selected.length !== 1 ? 's' : ''}
      </span>
    </div>
  )
}

function RangeEditor({
  name, param, onChange,
}: { name: string; param: RangeParam; onChange: (p: RangeParam) => void }) {
  const count = countParam(param)
  return (
    <div className="flex items-center gap-2 mt-1 flex-wrap">
      {(['min', 'max', 'step'] as const).map((field) => (
        <label key={field} className="flex items-center gap-1.5">
          <span className="text-[10px] text-gray-500 uppercase w-7">{field}</span>
          <input
            type="number"
            value={param[field]}
            onChange={(e) => onChange({ ...param, [field]: Number(e.target.value) })}
            className="w-20 bg-surface-2 border border-border rounded-lg px-2 py-1 text-xs font-mono text-gray-200 focus:border-blue-500/50 focus:outline-none"
          />
        </label>
      ))}
      <span className="text-[10px] text-gray-600">
        = {count} value{count !== 1 ? 's' : ''}
      </span>
    </div>
  )
}

function ConstEditor({ param }: { param: ConstParam }) {
  return (
    <span className="ml-2 font-mono text-xs text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 rounded px-2 py-0.5">
      {String(param.value)}
    </span>
  )
}

// ── Parameter row ─────────────────────────────────────────────────────────────

const TYPE_META = {
  ENUM_LIST:   { icon: <List   className="w-3 h-3" />, variant: 'purple' as const, label: 'ENUM'    },
  INT_RANGE:   { icon: <Sliders className="w-3 h-3" />, variant: 'blue'  as const, label: 'INT'     },
  FLOAT_RANGE: { icon: <Sliders className="w-3 h-3" />, variant: 'cyan'  as const, label: 'FLOAT'   },
  CONSTANT:    { icon: <Hash   className="w-3 h-3" />, variant: 'gray'  as const, label: 'CONST'   },
}

function ParamRow({
  name, param, onChange,
}: { name: string; param: ParamState; onChange: (p: ParamState) => void }) {
  const meta = TYPE_META[param.type] ?? TYPE_META.CONSTANT
  return (
    <div className="py-2.5 border-b border-border/40 last:border-0">
      <div className="flex items-center gap-2">
        <Badge variant={meta.variant} className="gap-1">
          {meta.icon}{meta.label}
        </Badge>
        <span className="text-sm text-gray-200 font-medium">{name}</span>
        <span className="ml-auto text-[10px] text-gray-600 font-mono">
          ×{countParam(param)}
        </span>
      </div>
      {param.type === 'ENUM_LIST'   && <EnumEditor  name={name} param={param} onChange={onChange as (p: EnumParam)  => void} />}
      {(param.type === 'INT_RANGE' || param.type === 'FLOAT_RANGE') &&
        <RangeEditor name={name} param={param as RangeParam} onChange={onChange as (p: RangeParam) => void} />}
      {param.type === 'CONSTANT'    && <ConstEditor param={param} />}
    </div>
  )
}

// ── Group card ────────────────────────────────────────────────────────────────

function GroupCard({
  group, onChange,
}: { group: GroupState; onChange: (g: GroupState) => void }) {
  const [open, setOpen] = useState(true)
  const paramCount = Object.keys(group.params).length
  const combos = Object.values(group.params).reduce((acc, p) => acc * countParam(p), 1)

  const setParam = (name: string, p: ParamState) =>
    onChange({ ...group, params: { ...group.params, [name]: p } })

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-surface-2 hover:bg-surface-3 transition-colors"
      >
        {open ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
        <span className="text-sm font-semibold text-gray-100">{group.groupId}</span>
        <Badge variant="blue">{paramCount} param{paramCount !== 1 ? 's' : ''}</Badge>
        <span className="ml-auto text-xs text-cyan-400">×{combos}</span>
      </button>
      {open && (
        <div className="px-4 bg-surface-1">
          {Object.entries(group.params).map(([name, param]) => (
            <ParamRow key={name} name={name} param={param} onChange={(p) => setParam(name, p)} />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Artifact fields ───────────────────────────────────────────────────────────

function ArtifactFields({
  cfg, onChange,
}: { cfg: JobConfig; onChange: (patch: Partial<JobConfig>) => void }) {
  const field = (label: string, key: keyof JobConfig, placeholder: string) => (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1.5">{label}</label>
      <input
        value={cfg[key] as string}
        onChange={(e) => onChange({ [key]: e.target.value })}
        placeholder={placeholder}
        className="form-input"
      />
    </div>
  )
  return (
    <Card>
      <CardHeader title="Artifact" icon={<Package className="w-4 h-4" />} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {field('Endpoint',   'artifactEndpoint', 'https://storage.yandexcloud.kz')}
        {field('Bucket',     'artifactBucket',   'my-bucket')}
        {field('Key',        'artifactKey',      'path/to/algorithm.jar')}
        {field('Main Class', 'mainClass',        'com.example.Main')}
      </div>
    </Card>
  )
}

// ── JSON drop zone ────────────────────────────────────────────────────────────

function JsonDropZone({ onLoad }: { onLoad: (cfg: JobConfig) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [pasteMode, setPasteMode] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [parseError, setParseError] = useState('')

  const tryParse = (text: string) => {
    try {
      const raw = JSON.parse(text)
      onLoad(parseJobConfig(raw))
      setParseError('')
    } catch (e) {
      setParseError('Invalid JSON: ' + String(e))
    }
  }

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    tryParse(text)
    e.target.value = ''
  }

  if (pasteMode) return (
    <div className="space-y-2">
      <textarea
        autoFocus
        value={pasteText}
        onChange={(e) => setPasteText(e.target.value)}
        placeholder='{ "artifactBucket": "...", "parameters": [...] }'
        rows={10}
        className="w-full bg-surface-2 border border-border rounded-xl p-4 font-mono text-xs text-gray-300 focus:border-blue-500/50 focus:outline-none resize-none"
      />
      {parseError && <p className="text-xs text-red-400">{parseError}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => tryParse(pasteText)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
        >
          Parse JSON
        </button>
        <button
          type="button"
          onClick={() => setPasteMode(false)}
          className="px-4 py-2 border border-border text-gray-400 hover:text-gray-200 text-sm rounded-xl transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-3">
      <input ref={fileRef} type="file" accept=".json" onChange={handleFile} className="hidden" />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className={clsx(
          'group flex flex-col items-center justify-center gap-3 w-full py-10',
          'bg-surface-2 border-2 border-dashed border-border rounded-2xl',
          'hover:border-blue-500/60 hover:bg-blue-500/5 transition-all'
        )}
      >
        <div className="w-12 h-12 rounded-xl bg-surface-3 group-hover:bg-blue-500/10 border border-border group-hover:border-blue-500/30 flex items-center justify-center transition-all">
          <FileJson className="w-6 h-6 text-gray-500 group-hover:text-blue-400 transition-colors" />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-gray-400 group-hover:text-gray-200">Load job config (.json)</p>
          <p className="text-xs text-gray-600 mt-0.5">Click to browse or</p>
        </div>
      </button>
      <div className="text-center">
        <button
          type="button"
          onClick={() => setPasteMode(true)}
          className="text-xs text-gray-500 hover:text-blue-400 underline underline-offset-2 transition-colors"
        >
          paste JSON instead
        </button>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export function CreateJobPage() {
  const navigate = useNavigate()
  const addJob = useJobHistoryStore((s) => s.addJob)
  const [cfg, setCfg] = useState<JobConfig | null>(null)

  const patchCfg = useCallback((patch: Partial<JobConfig>) => {
    setCfg((prev) => prev ? { ...prev, ...patch } : null)
  }, [])

  const setGroup = useCallback((idx: number, g: GroupState) => {
    setCfg((prev) => {
      if (!prev) return null
      const parameters = [...prev.parameters]
      parameters[idx] = g
      return { ...prev, parameters }
    })
  }, [])

  const mutation = useMutation({
    mutationFn: createJob,
    onSuccess: (data) => {
      addJob(data.jobId)
      navigate(`/jobs/${data.jobId}`)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!cfg) return
    const payload = serialiseConfig(cfg)
    mutation.mutate(payload as Parameters<typeof createJob>[0])
  }

  const combos = cfg ? totalCombinations(cfg.parameters) : 0

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-100">Create Job</h2>
          <p className="text-sm text-gray-500 mt-0.5">Load a JSON config, adjust parameters, submit</p>
        </div>
        {cfg && (
          <button
            type="button"
            onClick={() => setCfg(null)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 hover:text-red-400 border border-border hover:border-red-500/30 rounded-lg transition-colors"
          >
            <Repeat className="w-3.5 h-3.5" />
            Load different file
          </button>
        )}
      </div>

      {/* ── No config loaded ── */}
      {!cfg && (
        <Card>
          <JsonDropZone onLoad={setCfg} />
        </Card>
      )}

      {/* ── Config loaded ── */}
      {cfg && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <ArtifactFields cfg={cfg} onChange={patchCfg} />

          {cfg.parameters.length > 0 && (
            <div className="space-y-3">
              {/* header + combinations badge */}
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-200">
                  Parameters
                  <span className="text-gray-600 font-normal ml-1.5">
                    {cfg.parameters.length} group{cfg.parameters.length !== 1 ? 's' : ''}
                  </span>
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 rounded-lg px-3 py-1.5">
                  <Calculator className="w-3.5 h-3.5" />
                  <span className="font-semibold">{combos.toLocaleString()}</span>
                  <span className="text-cyan-600">combinations</span>
                </div>
              </div>

              {cfg.parameters.map((g, i) => (
                <GroupCard key={g.groupId + i} group={g} onChange={(ng) => setGroup(i, ng)} />
              ))}
            </div>
          )}

          {mutation.error && <InlineError error={mutation.error} />}
          {mutation.isSuccess && (
            <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/20 rounded-xl text-green-400 text-sm">
              <CheckCircle2 className="w-4 h-4" />
              Job created! Redirecting...
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <p className="text-xs text-gray-600">
              Will create <span className="text-gray-400 font-semibold">{combos.toLocaleString()}</span> tasks
            </p>
            <button
              type="submit"
              disabled={mutation.isPending || !cfg.artifactKey || !cfg.mainClass}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              {mutation.isPending
                ? <><Spinner size="xs" />Submitting...</>
                : <><Send className="w-4 h-4" />Submit Job</>
              }
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

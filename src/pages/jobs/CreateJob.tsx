import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { fetchParameterSchema, ParameterGroup, ParameterDefinition } from '@/api/parameters'
import { createJob } from '@/api/jobs'
import { useJobHistoryStore } from '@/store/jobHistoryStore'
import { Card, CardHeader } from '@/components/ui/Card'
import { InlineError } from '@/components/ui/ErrorState'
import { Spinner } from '@/components/ui/Spinner'
import { Badge } from '@/components/ui/Badge'
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  Send,
  CheckCircle2,
  Package,
  Calculator,
} from 'lucide-react'
import clsx from 'clsx'
import { useNavigate } from 'react-router-dom'

interface FormValues {
  artifactBucket: string
  artifactKey: string
  artifactEndpoint: string
  mainClass: string
  params: { groupName: string; paramName: string; type: string; value: string }[]
}

function estimateCombinations(
  schema: ParameterGroup[],
  paramValues: FormValues['params']
): number {
  let total = 1
  for (const group of schema) {
    for (const param of group.parameters) {
      const override = paramValues.find(
        (p) => p.groupName === group.groupName && p.paramName === param.name
      )
      const type = override?.type || param.type
      const rawValue = override?.value

      if (type === 'INT_RANGE' || type === 'FLOAT_RANGE') {
        const parts = rawValue?.split(',').map((s) => s.trim()) ?? []
        const min = parseFloat(parts[0] ?? String(param.min ?? 0))
        const max = parseFloat(parts[1] ?? String(param.max ?? 0))
        const step = parseFloat(parts[2] ?? String(param.step ?? 1))
        if (step > 0 && max >= min) {
          total *= Math.floor((max - min) / step) + 1
        }
      } else if (type === 'ENUM_LIST') {
        const vals = rawValue?.split(',').map((s) => s.trim()).filter(Boolean) ??
          (param.values?.map(String) ?? [])
        total *= Math.max(1, vals.length)
      }
    }
  }
  return total
}

function ParamField({
  param,
  groupName,
  index,
  register,
}: {
  param: ParameterDefinition
  groupName: string
  index: number
  register: ReturnType<typeof useForm<FormValues>>['register']
}) {
  return (
    <div className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <p className="text-xs font-medium text-gray-300">{param.name}</p>
          <Badge variant="gray" className="text-[10px]">
            {param.type}
          </Badge>
        </div>
        {param.description && (
          <p className="text-[10px] text-gray-600 mt-0.5">{param.description}</p>
        )}
      </div>
      <div className="w-56">
        <input
          type="text"
          {...register(`params.${index}.value`)}
          placeholder={
            param.type === 'INT_RANGE' || param.type === 'FLOAT_RANGE'
              ? `${param.min ?? 0},${param.max ?? 100},${param.step ?? 1}`
              : param.type === 'ENUM_LIST'
              ? (param.values ?? []).join(', ')
              : String(param.value ?? '')
          }
          className="w-full bg-surface-2 border border-border rounded-lg px-3 py-1.5 text-xs text-gray-200 placeholder-gray-600 focus:border-blue-500/50 focus:outline-none font-mono"
        />
      </div>
    </div>
  )
}

function ParameterGroupSection({
  group,
  paramIndexStart,
  register,
}: {
  group: ParameterGroup
  paramIndexStart: number
  register: ReturnType<typeof useForm<FormValues>>['register']
}) {
  const [open, setOpen] = useState(true)

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-surface-2 hover:bg-surface-3 transition-colors"
      >
        <div className="flex items-center gap-2">
          {open ? (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronRight className="w-4 h-4 text-gray-500" />
          )}
          <span className="text-sm font-medium text-gray-200">{group.groupName}</span>
          <Badge variant="blue">{group.parameters.length} params</Badge>
        </div>
      </button>
      {open && (
        <div className="px-4 py-1 bg-surface-1">
          {group.parameters.map((param, pIdx) => (
            <ParamField
              key={param.name}
              param={param}
              groupName={group.groupName}
              index={paramIndexStart + pIdx}
              register={register}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function CreateJobPage() {
  const navigate = useNavigate()
  const addJob = useJobHistoryStore((s) => s.addJob)

  const { data: schema, isLoading: schemaLoading } = useQuery({
    queryKey: ['parameter-schema'],
    queryFn: fetchParameterSchema,
  })

  const groups: ParameterGroup[] = Array.isArray(schema) ? schema : []

  const allParams: FormValues['params'] = groups.flatMap((g) =>
    g.parameters.map((p) => ({
      groupName: g.groupName,
      paramName: p.name,
      type: p.type,
      value: '',
    }))
  )

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      artifactBucket: '',
      artifactKey: '',
      artifactEndpoint: '',
      mainClass: '',
      params: allParams,
    },
    values: {
      artifactBucket: '',
      artifactKey: '',
      artifactEndpoint: '',
      mainClass: '',
      params: allParams,
    },
  })

  const watchedParams = watch('params') ?? []
  const estimatedCombinations = groups.length > 0 ? estimateCombinations(groups, watchedParams) : null

  const mutation = useMutation({
    mutationFn: createJob,
    onSuccess: (data) => {
      addJob(data.jobId)
      navigate(`/jobs/${data.jobId}`)
    },
  })

  const onSubmit = (values: FormValues) => {
    const paramPayload: Record<string, unknown> = {}
    for (const p of values.params) {
      if (p.value) {
        paramPayload[`${p.groupName}.${p.paramName}`] = p.value
      }
    }
    mutation.mutate({
      artifactBucket: values.artifactBucket,
      artifactKey: values.artifactKey,
      artifactEndpoint: values.artifactEndpoint,
      mainClass: values.mainClass,
      parameters: paramPayload,
    })
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-gray-100">Create Job</h2>
        <p className="text-sm text-gray-500 mt-0.5">Configure and submit a new optimization job</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Card>
          <CardHeader title="Artifact Configuration" icon={<Package className="w-4 h-4" />} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Artifact Endpoint"
              error={errors.artifactEndpoint?.message}
            >
              <input
                {...register('artifactEndpoint', { required: 'Required' })}
                placeholder="http://minio:9000"
                className="form-input"
              />
            </FormField>
            <FormField label="Artifact Bucket" error={errors.artifactBucket?.message}>
              <input
                {...register('artifactBucket', { required: 'Required' })}
                placeholder="my-bucket"
                className="form-input"
              />
            </FormField>
            <FormField label="Artifact Key" error={errors.artifactKey?.message}>
              <input
                {...register('artifactKey', { required: 'Required' })}
                placeholder="jobs/my-algorithm.jar"
                className="form-input"
              />
            </FormField>
            <FormField label="Main Class" error={errors.mainClass?.message}>
              <input
                {...register('mainClass', { required: 'Required' })}
                placeholder="com.example.Main"
                className="form-input"
              />
            </FormField>
          </div>
        </Card>

        {schemaLoading ? (
          <Card className="flex items-center justify-center py-8 gap-3">
            <Spinner size="sm" />
            <span className="text-sm text-gray-500">Loading parameter schema...</span>
          </Card>
        ) : groups.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-200">Optimization Parameters</h3>
              {estimatedCombinations !== null && (
                <div className="flex items-center gap-1.5 text-xs text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 rounded-lg px-2.5 py-1.5">
                  <Calculator className="w-3.5 h-3.5" />
                  ~{estimatedCombinations.toLocaleString()} combinations
                </div>
              )}
            </div>
            {groups.map((group, gIdx) => {
              const start = groups.slice(0, gIdx).reduce((acc, g) => acc + g.parameters.length, 0)
              return (
                <ParameterGroupSection
                  key={group.groupName}
                  group={group}
                  paramIndexStart={start}
                  register={register}
                />
              )
            })}
          </div>
        ) : null}

        {mutation.error && <InlineError error={mutation.error} />}
        {mutation.isSuccess && (
          <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm">
            <CheckCircle2 className="w-4 h-4" />
            Job created successfully! Redirecting...
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-colors"
          >
            {mutation.isPending ? (
              <>
                <Spinner size="xs" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Submit Job
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

function FormField({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1.5">{label}</label>
      {children}
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  )
}

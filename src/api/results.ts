import { createClient } from './client'

export interface ResultEntry {
  taskId?: string
  spotId?: string
  assignedTo?: string       // alias for spotId
  algorithm?: string
  // timing — agent sends runtimeMs, coordinator may rename to runtime
  runtimeMs?: number
  runtime?: number
  // optimization result
  fopt?: number
  iter?: number             // agent sends "iter"
  iterations?: number       // alias
  bestPos?: number[]
  [key: string]: unknown
}

/** Normalise field aliases so consumers always see runtimeMs / iter */
export function normaliseResult(r: ResultEntry): ResultEntry {
  return {
    ...r,
    runtimeMs:  r.runtimeMs  ?? r.runtime,
    iter:       r.iter       ?? r.iterations,
    spotId:     r.spotId     ?? r.assignedTo,
  }
}

export async function fetchJobResults(jobId: string): Promise<ResultEntry[]> {
  const { data } = await createClient().get<unknown>(`/api/v1/jobs/${jobId}/results`)
  let raw: ResultEntry[] = []
  if (Array.isArray(data)) raw = data as ResultEntry[]
  else if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>
    for (const key of ['results', 'tasks', 'data', 'items']) {
      if (Array.isArray(obj[key])) { raw = obj[key] as ResultEntry[]; break }
    }
  }
  return raw.map(normaliseResult)
}

export async function fetchJobResultsRaw(jobId: string): Promise<unknown> {
  const { data } = await createClient().get<unknown>(`/api/v1/jobs/${jobId}/results`)
  return data
}

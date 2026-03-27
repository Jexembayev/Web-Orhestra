import { createClient } from './client'

export interface ResultEntry {
  algorithm?: string
  iterations?: number
  runtime?: number
  fopt?: number
  assignedTo?: string
  taskId?: string
  [key: string]: unknown
}

export async function fetchJobResults(jobId: string): Promise<ResultEntry[]> {
  const { data } = await createClient().get<ResultEntry[]>(`/api/v1/jobs/${jobId}/results`)
  return Array.isArray(data) ? data : []
}

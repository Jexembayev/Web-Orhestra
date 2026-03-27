import { createClient } from './client'

export interface JobCreateRequest {
  artifactBucket: string
  artifactKey: string
  artifactEndpoint: string
  mainClass: string
  parameters?: unknown
  [key: string]: unknown
}

export interface JobStatus {
  jobId: string
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | string
  completedTasks?: number
  totalTasks?: number
  failedTasks?: number
  createdAt?: string | number
  startedAt?: string | number
  finishedAt?: string | number
  [key: string]: unknown
}

export async function createJob(req: JobCreateRequest): Promise<{ jobId: string }> {
  const { data } = await createClient().post<{ jobId: string }>('/api/v1/jobs', req)
  return data
}

export async function fetchJobStatus(jobId: string): Promise<JobStatus> {
  const { data } = await createClient().get<JobStatus>(`/api/v1/jobs/${jobId}`)
  return data
}

export async function fetchJobs(): Promise<JobStatus[]> {
  const { data } = await createClient().get<JobStatus[]>('/api/v1/jobs')
  return Array.isArray(data) ? data : []
}

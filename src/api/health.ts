import { createClient } from './client'

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy'
  uptime?: number | string
  version?: string
  activeSpots?: number
  pendingTasks?: number
  runningTasks?: number
  [key: string]: unknown
}

export async function fetchHealth(): Promise<HealthResponse> {
  const { data } = await createClient().get<HealthResponse>('/api/v1/health')
  return data
}

import { createClient } from './client'

export interface SpotNode {
  spotId: string
  status: 'UP' | 'DOWN' | string
  cpuLoad?: number
  runningTasks?: number
  totalCores?: number
  lastHeartbeat?: string | number
  [key: string]: unknown
}

export async function fetchSpots(): Promise<SpotNode[]> {
  const { data } = await createClient().get<SpotNode[]>('/api/v1/spots')
  return Array.isArray(data) ? data : []
}

import { createClient } from './client'

export interface SpotNode {
  spotId: string
  status: 'UP' | 'DOWN' | string

  // /hello fields
  hostname?: string
  agentVersion?: string
  osName?: string
  jvmVersion?: string
  totalDiskGb?: number
  ipAddress?: string
  cores?: number
  totalCores?: number

  // /heartbeat fields
  cpuLoad?: number
  loadAvg1m?: number
  memoryUsed?: number
  memoryTotal?: number
  swapUsedMb?: number
  diskFreeGb?: number
  jvmHeapUsedMb?: number
  jvmHeapMaxMb?: number
  cachedArtifacts?: number
  runningTasks?: number
  lastHeartbeat?: string | number

  [key: string]: unknown
}

function sortSpots(spots: SpotNode[]): SpotNode[] {
  return [...spots].sort((a, b) => {
    // numeric sort if spotId looks like a number ("1", "2", "10")
    const an = Number(a.spotId)
    const bn = Number(b.spotId)
    if (!isNaN(an) && !isNaN(bn)) return an - bn
    return a.spotId.localeCompare(b.spotId)
  })
}

export async function fetchSpots(): Promise<SpotNode[]> {
  const { data } = await createClient().get<SpotNode[] | { spots: SpotNode[] }>('/api/v1/spots')
  if (Array.isArray(data)) return sortSpots(data)
  if (data && 'spots' in data && Array.isArray(data.spots)) return sortSpots(data.spots)
  return []
}

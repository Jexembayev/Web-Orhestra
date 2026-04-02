import { createClient } from './client'

export interface AdminConfig {
  [key: string]: unknown
}

export interface SpotProvisionStatus {
  status: string
  created?: number
  total?: number
  message?: string
  [key: string]: unknown
}

export async function fetchAdminConfig(): Promise<AdminConfig> {
  const { data } = await createClient().get<AdminConfig>('/api/v1/admin/config')
  return data
}

export async function updateAdminConfig(config: AdminConfig): Promise<AdminConfig> {
  const { data } = await createClient().post<AdminConfig>('/api/v1/admin/config', config)
  return data
}

export async function uploadAdminConfigFile(file: File): Promise<AdminConfig> {
  const text = await file.text()

  // Try plain text first (most coordinators expect raw INI body)
  try {
    const { data } = await createClient().post<AdminConfig>('/api/v1/admin/config', text, {
      headers: { 'Content-Type': 'text/plain' },
    })
    return data
  } catch (e: unknown) {
    const err = e as { status?: number }
    // Don't retry on auth/server errors — only on format errors (415 Unsupported Media Type)
    if (err.status !== 415) throw e
  }

  // Fallback: multipart form (axios auto-sets boundary)
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await createClient().post<AdminConfig>('/api/v1/admin/config', formData)
  return data
}

export async function createSpots(count: number): Promise<{ operationId?: string; [key: string]: unknown }> {
  const { data } = await createClient().post('/api/v1/admin/spots/create', { count })
  return data
}

export async function fetchSpotProvisionStatus(): Promise<SpotProvisionStatus> {
  const { data } = await createClient().get<SpotProvisionStatus>('/api/v1/admin/spots/create/status')
  return data
}

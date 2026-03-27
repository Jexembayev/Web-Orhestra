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
  // Try multipart first (axios auto-sets Content-Type with correct boundary).
  // If the backend expects raw text, fall back to sending file content directly.
  const text = await file.text()
  try {
    const formData = new FormData()
    formData.append('file', file)
    // Do NOT set Content-Type manually — axios must generate the boundary automatically.
    const { data } = await createClient().post<AdminConfig>('/api/v1/admin/config', formData)
    return data
  } catch {
    // Fallback: send raw INI text as plain text body
    const { data } = await createClient().post<AdminConfig>('/api/v1/admin/config', text, {
      headers: { 'Content-Type': 'text/plain' },
    })
    return data
  }
}

export async function createSpots(count: number): Promise<{ operationId?: string; [key: string]: unknown }> {
  const { data } = await createClient().post('/api/v1/admin/spots/create', { count })
  return data
}

export async function fetchSpotProvisionStatus(): Promise<SpotProvisionStatus> {
  const { data } = await createClient().get<SpotProvisionStatus>('/api/v1/admin/spots/create/status')
  return data
}

import axios, { AxiosError, AxiosInstance } from 'axios'
import { getAdminToken } from '@/store/authStore'

export interface ApiError {
  message: string
  status?: number
  data?: unknown
}

let apiClient: AxiosInstance | null = null

// In development, always use relative URLs — Vite proxy handles routing to the coordinator.
// In production builds, fall back to a stored URL (for deployments without a reverse proxy).
export function getBaseUrl(): string {
  if (import.meta.env.DEV) return ''
  return localStorage.getItem('orhestra_base_url') || ''
}

export function setBaseUrl(url: string): void {
  localStorage.setItem('orhestra_base_url', url)
  apiClient = null
}

export function createClient(): AxiosInstance {
  if (apiClient) return apiClient

  apiClient = axios.create({
    baseURL: getBaseUrl(),
    timeout: 30_000,
    headers: {
      'Content-Type': 'application/json',
    },
  })

  // Inject admin token on every request
  apiClient.interceptors.request.use((config) => {
    const token = getAdminToken()
    if (token) {
      config.headers['X-Orhestra-Admin-Key'] = token
    }
    return config
  })

  apiClient.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      const apiError: ApiError = {
        message: 'An unknown error occurred',
        status: error.response?.status,
        data: error.response?.data,
      }

      if (error.response?.data && typeof error.response.data === 'object') {
        const data = error.response.data as Record<string, unknown>
        if (data.message && typeof data.message === 'string') {
          apiError.message = data.message
        } else if (data.error && typeof data.error === 'string') {
          apiError.message = data.error
        }
      } else if (error.message) {
        apiError.message = error.message
      }

      return Promise.reject(apiError)
    }
  )

  return apiClient
}

export function invalidateClient(): void {
  apiClient = null
}

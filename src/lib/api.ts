import { useAuthStore } from '@/stores/auth'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

interface FetchOptions extends RequestInit {
  json?: any
}

export async function apiRequest(path: string, options: FetchOptions = {}) {
  const authStore = useAuthStore()

  if (!authStore.isInitialized) {
    authStore.initialize()
  }

  const url = `${API_BASE_URL}/api${path}`

  const headers = new Headers(options.headers || {})
  if (authStore.token) {
    headers.set('Authorization', `Bearer ${authStore.token}`)
  }

  let body = options.body
  if (options.json) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(options.json)
  }

  const response = await fetch(url, {
    ...options,
    headers,
    body,
    credentials: 'include',
  })

  if (response.status === 401) {
    authStore.clearSession()
    if (
      window.location.pathname !== '/login' &&
      !window.location.pathname.startsWith('/verify-password')
    ) {
      window.location.href = '/login'
    }
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
  }

  return response.json().catch(() => ({}))
}

export const api = {
  get: (path: string, options: FetchOptions = {}) =>
    apiRequest(path, { ...options, method: 'GET' }),
  post: (path: string, json?: any, options: FetchOptions = {}) =>
    apiRequest(path, { ...options, method: 'POST', json }),
  put: (path: string, json?: any, options: FetchOptions = {}) =>
    apiRequest(path, { ...options, method: 'PUT', json }),
  delete: (path: string, options: FetchOptions = {}) =>
    apiRequest(path, { ...options, method: 'DELETE' }),
  upload: (path: string, formData: FormData, options: FetchOptions = {}) =>
    apiRequest(path, { ...options, method: 'POST', body: formData }),
  baseUrl: API_BASE_URL,
}

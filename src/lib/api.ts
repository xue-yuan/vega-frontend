import { useAuthStore } from '@/stores/auth'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

interface FetchOptions extends RequestInit {
  json?: any
}

/**
 * Performs the request and applies the two things every call needs: the bearer
 * header, and treating a 401 as a dead session. Returns the raw Response so
 * file downloads can read a blob instead of JSON.
 */
export async function apiFetch(path: string, options: FetchOptions = {}): Promise<Response> {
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

  return response
}

export async function apiRequest(path: string, options: FetchOptions = {}) {
  const response = await apiFetch(path, options)
  return response.json().catch(() => ({}))
}

/**
 * Saves an endpoint's response to disk. A plain link cannot be used because the
 * download needs the Authorization header, so the body is fetched and handed to
 * a temporary object URL instead.
 */
export async function apiDownload(path: string, fallbackName: string, options: FetchOptions = {}) {
  const response = await apiFetch(path, { ...options, method: options.method ?? 'GET' })
  const blob = await response.blob()

  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filenameFromResponse(response) || fallbackName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

/** Prefers the server's own filename, which carries the link hash and window. */
function filenameFromResponse(response: Response): string {
  const disposition = response.headers.get('Content-Disposition') ?? ''
  const match = disposition.match(/filename="([^"]+)"/)
  return match?.[1] ?? ''
}

export const api = {
  get: (path: string, options: FetchOptions = {}) =>
    apiRequest(path, { ...options, method: 'GET' }),
  post: (path: string, json?: any, options: FetchOptions = {}) =>
    apiRequest(path, { ...options, method: 'POST', json }),
  put: (path: string, json?: any, options: FetchOptions = {}) =>
    apiRequest(path, { ...options, method: 'PUT', json }),
  delete: (path: string, json?: any, options: FetchOptions = {}) =>
    apiRequest(path, { ...options, method: 'DELETE', json }),
  upload: (path: string, formData: FormData, options: FetchOptions = {}) =>
    apiRequest(path, { ...options, method: 'POST', body: formData }),
  download: apiDownload,
  baseUrl: API_BASE_URL,
}

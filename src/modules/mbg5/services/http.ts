import { buatClientApi } from '../../../shared/apiClient'

const MBG5_BASE_URL = import.meta.env.MODE === 'vercel' ? '/backend/mbg5' : (
  import.meta.env.VITE_MBG5_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8085'
).replace(/\/+$/, '')

const request = buatClientApi(MBG5_BASE_URL, 'MBG5')

function parseBody(body: BodyInit | null | undefined): unknown {
  if (body === undefined || body === null) return undefined
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as unknown
    } catch {
      return body
    }
  }
  return body
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase()
  const body = parseBody(options.body)
  return request<T>(path, method, body)
}

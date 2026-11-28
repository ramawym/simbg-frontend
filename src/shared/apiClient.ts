import { ref } from 'vue'
import { bacaToken } from './session'

export const pesanLayanan = ref('')
let tanganiAkses: ((status: 401 | 403) => void) | undefined

export function aturPenangananAkses(handler: (status: 401 | 403) => void) {
  tanganiAkses = handler
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export function buatClientApi(baseUrl: string, service: string) {
  const url = baseUrl.replace(/\/$/, '')

  return async function request<T>(
    path: string,
    method = 'GET',
    body?: unknown,
    { tanpaToken = false }: { tanpaToken?: boolean } = {},
  ): Promise<T> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    const token = tanpaToken ? null : bacaToken()
    if (token) headers.Authorization = `Bearer ${token}`

    let response: Response
    try {
      response = await fetch(`${url}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      pesanLayanan.value = `Layanan ${service} tidak dapat dihubungi.`
      throw new ApiError(503, pesanLayanan.value)
    }

    const data: unknown = await response.json().catch(() => null)
    const payload = data && typeof data === 'object'
      ? data as { data?: unknown; message?: unknown }
      : null

    if (!response.ok) {
      const message = typeof payload?.message === 'string' && payload.message
        ? payload.message
        : `Permintaan gagal (HTTP ${response.status}).`
      if (response.status === 503) {
        pesanLayanan.value = /\b(?:MBG[1-5]|Profile)\b/i.test(message)
          ? message
          : `Layanan ${service} tidak tersedia. ${message}`
      }
      if (!tanpaToken && token === bacaToken() && (response.status === 401 || response.status === 403)) {
        tanganiAkses?.(response.status)
      }
      throw new ApiError(response.status, message)
    }

    return (payload && Object.hasOwn(payload, 'data') ? payload.data : data) as T
  }
}

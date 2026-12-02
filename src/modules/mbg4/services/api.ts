import axios, { type AxiosResponse, AxiosError } from 'axios'

const configuredBaseUrl = String(import.meta.env.VITE_MBG4_API_URL || '').trim().replace(/\/$/, '')
const normalizedConfiguredBaseUrl = configuredBaseUrl === '/backend/mbg4'
  ? '/api/backend/mbg4'
  : configuredBaseUrl
const relativeProxyBase = normalizedConfiguredBaseUrl && !/^[a-z][a-z\d+.-]*:\/\//i.test(normalizedConfiguredBaseUrl)
  ? normalizedConfiguredBaseUrl
  : '/api/backend/mbg4'
const baseURL = relativeProxyBase
  ? (relativeProxyBase.endsWith('/api') ? relativeProxyBase : `${relativeProxyBase}/api`)
  : '/api/backend/mbg4/api'

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' }
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || ''
    const isPublicAuthRequest = requestUrl.endsWith('/auth/login') || requestUrl.endsWith('/auth/register')
    if (error.response?.status === 401 && !isPublicAuthRequest) {
      sessionStorage.removeItem('token')
      sessionStorage.removeItem('akun')
      window.dispatchEvent(new Event('simbg-auth-changed'))
      const destination = `${window.location.pathname}${window.location.search}`
      window.location.assign(`/login?redirect=${encodeURIComponent(destination)}`)
    }
    return Promise.reject(error)
  }
)

export interface BaseResponse<T = any> {
  status?: number
  message?: string
  data?: T
}

export const unwrap = <T>(response: AxiosResponse<BaseResponse<T> | T>): T => {
  if (response.data && typeof response.data === 'object' && 'data' in response.data) {
    return (response.data as BaseResponse<T>).data as T
  }
  return response.data as T
}

export const apiError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data as any
    const serverMessage = responseData?.message || responseData?.error || responseData?.data?.message
    if (typeof serverMessage === 'string' && serverMessage.trim()) return serverMessage
    if (error.response?.status === 503) {
      return 'Service terkait sedang tidak tersedia. Silakan coba kembali beberapa saat lagi.'
    }
    if (error.response?.status === 409) {
      return error.response?.data?.message || 'Permintaan bertentangan dengan kondisi data saat ini.'
    }
    if (error.response?.status === 500) return 'Server gagal memproses pencatatan penerimaan. Periksa data penerimaan lalu coba lagi.'
  }
  return 'Permintaan tidak dapat diproses.'
}

export default api

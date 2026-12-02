import { buatClientApi } from '../../../shared/apiClient'

export { ApiError, pesanLayanan } from '../../../shared/apiClient'

const baseUrl = import.meta.env.MODE === 'vercel' ? '/backend/mbg3' : (import.meta.env.VITE_MBG3_API_URL || 'http://localhost:8083')
export const request = buatClientApi(baseUrl, 'MBG3')
export const get = <T>(path: string) => request<T>(path)
export const post = <T>(path: string, body?: unknown) => request<T>(path, 'POST', body)
export const put = <T>(path: string, body?: unknown) => request<T>(path, 'PUT', body)
export const del = <T>(path: string) => request<T>(path, 'DELETE')

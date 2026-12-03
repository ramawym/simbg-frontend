import { ref } from 'vue'
import { buatClientApi } from '../../../shared/apiClient'

export { ApiError } from '../../../shared/apiClient'

const request = buatClientApi(import.meta.env.MODE === 'vercel' ? '/backend/mbg1' : (import.meta.env.VITE_MBG1_API_URL || '/mbg1-api'), 'MBG1')
const requestDapur = buatClientApi(import.meta.env.MODE === 'vercel' ? '/backend/mbg3' : (import.meta.env.VITE_MBG3_API_URL || '/mbg1-api'), 'MBG3')

export function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  if (path === '/dapur') return requestDapur<T>('/api/dapur', method, body)
  return request<T>(`/api${path}`, method, body)
}

export const pemberitahuanMbg1 = ref<{ teks: string; tone: 'success' | 'danger' }>()
let timer: ReturnType<typeof setTimeout> | undefined

function show(teks: string, tone: 'success' | 'danger') {
  pemberitahuanMbg1.value = { teks, tone }
  clearTimeout(timer)
  timer = setTimeout(() => (pemberitahuanMbg1.value = undefined), 6000)
}

export function useNotice() {
  return {
    success: (text: string) => show(text, 'success'),
    error: (text: string) => show(text, 'danger'),
  }
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Terjadi kesalahan'
export const number = (value: number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value)
export const rupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 2,
  }).format(value)
export const dateTime = (value: string) =>
  new Date(value).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })
export const today = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())

export const kategori = [
  'Karbohidrat',
  'Protein Hewani',
  'Protein Nabati',
  'Sayur',
  'Buah',
  'Lainnya',
]
export const satuan = ['GRAM', 'MILILITER', 'BUTIR', 'BUNGKUS']

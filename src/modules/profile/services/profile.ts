import { buatClientApi, pesanLayanan } from '../../../shared/apiClient'
import { bacaToken, masukSesi, roles, simpanAkun, type AkunSesi, type Role } from '../../../shared/session'

const profileUrl = import.meta.env.MODE === 'vercel' ? '/backend/profile' : (import.meta.env.VITE_PROFILE_URL || 'http://localhost:8080')
const request = buatClientApi(profileUrl, 'Profile')

export interface AkunTerdaftar extends Omit<AkunSesi, 'role'> {
  role: Role | 'SISTEM'
  status: 'AKTIF' | 'NONAKTIF'
  email?: string | null
  telepon?: string | null
  createdAt?: string
  updatedAt?: string
}

interface PerubahanAkun {
  nama: string
  role: AkunTerdaftar['role']
}

interface AkunBaru extends PerubahanAkun {
  username: string
  password: string
  dapurId?: string
  email?: string
  telepon?: string
}

export function daftarAkun(role: string, q: string) {
  const params = new URLSearchParams()
  if (role) params.set('role', role)
  if (q.trim()) params.set('q', q.trim())
  return request<AkunTerdaftar[]>(params.size ? `/api/akun?${params}` : '/api/akun')
}

function urlAkun(id: string) {
  return `/api/akun/${encodeURIComponent(id)}`
}

export function detailAkun(id: string) {
  return request<AkunTerdaftar>(urlAkun(id))
}

export function tambahAkun(akun: AkunBaru) {
  return request<AkunTerdaftar>('/api/akun', 'POST', akun)
}

export function ubahAkun(id: string, akun: PerubahanAkun) {
  return request<AkunTerdaftar>(urlAkun(id), 'PUT', akun)
}

export function nonaktifkanAkun(id: string) {
  return request<void>(urlAkun(id), 'DELETE')
}

export async function login(username: string, password: string) {
  const akun = await request<AkunSesi & { token: string }>('/api/auth/login', 'POST', { username, password }, {
    tanpaToken: true,
  })
  if (!akun?.token || !roles.includes(akun.role)) {
    throw new Error('Peran akun ini tidak memiliki akses ke SIMBG.')
  }
  masukSesi(akun.token, akun)
  pesanLayanan.value = ''
}

export async function muatProfil() {
  const token = bacaToken()
  const akun = await request<AkunSesi>('/api/auth/me')
  if (token && token === bacaToken()) simpanAkun(akun)
  return akun
}

export async function ubahNama(nama: string) {
  const token = bacaToken()
  const akun = await request<AkunSesi>('/api/auth/profil', 'PUT', { nama })
  if (token && token === bacaToken()) simpanAkun(akun)
  return akun
}

export function ubahPassword(passwordLama: string, passwordBaru: string) {
  return request<void>('/api/auth/password', 'PUT', { passwordLama, passwordBaru })
}

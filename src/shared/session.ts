import { shallowRef } from 'vue'

export const roles = ['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG', 'PETUGAS_SPPG', 'AHLI_GIZI', 'OPERATOR_SEKOLAH'] as const
export type Role = (typeof roles)[number]

export interface AkunSesi {
  id: string
  username: string
  nama: string
  role: Role
  roleLabel: string
  dapurId: string | null
}

export function bacaToken() {
  return sessionStorage.getItem('token')
}

function bacaAkun(): AkunSesi | null {
  try {
    const stored = sessionStorage.getItem('akun')
    if (!stored || !bacaToken()) return null
    const akun = JSON.parse(stored) as AkunSesi | null
    return akun && roles.includes(akun.role) ? akun : null
  } catch {
    return null
  }
}

export const akunSesi = shallowRef<AkunSesi | null>(bacaAkun())

export function simpanAkun(akun: AkunSesi) {
  const { id, username, nama, role, roleLabel, dapurId } = akun
  akunSesi.value = { id, username, nama, role, roleLabel, dapurId }
  sessionStorage.setItem('akun', JSON.stringify(akunSesi.value))
}

export function masukSesi(token: string, akun: AkunSesi) {
  sessionStorage.setItem('token', token)
  simpanAkun(akun)
}

export function hapusSesi() {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('akun')
  akunSesi.value = null
}

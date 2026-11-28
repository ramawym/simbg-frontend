import { roles, type Role } from '../../shared/session'
import type { AkunTerdaftar } from './services/profile'

export type DialogAkun = { jenis: 'tambah' } | { jenis: 'ubah' | 'nonaktif'; akun: AkunTerdaftar }

export const labelRole: Record<Role | 'SISTEM', string> = {
  ADMIN: 'Administrator',
  KOORDINATOR_BGN: 'Koordinator BGN',
  KEPALA_SPPG: 'Kepala SPPG',
  PETUGAS_SPPG: 'Petugas SPPG',
  AHLI_GIZI: 'Ahli Gizi',
  OPERATOR_SEKOLAH: 'Operator Sekolah',
  SISTEM: 'Sistem',
}

export const pilihanRole = roles.filter((role) => role !== 'ADMIN')
export const butuhDapur = (role: string) => ['KEPALA_SPPG', 'AHLI_GIZI', 'PETUGAS_SPPG'].includes(role)

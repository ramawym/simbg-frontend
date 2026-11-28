import type { Role } from '../../../shared/session'

export * from '../../../shared/session'

export const rolesOperasional = ['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG', 'PETUGAS_SPPG'] as const satisfies readonly Role[]
export const rolesLaporan = ['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG'] as const satisfies readonly Role[]
export const rolesAlokasi = ['ADMIN', 'PETUGAS_SPPG'] as const satisfies readonly Role[]
export const rolesMbg3 = [...rolesOperasional, 'OPERATOR_SEKOLAH'] as const satisfies readonly Role[]

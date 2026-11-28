import type { Role } from '../../../shared/session'

export const accessRoles = {
  readBahanDetail: ['ADMIN', 'PETUGAS_SPPG', 'AHLI_GIZI'],
  writeBahan: ['ADMIN', 'PETUGAS_SPPG'],
  readResep: ['ADMIN', 'AHLI_GIZI', 'KEPALA_SPPG'],
  writeResep: ['ADMIN', 'AHLI_GIZI'],
  readMenu: ['ADMIN', 'AHLI_GIZI', 'KEPALA_SPPG', 'PETUGAS_SPPG'],
  writeMenu: ['ADMIN', 'AHLI_GIZI'],
  reviewMenu: ['ADMIN', 'KEPALA_SPPG'],
  readStatistik: ['ADMIN', 'KEPALA_SPPG', 'KOORDINATOR_BGN'],
} satisfies Record<string, Role[]>

export type Access = keyof typeof accessRoles

export function canAccess(role: Role | undefined, access?: Access) {
  return !access || accessRoles[access].some((allowedRole) => allowedRole === role)
}

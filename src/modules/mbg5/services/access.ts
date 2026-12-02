import { computed, reactive } from 'vue'
import { akunSesi, bacaToken, type Role } from '../../../shared/session'

function hasAnyRole(allowedRoles: readonly Role[]) {
  const role = akunSesi.value?.role
  return role ? allowedRoles.includes(role) : false
}

export const useMbg5Auth = () =>
  reactive({
    token: computed(() => bacaToken()),
    user: computed(() => akunSesi.value),
    userRole: computed<Role | null>(() => akunSesi.value?.role ?? null),
    isAuthenticated: computed(() => Boolean(bacaToken() && akunSesi.value)),
    hasRole: (allowedRoles: readonly Role[]) => hasAnyRole(allowedRoles),
    canViewHome: computed(() => hasAnyRole(['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG'])),
    canViewSekolah: computed(() => hasAnyRole(['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG'])),
    canManageAnggaran: computed(() => hasAnyRole(['ADMIN', 'KOORDINATOR_BGN'])),
    canViewClaims: computed(() => hasAnyRole(['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG'])),
    canCreateOrEditClaim: computed(() => hasAnyRole(['ADMIN', 'KEPALA_SPPG'])),
    canProcessClaim: computed(() => hasAnyRole(['ADMIN', 'KOORDINATOR_BGN'])),
    canViewInvoices: computed(() => hasAnyRole(['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG'])),
    canManageInvoices: computed(() => hasAnyRole(['ADMIN', 'KOORDINATOR_BGN'])),
    canViewStatistik: computed(() => hasAnyRole(['ADMIN', 'KOORDINATOR_BGN'])),
    canViewDenda: computed(() => hasAnyRole(['ADMIN', 'KOORDINATOR_BGN', 'OPERATOR_SEKOLAH'])),
    canManageDenda: computed(() => hasAnyRole(['ADMIN', 'KOORDINATOR_BGN'])),
  })

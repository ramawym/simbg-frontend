import { computed } from 'vue';
import { getCurrentUserFromJwt, type JwtUserPayload } from '../utils/auth';

export type UserRole = JwtUserPayload['role'];

export function useAuth() {
  const user = computed(() => getCurrentUserFromJwt());
  const role = computed<UserRole | null>(() => user.value?.role ?? null);
  const userId = computed<string | null>(() => user.value?.sub ?? null);
  const name = computed<string | null>(() => user.value?.name ?? null);

  function isAuthenticated(): boolean {
    return (user) ? true : false
  }

  function hasRole(allowedRoles: UserRole[]): boolean {
    if (!role.value) return false;
    return allowedRoles.includes(role.value);
  }

  // Helper spesifik per role
  const isAdmin = computed(() => role.value === 'ADMIN');
  const isKoordinatorBgn = computed(() => role.value === 'KOORDINATOR_BGN');
  const isOperatorSekolah = computed(() => role.value === 'OPERATOR_SEKOLAH');
  const isKepalaSppg = computed(() => role.value === 'KEPALA_SPPG');
  const isAhliGizi = computed(() => role.value === 'AHLI_GIZI');

  // Helper berdasarkan izin fitur (selaras dengan @PreAuthorize di backend)
  const canAccessHome = computed(() => hasRole(['ADMIN', 'KOORDINATOR_BGN', 'OPERATOR_SEKOLAH', 'AHLI_GIZI']));
  const canAccessSekolah = computed(() => hasRole(['ADMIN', 'KOORDINATOR_BGN', 'OPERATOR_SEKOLAH', 'KEPALA_SPPG']));
  const canAccessRombel = computed(() => hasRole(['ADMIN', 'KOORDINATOR_BGN', 'OPERATOR_SEKOLAH']));
  const canAccessPenerima = computed(() => hasRole(['ADMIN', 'KOORDINATOR_BGN', 'OPERATOR_SEKOLAH', 'AHLI_GIZI']));
  const canAccessLaporan = computed(() => hasRole(['ADMIN', 'KOORDINATOR_BGN', 'OPERATOR_SEKOLAH', 'KEPALA_SPPG', 'AHLI_GIZI']));
  const canModifySekolah = computed(() => hasRole(['ADMIN', 'KOORDINATOR_BGN']));
  const canModifyRombel = computed(() => hasRole(['ADMIN', 'KOORDINATOR_BGN']));
  const canFindActiveRombel = computed(() => hasRole(['ADMIN', 'OPERATOR_SEKOLAH']));
  const canVerifyPenerima = computed(() => hasRole(['OPERATOR_SEKOLAH']));
  const canActivatePenerima = computed(() => hasRole(['ADMIN', 'KOORDINATOR_BGN']));
  const canModifyPenerima = computed(() => hasRole(['ADMIN', 'OPERATOR_SEKOLAH']));
  const canAccessPenerimaStats = computed(() => hasRole(['ADMIN', 'KOORDINATOR_BGN', 'OPERATOR_SEKOLAH']));
  const canCreateLaporan = computed(() => hasRole(['ADMIN', 'OPERATOR_SEKOLAH']));
  const canProcessLaporan = computed(() => hasRole(['ADMIN', 'KOORDINATOR_BGN']));
  const canAccessLaporanStats = computed(() => hasRole(['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG']));

  return {
    user,
    role,
    userId,
    name,
    hasRole,
    isAuthenticated,
    isAdmin,
    isKoordinatorBgn,
    isOperatorSekolah,
    isKepalaSppg,
    isAhliGizi,
    canAccessHome,
    canAccessLaporan,
    canAccessPenerima,
    canAccessSekolah,
    canAccessRombel,
    canAccessLaporanStats,
    canAccessPenerimaStats,
    canModifyRombel,
    canModifyPenerima,
    canFindActiveRombel,
    canCreateLaporan,
    canProcessLaporan,
    canModifySekolah,
    canVerifyPenerima,
    canActivatePenerima,
  };
}
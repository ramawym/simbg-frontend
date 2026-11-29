import { ruteMenu, type FrontendModule, type ModuleMenuItem } from '../../shared/module'
import type { Role } from '../../shared/session'

export * from '../../shared/session'

const rolesSekolah = ['ADMIN', 'KOORDINATOR_BGN', 'OPERATOR_SEKOLAH'] as const satisfies readonly Role[]
const rolesPenerima = [...rolesSekolah, 'AHLI_GIZI'] as const satisfies readonly Role[]

const canAccessSekolah = [...rolesSekolah, 'KEPALA_SPPG'] as const satisfies readonly Role[]
const canAccessRombel = rolesSekolah
const canAccessPenerima = rolesPenerima
const canAccessLaporan = [...rolesPenerima, 'KEPALA_SPPG'] as const satisfies readonly Role[]

const canModifySekolah = ['ADMIN', 'KOORDINATOR_BGN'] as const satisfies readonly Role[]
const canModifyRombel = ['ADMIN', 'KOORDINATOR_BGN'] as const satisfies readonly Role[]
const canVerifyPenerima = ['OPERATOR_SEKOLAH'] as const satisfies readonly Role[]
const canModifyPenerima = ['ADMIN', 'OPERATOR_SEKOLAH'] as const satisfies readonly Role[]
const canAccessPenerimaStats = ['ADMIN', 'KOORDINATOR_BGN', 'OPERATOR_SEKOLAH'] as const satisfies readonly Role[]
const canCreateLaporan = ['ADMIN', 'OPERATOR_SEKOLAH'] as const satisfies readonly Role[]
const canAccessLaporanStats = ['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG'] as const satisfies readonly Role[]

const menu = [
  { path: '', label: 'Beranda', roles: rolesPenerima },
  { path: 'sekolah', label: 'Sekolah', roles: canAccessSekolah },
  { path: 'rombel', label: 'Rombel', roles: canAccessRombel },
  { path: 'penerima', label: 'Penerima Manfaat', roles: canAccessPenerima },
  { path: 'penerima/antrian-verifikasi', label: 'Antrian Verifikasi', roles: canAccessPenerimaStats },
  { path: 'penerima/statistik', label: 'Statistik Pendataan', roles: canAccessPenerimaStats },
  { path: 'laporan-insiden', label: 'Laporan Insiden', roles: canAccessLaporan },
  { path: 'laporan-insiden/statistik', label: 'Statistik Insiden', roles: canAccessLaporanStats },
] satisfies ModuleMenuItem[]

export default {
  path: '/mbg2',
  label: 'MBG2',
  title: 'Sekolah dan Penerima',
  icon: 'i-lucide-school',
  menu,
  routes: [
    // Rute utama yang terdaftar di menu sidebar (meta.roles otomatis diambil dari `menu`)
    ...ruteMenu(menu, {
      '': {
        name: 'mbg2-home',
        component: () => import('./views/HomeView.vue'),
      },
      sekolah: {
        name: 'sekolah',
        component: () => import('./views/sekolah/SekolahMainView.vue'),
      },
      rombel: {
        name: 'rombel',
        component: () => import('./views/rombel/RombelMainView.vue'),
      },
      'penerima': {
        name: 'penerima',
        component: () => import('./views/penerima/PenerimaMainView.vue'),
      },
      'penerima/antrian-verifikasi': {
        name: 'penerima-antrian-verifikasi',
        component: () => import('./views/penerima/PenerimaQueueView.vue'),
      },
      'penerima/statistik': {
        name: 'penerima-statistik',
        component: () => import('./views/penerima/PenerimaStatisticsView.vue'),
      },
      'laporan-insiden': {
        name: 'insiden',
        component: () => import('./views/laporan/LaporanMainView.vue'),
      },
      'laporan-insiden/statistik': {
        name: 'insiden-statistik',
        component: () => import('./views/laporan/LaporanStatisticsView.vue'),
      },
    }),

    // Sub-rute Sekolah (non-menu)
    {
      path: 'sekolah/create',
      name: 'sekolah-create',
      component: () => import('./views/sekolah/SekolahCreateView.vue'),
      meta: { roles: canModifySekolah },
    },
    {
      path: 'sekolah/:id',
      name: 'sekolah-detail',
      component: () => import('./views/sekolah/SekolahDetailView.vue'),
      meta: { roles: canAccessSekolah },
    },
    {
      path: 'sekolah/:id/update',
      name: 'sekolah-update',
      component: () => import('./views/sekolah/SekolahUpdateView.vue'),
      meta: { roles: canModifySekolah },
    },

    // Sub-rute Rombel (non-menu)
    {
      path: 'rombel/create',
      name: 'rombel-create',
      component: () => import('./views/rombel/RombelCreateView.vue'),
      meta: { roles: canModifyRombel },
    },
    {
      path: 'rombel/:id',
      name: 'rombel-detail',
      component: () => import('./views/rombel/RombelDetailView.vue'),
      meta: { roles: canAccessRombel },
    },
    {
      path: 'rombel/:id/update',
      name: 'rombel-update',
      component: () => import('./views/rombel/RombelUpdateView.vue'),
      meta: { roles: canModifyRombel },
    },

    // Sub-rute Penerima Manfaat (non-menu)
    {
      path: 'penerima/create',
      name: 'penerima-create',
      component: () => import('./views/penerima/PenerimaCreateView.vue'),
      meta: { roles: canModifyPenerima },
    },
    {
      path: 'penerima/:id',
      name: 'penerima-detail',
      component: () => import('./views/penerima/PenerimaDetailView.vue'),
      meta: { roles: canAccessPenerima },
    },
    {
      path: 'penerima/:id/update',
      name: 'penerima-update',
      component: () => import('./views/penerima/PenerimaUpdateView.vue'),
      meta: { roles: canModifyPenerima },
    },
    {
      path: 'penerima/:id/verifikasi',
      name: 'penerima-verifikasi',
      component: () => import('./views/penerima/PenerimaVerifyView.vue'),
      meta: { roles: canVerifyPenerima },
    },
    {
      path: 'penerima/:id/tolak',
      name: 'penerima-tolak',
      component: () => import('./views/penerima/PenerimaRejectView.vue'),
      meta: { roles: canModifyPenerima },
    },
    {
      path: 'penerima/:id/nonaktifkan',
      name: 'penerima-nonaktifkan',
      component: () => import('./views/penerima/PenerimaDeactivateView.vue'),
      meta: { roles: canModifyPenerima },
    },
    {
      path: 'penerima/:id/tinjau-ulang',
      name: 'penerima-tinjau-ulang',
      component: () => import('./views/penerima/PenerimaReviewView.vue'),
      meta: { roles: canModifyPenerima },
    },

    // Sub-rute Laporan Insiden (non-menu)
    {
      path: 'insiden/create',
      name: 'insiden-create',
      component: () => import('./views/laporan/LaporanCreateView.vue'),
      meta: { roles: canCreateLaporan },
    },
    {
      path: 'insiden/:id',
      name: 'insiden-detail',
      component: () => import('./views/laporan/LaporanDetailView.vue'),
      meta: { roles: canAccessLaporan },
    },
  ],
} satisfies FrontendModule
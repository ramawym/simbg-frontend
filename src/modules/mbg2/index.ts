import { ruteMenu, type FrontendModule, type ModuleMenuItem } from '../../shared/module'

const rolesSekolah = ['ADMIN', 'KOORDINATOR_BGN', 'OPERATOR_SEKOLAH'] as const
const rolesPenerima = [...rolesSekolah, 'AHLI_GIZI'] as const
const menu = [
  { path: '', label: 'Beranda', roles: rolesPenerima },
  { path: 'sekolah', label: 'Sekolah', roles: [...rolesSekolah, 'KEPALA_SPPG'] },
  { path: 'rombel', label: 'Rombel', roles: rolesSekolah },
  { path: 'penerima-manfaat', label: 'Penerima Manfaat', roles: rolesPenerima },
  { path: 'penerima-manfaat/antrian-verifikasi', label: 'Antrian Verifikasi', roles: rolesSekolah },
  { path: 'penerima-manfaat/statistik', label: 'Statistik Pendataan', roles: rolesSekolah },
  { path: 'laporan-insiden', label: 'Laporan Insiden', roles: [...rolesPenerima, 'KEPALA_SPPG'] },
  { path: 'laporan-insiden/statistik', label: 'Statistik Insiden', roles: ['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG'] },
] satisfies ModuleMenuItem[]

export default {
  path: '/mbg2',
  label: 'MBG2',
  title: 'Sekolah dan Penerima',
  icon: 'i-lucide-school',
  menu,
  routes: ruteMenu(menu, { '': { name: 'mbg2-home', component: () => import('./views/HomeView.vue') } }),
} satisfies FrontendModule

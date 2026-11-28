import { ruteMenu, type FrontendModule, type ModuleMenuItem } from '../../shared/module'

const rolesAnggaran = ['ADMIN', 'KOORDINATOR_BGN'] as const
const rolesKlaim = [...rolesAnggaran, 'KEPALA_SPPG'] as const
const menu = [
  { path: '', label: 'Beranda', roles: rolesKlaim },
  { path: 'sekolah', label: 'Sekolah', roles: rolesKlaim },
  { path: 'anggaran', label: 'Anggaran', roles: rolesAnggaran },
  { path: 'klaim', label: 'Klaim', roles: rolesKlaim },
  { path: 'invoice', label: 'Invoice', roles: rolesKlaim },
  { path: 'statistik', label: 'Statistik Klaim dan Invoice', roles: rolesAnggaran },
  { path: 'denda-insiden', label: 'Denda Insiden', roles: [...rolesAnggaran, 'OPERATOR_SEKOLAH'] },
] satisfies ModuleMenuItem[]

export default {
  path: '/mbg5',
  label: 'MBG5',
  title: 'Anggaran dan Tagihan',
  icon: 'i-lucide-receipt-text',
  menu,
  routes: ruteMenu(menu, { '': { name: 'mbg5-home', component: () => import('./views/HomeView.vue') } }),
} satisfies FrontendModule

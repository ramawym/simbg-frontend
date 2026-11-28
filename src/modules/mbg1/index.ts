import { ruteMenu, type FrontendModule, type ModuleMenuItem } from '../../shared/module'

const rolesBeranda = ['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG', 'PETUGAS_SPPG', 'AHLI_GIZI'] as const
const menu = [
  { path: '', label: 'Beranda', roles: rolesBeranda },
  { path: 'kelompok-sasaran', label: 'Kelompok Sasaran', roles: rolesBeranda },
  { path: 'bahan-baku', label: 'Bahan Baku', roles: ['ADMIN', 'PETUGAS_SPPG', 'AHLI_GIZI'] },
  { path: 'resep', label: 'Resep', roles: ['ADMIN', 'KEPALA_SPPG', 'AHLI_GIZI'] },
  { path: 'menu-siklus', label: 'Menu Siklus', roles: ['ADMIN', 'KEPALA_SPPG', 'PETUGAS_SPPG', 'AHLI_GIZI'] },
  { path: 'statistik', label: 'Statistik Menu dan Biaya', roles: ['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG'] },
] satisfies ModuleMenuItem[]

export default {
  path: '/mbg1',
  label: 'MBG1',
  title: 'Dapur dan Menu',
  icon: 'i-lucide-cooking-pot',
  menu,
  routes: ruteMenu(menu, { '': { name: 'mbg1-home', component: () => import('./views/HomeView.vue') } }),
} satisfies FrontendModule

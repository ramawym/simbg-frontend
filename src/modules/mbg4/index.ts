import { ruteMenu, type FrontendModule, type ModuleMenuItem } from '../../shared/module'

const rolesPengadaan = ['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG', 'PETUGAS_SPPG'] as const
const rolesPersediaan = [...rolesPengadaan, 'AHLI_GIZI'] as const
const menu = [
  { path: '', label: 'Beranda', roles: rolesPengadaan },
  { path: 'dapur', label: 'Dapur', roles: rolesPengadaan },
  { path: 'bahan-baku', label: 'Bahan Baku', roles: rolesPengadaan },
  { path: 'pemasok', label: 'Pemasok', roles: rolesPengadaan },
  { path: 'pesanan-pembelian', label: 'Pesanan Pembelian', roles: rolesPengadaan },
  { path: 'penerimaan-barang', label: 'Penerimaan Barang', roles: rolesPengadaan },
  { path: 'persediaan', label: 'Persediaan', roles: rolesPersediaan },
  { path: 'mutasi-stok', label: 'Mutasi Stok', roles: rolesPengadaan },
  { path: 'masa-simpan', label: 'Masa Simpan', roles: rolesPengadaan },
  { path: 'pemakaian-bahan', label: 'Pemakaian Bahan', roles: rolesPersediaan },
] satisfies ModuleMenuItem[]

export default {
  path: '/mbg4',
  label: 'MBG4',
  title: 'Pengadaan dan Stok',
  icon: 'i-lucide-package',
  menu,
  routes: ruteMenu(menu, { '': { name: 'mbg4-home', component: () => import('./views/HomeView.vue') } }),
} satisfies FrontendModule

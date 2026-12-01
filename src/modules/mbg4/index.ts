import { ruteMenu, type FrontendModule, type ModuleMenuItem } from '../../shared/module'
import './legacy-style.css'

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
  { path: 'prioritas-masa-simpan', label: 'Masa Simpan', roles: rolesPengadaan },
  { path: 'pemakaian-bahan', label: 'Pemakaian Bahan', roles: rolesPersediaan },
] satisfies ModuleMenuItem[]

const page = (name: string) => () => import(`./views/${name}.vue`)

export default {
  path: '/mbg4',
  label: 'MBG4',
  title: 'Pengadaan dan Stok',
  icon: 'i-lucide-package',
  menu,
  routes: [
    ...ruteMenu(menu, {
    '': { name: 'mbg4-home', component: page('DashboardView') },
    dapur: { name: 'mbg4-dapur', component: page('ReferenceListView'), props: { type: 'dapur' } },
    'bahan-baku': { name: 'mbg4-bahan', component: page('ReferenceListView'), props: { type: 'bahan' } },
    pemasok: { name: 'mbg4-pemasok-list', component: page('PemasokListView') },
    'pesanan-pembelian': { name: 'mbg4-pesanan-list', component: page('PesananListView') },
    'penerimaan-barang': { name: 'mbg4-penerimaan-list', component: page('PenerimaanListView') },
    persediaan: { name: 'mbg4-persediaan-list', component: page('PersediaanView') },
    'mutasi-stok': { name: 'mbg4-mutasi-list', component: page('MutasiListView') },
    'prioritas-masa-simpan': { name: 'mbg4-priority', component: page('PrioritasView') },
    'pemakaian-bahan': { name: 'mbg4-pemakaian-list', component: page('PemakaianListView') },
    }),
    { path: 'pemasok/create', name: 'mbg4-pemasok-create', component: page('CreatePemasokView') },
    { path: 'pemasok/:id/update', name: 'mbg4-pemasok-update', component: page('EditPemasokView') },
    { path: 'pemasok/:id', name: 'mbg4-pemasok-detail', component: page('DetailPemasokView') },
    { path: 'pesanan-pembelian/create', name: 'mbg4-pesanan-create', component: page('CreatePesananView') },
    { path: 'pesanan-pembelian/:id/update', name: 'mbg4-pesanan-update', component: page('EditPesananView') },
    { path: 'pesanan-pembelian/:id', name: 'mbg4-pesanan-detail', component: page('DetailPesananView') },
    { path: 'penerimaan-barang/create', name: 'mbg4-penerimaan-create', component: page('CreatePenerimaanView') },
    { path: 'penerimaan-barang/:id', name: 'mbg4-penerimaan-detail', component: page('DetailPenerimaanView') },
    { path: 'persediaan/batch/:id', name: 'mbg4-batch-expired', component: page('ExpiredBatchView') },
    { path: 'persediaan/:dapurId/:bahanId', name: 'mbg4-persediaan-detail', component: page('PersediaanDetailView') },
    { path: 'mutasi-stok/adjustment', name: 'mbg4-mutasi-adjustment', component: page('AdjustmentView') },
    { path: 'pemakaian-bahan/create', name: 'mbg4-pemakaian-create', component: page('CreatePemakaianView') },
    { path: 'pemakaian-bahan/:id', name: 'mbg4-pemakaian-detail', component: page('DetailPemakaianView') },
    { path: 'akun', name: 'mbg4-akun-management', component: page('AkunManagementView') },
    { path: 'profil', name: 'mbg4-profile', component: page('ProfileView') },
  ],
} satisfies FrontendModule

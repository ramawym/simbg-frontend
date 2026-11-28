import type { FrontendModule, ModuleMenuItem } from '../../shared/module'
import { rolesAlokasi, rolesLaporan, rolesMbg3, rolesOperasional } from './services/session'

const menu = [
  { path: '', label: 'Beranda', roles: rolesMbg3 },
  { path: 'dapur', label: 'Dapur', roles: rolesOperasional },
  { path: 'sekolah', label: 'Sekolah', roles: rolesOperasional },
  { path: 'jadwal', label: 'Jadwal Distribusi', roles: rolesOperasional },
  { path: 'pengiriman', label: 'Pengiriman', roles: rolesOperasional },
  { path: 'pengiriman/antrian-konfirmasi', label: 'Antrian Konfirmasi', roles: rolesOperasional },
  { path: 'pengiriman/statistik', label: 'Statistik Distribusi', roles: rolesLaporan },
  { path: 'laporan/realisasi', label: 'Laporan Realisasi', roles: rolesLaporan },
  { path: 'riwayat', label: 'Audit Trail', roles: rolesLaporan },
  { path: 'pengiriman', label: 'Pengiriman Saya', roles: ['OPERATOR_SEKOLAH'] },
  { path: 'konfirmasi', label: 'Konfirmasi Penerimaan', roles: ['OPERATOR_SEKOLAH'] },
] satisfies ModuleMenuItem[]

export default {
  path: '/mbg3',
  label: 'MBG3',
  title: 'Distribusi Porsi',
  icon: 'i-lucide-truck',
  menu,
  routes: [
    {
      path: '',
      component: () => import('./components/AppLayout.vue'),
      children: [
        { path: 'profil', redirect: '/profile' },
        { path: '', component: () => import('./views/HomeView.vue') },
        { path: 'dapur', meta: { roles: rolesOperasional }, component: () => import('./views/DapurView.vue') },
        { path: 'dapur/create', meta: { roles: ['ADMIN'] }, component: () => import('./views/DapurView.vue') },
        { path: 'dapur/:id/update', meta: { roles: ['ADMIN'] }, component: () => import('./views/DapurView.vue') },
        { path: 'dapur/:id', meta: { roles: rolesOperasional }, component: () => import('./views/DapurView.vue') },
        { path: 'sekolah', component: () => import('./views/SekolahView.vue') },
        { path: 'sekolah/:id/update', meta: { roles: rolesLaporan }, component: () => import('./views/SekolahView.vue') },
        { path: 'sekolah/:id', component: () => import('./views/SekolahView.vue') },
        { path: 'jadwal', meta: { roles: rolesOperasional }, component: () => import('./views/JadwalView.vue') },
        { path: 'jadwal/create', meta: { roles: ['PETUGAS_SPPG'] }, component: () => import('./views/JadwalView.vue') },
        { path: 'jadwal/:id/update', meta: { roles: ['PETUGAS_SPPG'] }, component: () => import('./views/JadwalView.vue') },
        { path: 'jadwal/:id/batalkan', meta: { roles: ['KEPALA_SPPG'] }, component: () => import('./views/JadwalCancelView.vue') },
        { path: 'jadwal/:id/berita-acara', meta: { roles: rolesLaporan }, component: () => import('./views/BeritaAcaraView.vue') },
        { path: 'jadwal/:id', meta: { roles: rolesOperasional }, component: () => import('./views/JadwalView.vue') },
        { path: 'laporan/realisasi', meta: { roles: rolesLaporan }, component: () => import('./views/LaporanRealisasiView.vue') },
        { path: 'riwayat', meta: { roles: rolesLaporan }, component: () => import('./views/AuditRiwayatView.vue') },
        { path: 'pengiriman', component: () => import('./views/PengirimanView.vue') },
        { path: 'pengiriman/create', meta: { roles: rolesAlokasi }, component: () => import('./views/PengirimanView.vue') },
        { path: 'pengiriman/antrian-konfirmasi', meta: { roles: rolesOperasional }, component: () => import('./views/PengirimanView.vue') },
        { path: 'pengiriman/statistik', meta: { roles: rolesLaporan }, component: () => import('./views/StatisticsView.vue') },
        { path: 'pengiriman/:id/berangkat', meta: { roles: ['PETUGAS_SPPG'] }, component: () => import('./views/PengirimanActionView.vue') },
        { path: 'pengiriman/:id/gagal', meta: { roles: ['PETUGAS_SPPG'] }, component: () => import('./views/PengirimanActionView.vue') },
        { path: 'pengiriman/:id/update', meta: { roles: ['PETUGAS_SPPG'] }, component: () => import('./views/PengirimanView.vue') },
        { path: 'pengiriman/:id', component: () => import('./views/PengirimanView.vue') },
        { path: 'konfirmasi', meta: { roles: ['OPERATOR_SEKOLAH'] }, component: () => import('./views/KonfirmasiView.vue') },
      ],
    },
  ],
} satisfies FrontendModule

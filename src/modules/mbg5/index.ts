import type { RouteRecordRaw } from 'vue-router'
import { ruteMenu, type FrontendModule, type ModuleMenuItem } from '../../shared/module'

const rolesAnggaran = ['ADMIN', 'KOORDINATOR_BGN'] as const
const rolesKlaim = [...rolesAnggaran, 'KEPALA_SPPG'] as const
const rolesBuatKlaim = ['ADMIN', 'KEPALA_SPPG'] as const
const rolesDenda = [...rolesAnggaran, 'OPERATOR_SEKOLAH'] as const

const menu = [
  { path: '', label: 'Beranda', roles: rolesKlaim },
  { path: 'sekolah', label: 'Sekolah', roles: rolesKlaim },
  { path: 'anggaran', label: 'Anggaran', roles: rolesAnggaran },
  { path: 'budget-component', label: 'Komponen Anggaran', roles: rolesAnggaran },
  { path: 'klaim', label: 'Klaim', roles: rolesKlaim },
  { path: 'invoice', label: 'Invoice', roles: rolesKlaim },
  { path: 'statistik', label: 'Statistik Klaim dan Invoice', roles: rolesAnggaran },
  { path: 'denda-insiden', label: 'Denda Insiden', roles: rolesDenda },
] satisfies ModuleMenuItem[]

const menuRoutes = ruteMenu(menu, {
  '': { name: 'mbg5-home', component: () => import('./views/HomeView.vue') },
  sekolah: { name: 'mbg5-sekolah', component: () => import('./views/SekolahListView.vue') },
  anggaran: { name: 'mbg5-anggaran', component: () => import('./views/anggaran/AnggaranListView.vue') },
  'budget-component': {
    name: 'mbg5-bc-list',
    component: () => import('./views/budget-component/BudgetComponentListView.vue'),
  },
  klaim: { name: 'mbg5-claim-list', component: () => import('./views/claim/ClaimListView.vue') },
  invoice: {
    name: 'mbg5-invoice-list',
    component: () => import('./views/payment-invoice/PaymentInvoiceListView.vue'),
  },
  statistik: {
    name: 'mbg5-invoice-statistik',
    component: () => import('./views/payment-invoice/StatistikInvoiceView.vue'),
  },
  'denda-insiden': {
    name: 'mbg5-denda-insiden',
    component: () => import('./views/denda-insiden/DendaInsidenView.vue'),
  },
})

const featureRoutes: RouteRecordRaw[] = [
  {
    path: 'anggaran/tambah',
    name: 'mbg5-anggaran-create',
    component: () => import('./views/anggaran/AnggaranCreateView.vue'),
    meta: { roles: [...rolesAnggaran] },
  },
  {
    path: 'anggaran/:id',
    name: 'mbg5-anggaran-detail',
    component: () => import('./views/anggaran/AnggaranDetailView.vue'),
    meta: { roles: [...rolesAnggaran] },
  },
  {
    path: 'budget-component/tambah',
    name: 'mbg5-bc-create',
    component: () => import('./views/budget-component/BudgetComponentCreateView.vue'),
    meta: { roles: [...rolesAnggaran] },
  },
  {
    path: 'budget-component/:id',
    name: 'mbg5-bc-detail',
    component: () => import('./views/budget-component/BudgetComponentDetailView.vue'),
    meta: { roles: [...rolesAnggaran] },
  },
  {
    path: 'budget-component/:id/edit',
    name: 'mbg5-bc-edit',
    component: () => import('./views/budget-component/BudgetComponentEditView.vue'),
    meta: { roles: [...rolesAnggaran] },
  },
  {
    path: 'klaim/tambah',
    name: 'mbg5-claim-create',
    component: () => import('./views/claim/ClaimCreateView.vue'),
    meta: { roles: [...rolesBuatKlaim] },
  },
  {
    path: 'klaim/:id',
    name: 'mbg5-claim-detail',
    component: () => import('./views/claim/ClaimDetailView.vue'),
    meta: { roles: [...rolesKlaim] },
  },
  {
    path: 'klaim/:id/edit',
    name: 'mbg5-claim-edit',
    component: () => import('./views/claim/ClaimEditView.vue'),
    meta: { roles: [...rolesBuatKlaim] },
  },
  { path: 'claim', redirect: '/mbg5/klaim', meta: { roles: [...rolesKlaim] } },
  {
    path: 'claim-item',
    name: 'mbg5-ci-list',
    component: () => import('./views/claim-item/ClaimItemListView.vue'),
    meta: { roles: [...rolesKlaim] },
  },
  {
    path: 'claim-item/tambah',
    name: 'mbg5-ci-create',
    component: () => import('./views/claim-item/ClaimItemCreateView.vue'),
    meta: { roles: [...rolesBuatKlaim] },
  },
  {
    path: 'claim-item/:id',
    name: 'mbg5-ci-detail',
    component: () => import('./views/claim-item/ClaimItemDetailView.vue'),
    meta: { roles: [...rolesKlaim] },
  },
  {
    path: 'claim-item/:id/edit',
    name: 'mbg5-ci-edit',
    component: () => import('./views/claim-item/ClaimItemEditView.vue'),
    meta: { roles: [...rolesBuatKlaim] },
  },
  {
    path: 'invoice/tambah',
    name: 'mbg5-invoice-create',
    component: () => import('./views/payment-invoice/PaymentInvoiceCreateView.vue'),
    meta: { roles: [...rolesAnggaran] },
  },
  {
    path: 'invoice/statistik',
    redirect: '/mbg5/statistik',
    meta: { roles: [...rolesAnggaran] },
  },
  {
    path: 'invoice/:id',
    name: 'mbg5-invoice-detail',
    component: () => import('./views/payment-invoice/PaymentInvoiceDetailView.vue'),
    meta: { roles: [...rolesKlaim] },
  },
  {
    path: 'denda-insiden/:id',
    name: 'mbg5-denda-insiden-detail',
    component: () => import('./views/denda-insiden/DendaInsidenDetailView.vue'),
    meta: { roles: [...rolesDenda] },
  },
]

export default {
  path: '/mbg5',
  label: 'MBG5',
  title: 'Anggaran dan Tagihan',
  icon: 'i-lucide-receipt-text',
  menu,
  routes: [
    {
      path: '',
      component: () => import('./ModuleView.vue'),
      children: [...menuRoutes, ...featureRoutes],
    },
  ],
} satisfies FrontendModule

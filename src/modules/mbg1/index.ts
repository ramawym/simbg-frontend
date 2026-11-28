import type { RouteRecordRaw } from 'vue-router'
import { ruteMenu, type FrontendModule, type ModuleMenuItem } from '../../shared/module'
import { accessRoles } from './services/access'

const rolesBeranda = [
  'ADMIN',
  'KOORDINATOR_BGN',
  'KEPALA_SPPG',
  'PETUGAS_SPPG',
  'AHLI_GIZI',
] as const
export const menu = [
  { path: '', label: 'Beranda', roles: rolesBeranda },
  { path: 'kelompok-sasaran', label: 'Kelompok Sasaran', roles: rolesBeranda },
  { path: 'bahan-baku', label: 'Bahan Baku', roles: ['ADMIN', 'PETUGAS_SPPG', 'AHLI_GIZI'] },
  { path: 'resep', label: 'Resep', roles: ['ADMIN', 'KEPALA_SPPG', 'AHLI_GIZI'] },
  {
    path: 'menu-siklus',
    label: 'Menu Siklus',
    roles: ['ADMIN', 'KEPALA_SPPG', 'PETUGAS_SPPG', 'AHLI_GIZI'],
  },
  {
    path: 'statistik',
    label: 'Statistik Menu dan Biaya',
    roles: ['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG'],
  },
] satisfies ModuleMenuItem[]

const list = () => import('./views/ListView.vue')
const detail = () => import('./views/DetailView.vue')
const bahanForm = () => import('./views/BahanForm.vue')
const resepForm = () => import('./views/ResepForm.vue')
const pages = ruteMenu(menu, {
  '': { name: 'mbg1-home', component: () => import('./views/HomeView.vue') },
  'kelompok-sasaran': { component: () => import('./views/KelompokView.vue') },
  'bahan-baku': { component: list },
  resep: { component: list },
  'menu-siklus': { component: list },
  statistik: { component: () => import('./views/StatistikView.vue') },
}).map((route): RouteRecordRaw => {
  if (route.path === 'menu-siklus' || route.path === 'bahan-baku' || route.path === 'resep') {
    return {
      path: route.path,
      component: list,
      props: { kind: route.path === 'menu-siklus' ? 'menu' : route.path },
      meta: route.meta,
    }
  }
  return route
})

const featureRoutes: RouteRecordRaw[] = [
  { path: 'bahan-baku/create', component: bahanForm, meta: { roles: accessRoles.writeBahan } },
  { path: 'bahan-baku/:id/update', component: bahanForm, meta: { roles: accessRoles.writeBahan } },
  {
    path: 'bahan-baku/:id',
    component: detail,
    props: { kind: 'bahan-baku' },
    meta: { roles: accessRoles.readBahanDetail },
  },
  { path: 'resep/create', component: resepForm, meta: { roles: accessRoles.writeResep } },
  {
    path: 'resep/:id/update',
    component: resepForm,
    props: { mode: 'general' },
    meta: { roles: accessRoles.writeResep },
  },
  {
    path: 'resep/:id/update-bahan',
    component: resepForm,
    props: { mode: 'ingredients' },
    meta: { roles: accessRoles.writeResep },
  },
  {
    path: 'resep/:id',
    component: detail,
    props: { kind: 'resep' },
    meta: { roles: accessRoles.readResep },
  },
  {
    path: 'menu-siklus/create',
    component: () => import('./views/MenuForm.vue'),
    meta: { roles: accessRoles.writeMenu },
  },
  {
    path: 'menu-siklus/:id/ajukan',
    component: detail,
    props: { kind: 'menu', action: 'ajukan' },
    meta: { roles: accessRoles.writeMenu },
  },
  {
    path: 'menu-siklus/:id/review',
    component: detail,
    props: { kind: 'menu', action: 'review' },
    meta: { roles: accessRoles.reviewMenu },
  },
  {
    path: 'menu-siklus/:id',
    component: detail,
    props: { kind: 'menu' },
    meta: { roles: accessRoles.readMenu },
  },
]

export default {
  path: '/mbg1',
  label: 'MBG1',
  title: 'Dapur dan Menu',
  icon: 'i-lucide-cooking-pot',
  menu,
  routes: [
    {
      path: '',
      component: () => import('./ModuleView.vue'),
      children: [...pages, ...featureRoutes],
    },
  ],
} satisfies FrontendModule

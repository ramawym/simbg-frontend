import type { RouteRecordRaw } from 'vue-router'
import { ruteMenu, type FrontendModule, type ModuleMenuItem } from '../../shared/module'
import { roles } from '../../shared/session'

export const loginRoute = {
  path: '/login',
  alias: '/mbg3/login',
  name: 'login',
  component: () => import('./views/LoginView.vue'),
} satisfies RouteRecordRaw

const menu = [
  { path: '', label: 'Profil', roles },
  { path: 'akun', label: 'Kelola Akun', roles: ['ADMIN'] },
] satisfies ModuleMenuItem[]

const halamanAkun = () => import('./views/AkunView.vue')

export default {
  path: '/profile',
  label: 'Profile',
  title: 'Profil Akun',
  icon: 'i-lucide-circle-user-round',
  menu,
  routes: [
    ...ruteMenu(menu, {
      '': { name: 'profile-home', component: () => import('./views/ProfileView.vue') },
      akun: { name: 'profile-akun', component: halamanAkun },
    }),
    { path: 'akun/:id', name: 'profile-detail-akun', component: halamanAkun, meta: { roles: ['ADMIN'] } },
  ],
} satisfies FrontendModule

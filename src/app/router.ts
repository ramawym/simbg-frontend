import { createRouter, createWebHistory } from 'vue-router'
import { loginRoute } from '../modules/profile'
import { aturPenangananAkses } from '../shared/apiClient'
import { akunSesi, hapusSesi, type Role } from '../shared/session'
import { modules } from './modules'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    roles?: readonly Role[]
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: () => import('./HomeView.vue') },
    loginRoute,
    { path: '/403', alias: '/mbg3/403', name: 'akses-ditolak', component: () => import('./ForbiddenView.vue') },
    ...modules.map(({ path, menu, routes }) => ({
      path,
      meta: { requiresAuth: true, roles: [...new Set(menu.flatMap((item) => item.roles))] },
      children: routes,
    })),
    { path: '/:pathMatch(.*)*', component: () => import('./NotFoundView.vue') },
  ],
})

router.beforeEach((to) => {
  const akun = akunSesi.value
  if (to.name === 'login') return akun ? { path: '/', replace: true } : true
  if (!to.matched.some(({ meta }) => meta.requiresAuth)) return true
  if (!akun) return { name: 'login', query: { redirect: to.fullPath }, replace: true }
  if (to.matched.some(({ meta }) => meta.roles && !meta.roles.includes(akun.role))) {
    return { name: 'akses-ditolak', replace: true }
  }
  return true
})

aturPenangananAkses((status) => {
  if (status === 401) {
    const redirect = router.currentRoute.value.fullPath
    hapusSesi()
    void router.replace({ name: 'login', query: { sesi: 'berakhir', redirect } })
  } else if (akunSesi.value) {
    void router.replace({ name: 'akses-ditolak' })
  }
})

export default router

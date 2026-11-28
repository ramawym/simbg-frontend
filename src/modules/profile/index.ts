import { ruteMenu, type FrontendModule } from '../../shared/module'
import { roles } from '../../shared/session'

export const loginRoute = {
  path: '/login',
  alias: '/mbg3/login',
  name: 'login',
  component: () => import('../../shared/ModulePlaceholderView.vue'),
  props: { title: 'Masuk ke SIMBG' },
}

const menu = [{ path: '', label: 'Profil', roles }]
export default {
  path: '/profile', label: 'Profile', title: 'Profil Akun',
  icon: 'i-lucide-circle-user-round', menu, routes: ruteMenu(menu),
} satisfies FrontendModule

import { ruteMenu, type FrontendModule } from '../../shared/module'
import { roles } from '../../shared/session'

const rolesMbg3 = roles.filter((role) => role !== 'AHLI_GIZI')
const menu = [{ path: '', label: 'Distribusi Porsi', roles: rolesMbg3 }]
export default {
  path: '/mbg3', label: 'MBG3', title: 'Distribusi Porsi',
  icon: 'i-lucide-truck', menu, routes: ruteMenu(menu),
} satisfies FrontendModule

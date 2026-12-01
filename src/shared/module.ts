import type { AsyncComponentLoader } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import type { IconName } from './icon-names'
import type { Role } from './session'

export interface ModuleMenuItem {
  path: string
  label: string
  roles: readonly Role[]
}

export interface FrontendModule {
  path: `/${string}`
  label: string
  title: string
  icon: IconName
  menu: readonly ModuleMenuItem[]
  routes: RouteRecordRaw[]
}

export function ruteMenu(
  menu: readonly ModuleMenuItem[],
  pages: Record<string, { name?: string; component: AsyncComponentLoader; props?: Record<string, unknown> }> = {},
): RouteRecordRaw[] {
  const rolesModul = [...new Set(menu.flatMap((item) => item.roles))]

  return menu.map(({ path, label, roles }) => {
    const page = pages[path]
    if (path === '' && page && rolesModul.some((role) => !roles.includes(role))) {
      return {
        path,
        name: page.name,
        component: () => import('./ModuleLandingView.vue'),
        props: { menu, rolesBeranda: roles, loadHome: page.component },
        meta: { roles: rolesModul },
      }
    }

    return {
      path,
      name: page?.name,
      component: page?.component ?? (() => import('./ModulePlaceholderView.vue')),
      props: page?.props ?? (page ? undefined : { title: label }),
      meta: { roles },
    }
  })
}

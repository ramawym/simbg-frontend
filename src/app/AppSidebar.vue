<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '../shared/AppIcon.vue'
import { pesanLayanan } from '../shared/apiClient'
import { akunSesi, hapusSesi } from '../shared/session'
import { modules } from './modules'

const props = defineProps<{ activePath: string }>()
const emit = defineEmits<{ navigate: [] }>()
const route = useRoute()
const router = useRouter()
const sidebarId = useId()
const expandedPath = ref<string | null>(props.activePath)

const navigation = computed(() => {
  const role = akunSesi.value?.role
  if (!role) return []
  return modules.filter((module) => module.menu.some((item) => item.roles.includes(role))).map((module) => ({
    ...module,
    links: module.menu
      .filter((item) => item.path && item.roles.includes(role))
      .map(({ path, label }) => ({ label, to: `${module.path}/${path}` })),
  }))
})

const moduleGroups = computed(() => navigation.value.filter(({ path }) => path !== '/profile'))
const profile = computed(() => navigation.value.find(({ path }) => path === '/profile'))

const activeLink = computed(() => {
  const group = navigation.value.find((module) => module.path === props.activePath)
  return group?.links
    .filter(({ to }) => to === route.path || route.path.startsWith(`${to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to
})

watch(() => props.activePath, (path) => {
  expandedPath.value = path
})

function bukaBeranda(path: string) {
  expandedPath.value = path
  emit('navigate')
}

function keluar() {
  hapusSesi()
  pesanLayanan.value = ''
  emit('navigate')
  void router.replace({ name: 'login' })
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div class="flex h-20 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4">
      <RouterLink
        to="/"
        class="flex items-center gap-3 rounded-md text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bgn-gold"
        @click="emit('navigate')"
      >
        <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-bgn-gold text-bgn-navy">
          <AppIcon name="i-lucide-utensils" class="size-5" />
        </span>
        <span>
          <span class="block text-base font-semibold">SIMBG A02</span>
          <span class="block text-xs text-bgn-sky">Makan Bergizi Gratis</span>
        </span>
      </RouterLink>
      <slot name="actions" />
    </div>

    <nav aria-label="Modul SIMBG" class="simbg-scroll flex-1 overflow-y-auto px-4 py-5" data-scroll-theme="dark">
      <ul class="space-y-1">
        <li>
          <RouterLink
            to="/"
            class="flex min-h-11 items-center gap-2.5 rounded-md px-3 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-bgn-gold"
            exact-active-class="bg-bgn-sky !text-bgn-navy hover:!bg-bgn-sky"
            @click="emit('navigate')"
          >
            <AppIcon name="i-lucide-layout-dashboard" class="size-5 shrink-0" />
            Beranda
          </RouterLink>
        </li>
        <li v-if="!akunSesi">
          <RouterLink
            :to="{ name: 'login' }"
            class="flex min-h-11 items-center gap-2.5 rounded-md px-3 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-bgn-gold"
            exact-active-class="bg-bgn-sky !text-bgn-navy hover:!bg-bgn-sky"
            @click="emit('navigate')"
          >
            <AppIcon name="i-lucide-circle-user-round" class="size-5 shrink-0" />
            Masuk
          </RouterLink>
        </li>

        <li v-for="group in moduleGroups" :key="group.path">
          <div
            class="flex items-stretch rounded-md text-slate-200"
            :class="{ 'bg-white/10 text-bgn-sky': activePath === group.path }"
          >
            <RouterLink
              :to="group.path"
              class="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-md px-3 text-sm font-medium hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-bgn-gold"
              @click="bukaBeranda(group.path)"
            >
              <AppIcon :name="group.icon" class="size-5 shrink-0" />
              <span class="min-w-0 flex-1 truncate">{{ group.title }}</span>
              <span class="shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] font-semibold ring ring-current/25">
                {{ group.label }}
              </span>
            </RouterLink>
            <button
              v-if="group.links.length"
              type="button"
              class="grid w-10 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-bgn-gold"
              :aria-label="`Submenu ${group.title}`"
              :aria-expanded="expandedPath === group.path"
              :aria-controls="`${sidebarId}-${group.label}`"
              @click="expandedPath = expandedPath === group.path ? null : group.path"
            >
              <AppIcon
                name="i-lucide-chevron-down"
                class="size-4 transition-transform motion-reduce:transition-none"
                :class="{ 'rotate-180': expandedPath === group.path }"
              />
            </button>
          </div>

          <ul
            v-if="group.links.length"
            v-show="expandedPath === group.path"
            :id="`${sidebarId}-${group.label}`"
            class="ms-5 mt-1 space-y-0.5 border-s border-white/15 ps-3"
          >
            <li v-for="link in group.links" :key="link.to">
              <RouterLink
                :to="link.to"
                class="block rounded-md px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-bgn-gold"
                :class="activeLink === link.to ? 'bg-bgn-sky font-semibold text-bgn-navy' : 'text-slate-200 hover:bg-white/10 hover:text-white'"
                @click="emit('navigate')"
              >
                {{ link.label }}
              </RouterLink>
            </li>
          </ul>
        </li>
      </ul>
    </nav>

    <nav v-if="akunSesi && profile" aria-label="Akun pengguna" class="shrink-0 space-y-1 border-t border-white/10 px-4 py-3 text-sm">
      <RouterLink
        :to="profile.path"
        class="flex items-center gap-2.5 rounded-md px-3 py-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-bgn-gold"
        :class="{ 'bg-white/10 text-bgn-sky': activePath === profile.path }"
        @click="emit('navigate')"
      >
        <AppIcon :name="profile.icon" class="size-5 shrink-0" />
        <span class="min-w-0">
          <span class="block font-semibold">Profil</span>
          <span class="block truncate text-xs text-bgn-sky">{{ akunSesi.nama }} · {{ akunSesi.roleLabel }}</span>
        </span>
      </RouterLink>
      <RouterLink
        v-for="link in profile.links"
        :key="link.to"
        :to="link.to"
        class="block rounded-md px-3 py-2 focus-visible:outline-2 focus-visible:outline-bgn-gold"
        :class="activeLink === link.to ? 'bg-bgn-sky font-semibold text-bgn-navy' : 'text-slate-200 hover:bg-white/10 hover:text-white'"
        @click="emit('navigate')"
      >
        {{ link.label }}
      </RouterLink>
      <button
        type="button"
        class="w-full cursor-pointer rounded-md px-3 py-2 text-start text-slate-200 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-bgn-gold"
        @click="keluar"
      >
        Keluar
      </button>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppIcon from '../shared/AppIcon.vue'
import { pesanLayanan } from '../shared/apiClient'
import { akunSesi } from '../shared/session'
import AppSidebar from './AppSidebar.vue'
import { modules } from './modules'

const route = useRoute()
const tampilkanHeaderModul = computed(() => route.path !== '/' && route.name !== 'login')
const activeModule = computed(() =>
  modules.find((module) => route.matched.some(({ path }) => path === module.path)),
)
const activePath = computed(() => activeModule.value?.path ?? route.path)
const navigationDialog = useTemplateRef<HTMLDialogElement>('navigationDialog')
const navigationOpen = ref(false)
let desktop: MediaQueryList | undefined

function openNavigation() {
  const dialog = navigationDialog.value
  if (dialog && !dialog.open) {
    dialog.showModal()
    navigationOpen.value = true
  }
}

function closeNavigation() {
  navigationDialog.value?.close()
  navigationOpen.value = false
}

function onDesktopChange(event: MediaQueryListEvent) {
  if (event.matches) closeNavigation()
}

watch(() => route.fullPath, closeNavigation)

onMounted(() => {
  desktop = window.matchMedia('(min-width: 64rem)')
  desktop.addEventListener('change', onDesktopChange)
})

onBeforeUnmount(() => desktop?.removeEventListener('change', onDesktopChange))
</script>

<template>
  <div class="flex h-dvh overflow-hidden bg-slate-50 print:block print:h-auto print:overflow-visible">
    <aside v-if="akunSesi" class="hidden w-68 shrink-0 bg-bgn-navy text-white lg:block print:hidden">
      <AppSidebar :active-path="activePath" />
    </aside>

    <dialog
      v-if="akunSesi"
      id="mobile-navigation"
      ref="navigationDialog"
      aria-label="Navigasi modul SIMBG"
      class="fixed inset-y-0 right-auto left-0 m-0 h-dvh max-h-none w-80 max-w-[calc(100vw-2rem)] bg-bgn-navy p-0 text-white backdrop:bg-slate-950/45 lg:hidden"
      @click.self="closeNavigation"
      @close="navigationOpen = false"
    >
      <AppSidebar :active-path="activePath" @navigate="closeNavigation">
        <template #actions>
          <button
            type="button"
            class="rounded-md p-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-bgn-gold"
            aria-label="Tutup navigasi modul"
            autofocus
            @click="closeNavigation"
          >
            <AppIcon name="i-lucide-x" class="size-5" />
          </button>
        </template>
      </AppSidebar>
    </dialog>

    <div class="flex min-w-0 flex-1 flex-col print:block">
      <header
        v-if="akunSesi"
        :class="tampilkanHeaderModul
          ? 'flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 print:hidden'
          : 'flex shrink-0 items-center px-4 pt-3 lg:hidden print:hidden'"
      >
        <button
          type="button"
          class="-ml-2 rounded-md p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-bgn-navy lg:hidden"
          aria-label="Buka navigasi modul"
          aria-controls="mobile-navigation"
          :aria-expanded="navigationOpen"
          @click="openNavigation"
        >
          <AppIcon name="i-lucide-panel-left-open" class="size-5" />
        </button>
        <span v-if="tampilkanHeaderModul" class="truncate font-semibold text-slate-900">{{ activeModule?.title ?? 'Operasional MBG' }}</span>
      </header>

      <div class="simbg-scroll min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 print:overflow-visible print:p-0">
        <main class="mx-auto w-full" :class="{ 'max-w-7xl': route.path !== '/' }">
          <div v-if="akunSesi && pesanLayanan" class="simbg-alert mb-5 flex items-center justify-between gap-3" data-tone="warning" role="alert">
            <span>{{ pesanLayanan }}</span>
            <button type="button" class="cursor-pointer font-semibold" @click="pesanLayanan = ''">Tutup</button>
          </div>
          <RouterView />
        </main>
      </div>
    </div>
  </div>
</template>

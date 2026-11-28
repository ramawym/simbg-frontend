<script setup lang="ts">
import { computed, defineAsyncComponent, type AsyncComponentLoader } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ModuleMenuItem } from './module'
import { akunSesi, type Role } from './session'

const props = defineProps<{
  menu: readonly ModuleMenuItem[]
  rolesBeranda: readonly Role[]
  loadHome: AsyncComponentLoader
}>()

const Home = defineAsyncComponent(props.loadHome)
const route = useRoute()
const role = computed(() => akunSesi.value?.role)
const links = computed(() => {
  const akunRole = role.value
  if (!akunRole) return []
  const basePath = route.path.replace(/\/$/, '')
  return props.menu
    .filter((item) => item.path && item.roles.includes(akunRole))
    .map(({ path, label }) => ({ label, to: `${basePath}/${path}` }))
})
</script>

<template>
  <Home v-if="role && rolesBeranda.includes(role)" />
  <section v-else class="simbg-card space-y-4 p-6">
    <h1>Beranda</h1>
    <ul class="flex flex-wrap gap-2">
      <li v-for="link in links" :key="link.to">
        <RouterLink :to="link.to" class="simbg-button" data-variant="secondary">
          {{ link.label }}
        </RouterLink>
      </li>
    </ul>
  </section>
</template>

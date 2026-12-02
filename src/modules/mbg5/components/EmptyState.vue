<script setup lang="ts">
import AppIcon from '../../../shared/AppIcon.vue'

withDefaults(
  defineProps<{
    title?: string
    description?: string
  }>(),
  {
    title: 'Tidak ada data',
    description: 'Belum ada data yang tersedia untuk ditampilkan saat ini.',
  },
)
</script>

<template>
  <div class="simbg-card p-8 text-center">
    <div class="mx-auto mb-3 grid size-11 place-items-center rounded-lg bg-bgn-sky/40 text-simbg-primary">
      <AppIcon name="i-lucide-package" class="size-5" />
    </div>
    <h3 class="text-base font-semibold text-simbg-text">{{ title }}</h3>
    <p class="mx-auto mt-1 max-w-md text-sm text-simbg-muted">{{ description }}</p>
  </div>
</template>

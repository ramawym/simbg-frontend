<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AppIcon from '../../../shared/AppIcon.vue'

withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    backTo?: string
    backLabel?: string
  }>(),
  {
    subtitle: undefined,
    backTo: undefined,
    backLabel: 'Kembali',
  },
)
</script>

<template>
  <header class="flex flex-wrap items-end justify-between gap-4 border-b border-simbg-border pb-4">
    <div class="min-w-0">
      <RouterLink
        v-if="backTo"
        :to="backTo"
        class="simbg-button mb-2 -ms-2.5"
        data-variant="ghost"
      >
        <AppIcon name="i-lucide-arrow-right" class="size-4 rotate-180" />
        {{ backLabel }}
      </RouterLink>
      <div class="flex flex-wrap items-center gap-2.5">
        <h1 class="text-simbg-primary">{{ title }}</h1>
        <slot name="badges" />
      </div>
      <p v-if="subtitle" class="mt-1 text-sm text-simbg-muted">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>
  </header>
</template>

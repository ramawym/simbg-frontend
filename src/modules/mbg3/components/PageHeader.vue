<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AppIcon from '../../../shared/AppIcon.vue'

defineProps<{ title: string; subtitle?: string; actionLabel?: string; backTo?: string }>()
defineEmits<{ action: [] }>()
</script>
<template>
  <header class="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-simbg-border pb-4">
    <div class="min-w-0">
      <RouterLink v-if="backTo" :to="backTo" class="simbg-button mb-2 -ms-2.5" data-variant="ghost">
        <AppIcon name="i-lucide-arrow-right" class="size-4 rotate-180" />
        Kembali
      </RouterLink>
      <h1 class="text-simbg-primary">{{ title }}</h1>
      <p v-if="subtitle" class="mt-1 text-sm text-simbg-muted">{{ subtitle }}</p>
    </div>
    <slot name="action" />
    <button v-if="actionLabel" type="button" @click="$emit('action')" class="simbg-button">
      {{ actionLabel }}
    </button>
  </header>
</template>

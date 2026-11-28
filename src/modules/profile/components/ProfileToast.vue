<script setup lang="ts">
import { watch } from 'vue'
import AppIcon from '../../../shared/AppIcon.vue'

const props = defineProps<{ pesan: string; tone: 'success' | 'danger' }>()
const emit = defineEmits<{ tutup: [] }>()

watch(() => [props.pesan, props.tone], (_, __, cleanup) => {
  if (!props.pesan || props.tone === 'danger') return
  const timer = window.setTimeout(() => emit('tutup'), 5000)
  cleanup(() => window.clearTimeout(timer))
}, { immediate: true })
</script>

<template>
  <div
    v-if="pesan"
    class="simbg-alert fixed end-4 top-20 z-30 flex w-[min(25rem,calc(100%-2rem))] items-start justify-between gap-3 shadow-lg"
    :data-tone="tone"
    :role="tone === 'danger' ? 'alert' : 'status'"
  >
    <span>{{ pesan }}</span>
    <button type="button" class="shrink-0 cursor-pointer rounded-sm focus-visible:outline-2" aria-label="Tutup notifikasi" @click="emit('tutup')">
      <AppIcon name="i-lucide-x" class="size-5" />
    </button>
  </div>
</template>

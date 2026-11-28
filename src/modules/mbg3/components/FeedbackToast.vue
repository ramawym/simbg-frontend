<script setup lang="ts">
defineProps<{ error?: string; success?: string }>()
defineEmits<{ dismissError: []; dismissSuccess: [] }>()
</script>

<template>
  <div class="pointer-events-none fixed right-4 top-20 z-50 grid w-[min(26rem,calc(100vw-2rem))] gap-2">
    <div
      v-if="error"
      role="alert"
      class="simbg-alert pointer-events-auto flex items-start justify-between gap-4 shadow-lg"
      data-tone="danger"
    >
      <span>{{ error }}</span>
      <button
        type="button"
        class="shrink-0 cursor-pointer rounded-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2"
        aria-label="Tutup pesan error"
        @click="$emit('dismissError')"
      >
        Tutup
      </button>
    </div>
    <div
      v-if="success"
      role="status"
      class="simbg-alert pointer-events-auto flex items-start justify-between gap-4 shadow-lg"
      data-tone="success"
    >
      <span>{{ success }}</span>
      <button
        type="button"
        class="shrink-0 cursor-pointer rounded-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2"
        aria-label="Tutup pesan sukses"
        @click="$emit('dismissSuccess')"
      >
        Tutup
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    text?: string
  }>(),
  {
    text: 'Memuat data...',
  },
)
</script>

<template>
  <div role="status" class="simbg-card p-8 text-center text-sm text-simbg-muted">
    <div class="mx-auto mb-2.5 size-6 animate-spin rounded-full border-2 border-slate-200 border-t-simbg-primary" />
    <p>{{ text }}</p>
  </div>
</template>

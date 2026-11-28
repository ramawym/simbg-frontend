<script setup lang="ts">
import { computed } from 'vue'
import { labelStatus } from '../services/api'

const props = defineProps<{ status?: string }>()
const label = computed(() => (props.status ? labelStatus(props.status) : '—'))

const tones: Record<string, string> = {
  Aktif: 'success',
  Selesai: 'success',
  Diterima: 'success',
  'Diterima Sebagian': 'warning',
  Draf: 'warning',
  Dijadwalkan: 'info',
  'Dalam Perjalanan': 'info',
  Final: 'brand',
  Dibatalkan: 'danger',
  Gagal: 'danger',
  Kedaluwarsa: 'danger',
  Ditolak: 'danger',
}
const tone = computed(() => (Object.hasOwn(tones, label.value) ? tones[label.value] : undefined))
</script>
<template>
  <span class="simbg-badge" :data-tone="tone">
    {{ label }}
  </span>
</template>

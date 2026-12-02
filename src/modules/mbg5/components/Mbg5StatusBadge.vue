<script setup lang="ts">
import { computed } from 'vue'
import { normalizeClaimStatus } from '../utils/format'

type BadgeTone = 'neutral' | 'brand' | 'success' | 'info' | 'warning' | 'danger'

const props = withDefaults(
  defineProps<{
    status?: string | number | null
    kind?: 'anggaran' | 'sekolah' | 'claim' | 'invoice' | 'denda' | 'insiden' | 'rate'
  }>(),
  {
    status: null,
    kind: undefined,
  },
)

const resolved = computed<{ label: string; tone: BadgeTone }>(() => {
  if (props.kind === 'claim') {
    const normalized = normalizeClaimStatus(props.status)
    switch (normalized) {
      case 'DISETUJUI':
        return { label: 'Disetujui', tone: 'success' }
      case 'DITOLAK':
        return { label: 'Ditolak', tone: 'danger' }
      case 'DIBATALKAN':
        return { label: 'Dibatalkan', tone: 'neutral' }
      case 'DIVERIFIKASI':
        return { label: 'Diverifikasi', tone: 'info' }
      default:
        return { label: 'Diajukan', tone: 'warning' }
    }
  }

  const raw = String(props.status ?? '').trim()
  const upper = raw.toUpperCase()
  if (!raw) return { label: '-', tone: 'neutral' }

  if (upper === 'AKTIF' || upper === 'LUNAS' || upper === 'DIBAYAR' || upper === 'TERSEDIA') {
    const labels: Record<string, string> = {
      AKTIF: 'Aktif',
      LUNAS: 'Lunas',
      DIBAYAR: 'Dibayar',
      TERSEDIA: 'Tersedia',
    }
    return { label: labels[upper] || raw, tone: 'success' }
  }

  if (upper === 'NONAKTIF' || upper === 'DIBATALKAN') {
    return { label: upper === 'NONAKTIF' ? 'Nonaktif' : 'Dibatalkan', tone: 'danger' }
  }

  if (upper === 'BELUM_DIBAYAR') {
    return { label: 'Belum Dibayar', tone: 'danger' }
  }

  if (upper === 'DIBAYAR_SEBAGIAN' || upper === 'DITETAPKAN' || upper === 'DILAPORKAN') {
    const labels: Record<string, string> = {
      DIBAYAR_SEBAGIAN: 'Dibayar Sebagian',
      DITETAPKAN: 'Ditetapkan',
      DILAPORKAN: 'Dilaporkan',
    }
    return { label: labels[upper] || raw, tone: 'warning' }
  }

  if (upper === 'DITINJAU' || upper === 'SELESAI') {
    return { label: upper === 'DITINJAU' ? 'Ditinjau' : 'Selesai', tone: 'info' }
  }

  if (upper === 'PER_PORSI' || upper === 'PER_HARI' || upper === 'TOTAL') {
    return { label: upper, tone: 'info' }
  }

  return { label: raw, tone: 'neutral' }
})
</script>

<template>
  <span
    class="simbg-badge"
    :data-tone="resolved.tone === 'neutral' ? undefined : resolved.tone"
  >
    {{ resolved.label }}
  </span>
</template>

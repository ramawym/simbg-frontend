<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { akunSesi } from '../../../shared/session'
import { menu } from '../index'
import { api, errorMessage, rupiah } from '../services/api'
import type { Ringkasan } from '../types'

const summary = ref<Ringkasan>()
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    summary.value = await api<Ringkasan>('/home')
  } catch (cause) {
    error.value = errorMessage(cause)
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="page-heading">
    <div>
      <h1>Dapur dan Menu</h1>
      <p class="mt-1 text-sm text-simbg-muted">
        Kelola bahan baku, resep, dan persetujuan menu siklus.
      </p>
    </div>
  </div>
  <div
    v-if="error"
    class="simbg-alert mb-4 flex items-center justify-between gap-3"
    data-tone="danger"
    role="alert"
  >
    {{ error }}
    <button class="simbg-button" data-variant="secondary" type="button" @click="load">
      Coba lagi
    </button>
  </div>
  <p v-if="loading" class="text-sm text-simbg-muted" role="status">Memuat ringkasan…</p>
  <dl v-if="summary" class="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <div class="simbg-card p-4">
      <dt class="text-sm text-simbg-muted">Bahan tersedia</dt>
      <dd class="mt-1 text-xl font-semibold">{{ summary.jumlahBahanTersedia }}</dd>
    </div>
    <div class="simbg-card p-4">
      <dt class="text-sm text-simbg-muted">Resep layak</dt>
      <dd class="mt-1 text-xl font-semibold">{{ summary.jumlahResepLayak }}</dd>
    </div>
    <div class="simbg-card p-4">
      <dt class="text-sm text-simbg-muted">Menu disetujui bulan ini</dt>
      <dd class="mt-1 text-xl font-semibold">{{ summary.jumlahMenuDisetujuiBulanBerjalan }}</dd>
    </div>
    <div class="simbg-card p-4">
      <dt class="text-sm text-simbg-muted">Rata-rata biaya per porsi</dt>
      <dd class="mt-1 text-xl font-semibold">{{ rupiah(summary.rataRataBiayaPerPorsi) }}</dd>
    </div>
  </dl>
  <nav v-if="akunSesi" aria-label="Halaman Dapur dan Menu" class="flex flex-wrap gap-2">
    <template v-for="item in menu" :key="item.path">
      <RouterLink
        v-if="item.path && item.roles.some((role) => role === akunSesi?.role)"
        :to="`/mbg1/${item.path}`"
        class="simbg-button"
        data-variant="secondary"
        >{{ item.label }}</RouterLink
      >
    </template>
  </nav>
</template>

<template>
  <MainLayout breadcrumb="Beranda">
    <section class="page-heading">
      <div>
        <h1 class="page-title">Beranda</h1>
        <p class="page-description">Ringkasan pengadaan dan persediaan dapur hari ini.</p>
      </div>
      <router-link v-if="canCreateOrder" to="/mbg4/pesanan-pembelian/create" class="button button-primary">＋ Pesanan Baru</router-link>
    </section>

    <div v-if="error" class="alert-message">{{ error }}</div>
    <section class="dashboard-grid">
      <component
        :is="card.to ? 'router-link' : 'article'"
        v-for="card in cards"
        :key="card.label"
        :to="card.to"
        class="stat-card"
      >
        <span class="stat-icon">{{ card.icon }}</span>
        <div>
          <p class="stat-label">{{ card.label }}</p>
          <p class="stat-value">{{ card.value }}</p>
        </div>
      </component>
    </section>

    <section class="content-card dashboard-note">
      <div>
        <h2 class="card-title">Alur kerja MBG4</h2>
        <p class="card-subtitle">Pemasok → Pesanan Pembelian → Penerimaan → Batch Persediaan → Mutasi Stok</p>
      </div>
      <router-link to="/mbg4/prioritas-masa-simpan" class="detail-link">Lihat prioritas masa simpan →</router-link>
    </section>
  </MainLayout>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import MainLayout from '../layouts/MainLayout.vue'
import { dashboardService } from '../services/simbgService'
import { apiError } from '../services/api'
import { authService } from '../services/simbgService'

const data = ref({})
const error = ref('')
const canCreateOrder = ['ADMIN', 'KEPALA_SPPG', 'PETUGAS_SPPG'].includes(authService.currentUser()?.role ?? '')
const cards = computed(() => [
  { label: 'Pemasok Aktif', value: data.value.jumlahPemasokAktif ?? 0, icon: '♢' },
  { label: 'Pesanan Berjalan', value: data.value.jumlahPesananBerjalan ?? 0, icon: '▤' },
  { label: 'Penerimaan Hari Ini', value: data.value.jumlahPenerimaanHariIni ?? 0, icon: '⇩' },
  { label: 'Mendekati Kedaluwarsa', value: data.value.jumlahBatchMendekatiKedaluwarsa ?? 0, icon: '◔', to: '/mbg4/prioritas-masa-simpan?status=MENDEKATI_KEDALUWARSA' },
  { label: 'Batch Kedaluwarsa', value: data.value.jumlahBatchKedaluwarsa ?? 0, icon: '!', to: '/mbg4/prioritas-masa-simpan?status=KEDALUWARSA' },
  { label: 'Pemakaian DRAFT', value: data.value.jumlahPemakaianDraft ?? 0, icon: '▤', to: '/mbg4/pemakaian-bahan?status=DRAFT' }
])

onMounted(async () => {
  try {
    data.value = await dashboardService.get()
  } catch (err) {
    error.value = apiError(err)
  }
})
</script>

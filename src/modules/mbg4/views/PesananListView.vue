<template>
  <MainLayout breadcrumb="Pesanan Pembelian">
    <section class="page-heading"><div><h1 class="page-title">Pesanan Pembelian</h1><p class="page-description">Kelola purchase order dan pantau realisasi penerimaan.</p></div><router-link v-if="canCreate" to="/mbg4/pesanan-pembelian/create" class="button button-primary">＋ Pesanan Baru</router-link></section>
    <div v-if="error" class="alert-message">{{ error }}</div>
    <section class="content-card list-card">
      <div class="filter-bar">
        <div><label class="field-label">Cari ID atau pemasok</label><input v-model="query" class="field-control" type="search" placeholder="PO0001 atau nama pemasok" /></div>
        <div><label class="field-label">Status</label><select v-model="status" class="field-control"><option value="">Semua Status</option><option v-for="item in statuses" :key="item.value" :value="item.value">{{ item.label }}</option></select></div>
        <div v-if="canFilterDapur"><label class="field-label">Dapur</label><select v-model="dapurFilter" class="field-control"><option value="">Semua Dapur</option><option v-for="item in dapur" :key="item.id" :value="item.nama">{{ item.nama }}</option></select></div>
        <div><label class="field-label">Pemasok</label><select v-model="pemasokFilter" class="field-control"><option value="">Semua Pemasok</option><option v-for="item in pemasok" :key="item.id" :value="item.nama">{{ item.nama }}</option></select></div>
        <div><label class="field-label">Tanggal mulai</label><input v-model="dateFrom" class="field-control" type="date" /></div>
        <div><label class="field-label">Tanggal akhir</label><input v-model="dateTo" class="field-control" type="date" /></div>
      </div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Dapur</th><th>Pemasok</th><th>Tanggal</th><th>Estimasi Tiba</th><th>Total</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
        <tr v-if="loading"><td colspan="8" class="loading-state">Memuat data...</td></tr><tr v-else-if="filtered.length === 0"><td colspan="8" class="empty-state">Belum ada pesanan.</td></tr>
        <tr v-for="item in filtered" v-else :key="item.id"><td class="id-cell">{{ item.id }}</td><td>{{ item.dapur }}</td><td class="name-cell">{{ item.pemasok }}</td><td>{{ item.tanggalPesanan }}</td><td>{{ item.estimasiTanggalTiba }}</td><td>{{ rupiah(item.totalPesanan) }}</td><td><span class="status-badge" :class="statusClass(item.status)">{{ statusLabel(item.status) }}</span></td><td><router-link class="detail-link" :to="`/mbg4/pesanan-pembelian/${item.id}`">Detail →</router-link></td></tr>
      </tbody></table></div>
    </section>
  </MainLayout>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import MainLayout from '../layouts/MainLayout.vue'
import { authService, dapurService, pemasokService, pesananService } from '../services/simbgService'
import { apiError } from '../services/api'
const canCreate = ['ADMIN', 'KEPALA_SPPG', 'PETUGAS_SPPG'].includes(authService.currentUser()?.role || '')
const rows = ref([]); const dapur = ref([]); const pemasok = ref([]); const query = ref(''); const status = ref(''); const dapurFilter = ref(''); const pemasokFilter = ref(''); const dateFrom = ref(''); const dateTo = ref(''); const loading = ref(true); const error = ref(''); const canFilterDapur = ['ADMIN', 'KOORDINATOR_BGN'].includes(authService.currentUser()?.role || '')
const statuses = [{ value: 'Dipesan', label: 'Dipesan' }, { value: 'Sebagian_Diterima', label: 'Sebagian Diterima' }, { value: 'Selesai', label: 'Selesai' }, { value: 'Ditutup', label: 'Ditutup' }, { value: 'Dibatalkan', label: 'Dibatalkan' }]
const filtered = computed(() => rows.value.filter((item) => {
  const text = `${item.id} ${item.pemasok} ${item.dapur}`.toLowerCase()
  return (!query.value || text.includes(query.value.toLowerCase())) &&
    (!status.value || item.status === status.value) &&
    (!dapurFilter.value || item.dapur === dapurFilter.value) &&
    (!pemasokFilter.value || item.pemasok === pemasokFilter.value) &&
    (!dateFrom.value || item.tanggalPesanan >= dateFrom.value) &&
    (!dateTo.value || item.tanggalPesanan <= dateTo.value)
}))
const rupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value || 0)
const statusLabel = (value) => value === 'Sebagian_Diterima' ? 'Sebagian Diterima' : value
const statusClass = (value) => ['Dipesan', 'Selesai'].includes(value) ? 'status-active' : value === 'Dibatalkan' ? 'status-danger' : 'status-warning'
onMounted(async () => { try { [rows.value, dapur.value, pemasok.value] = await Promise.all([pesananService.list(), dapurService.list(), pemasokService.list()]) } catch (err) { error.value = apiError(err) } finally { loading.value = false } })
</script>

<template>
  <MainLayout :breadcrumb="title">
    <section class="page-heading">
      <div>
        <h1 class="page-title">{{ title }}</h1>
        <p class="page-description">{{ description }}</p>
        <p v-if="lastSync" class="card-subtitle">Sinkron terakhir: {{ lastSync }}</p>
      </div>
      <button v-if="isAdmin" class="button button-secondary" :disabled="syncing" @click="synchronize">
        {{ syncing ? 'Sinkronisasi...' : '↻ Sinkronkan Data' }}
      </button>
    </section>
    <div v-if="error" class="alert-message">{{ error }}</div>
    <section class="content-card list-card">
      <div class="card-heading">
        <h2 class="card-title">Data {{ title }}</h2>
        <p class="card-subtitle">{{ rows.length }} data referensi</p>
      </div>
      <div class="filter-bar">
        <div>
          <label class="field-label" :for="`${type}-search`">Cari</label>
          <input :id="`${type}-search`" v-model="query" class="field-control" type="search" placeholder="Cari nama atau ID" />
        </div>
        <div v-if="type === 'bahan'">
          <label class="field-label" :for="`${type}-category`">Kategori</label>
          <select :id="`${type}-category`" v-model="category" class="field-control">
            <option value="">Semua Kategori</option>
            <option v-for="item in categories" :key="item" :value="item">{{ item }}</option>
          </select>
        </div>
        <div>
          <label class="field-label" :for="`${type}-status`">Status</label>
          <select :id="`${type}-status`" v-model="status" class="field-control">
            <option value="">Semua Status</option>
            <option v-if="type === 'dapur'" value="Aktif">Aktif</option>
            <option v-if="type === 'dapur'" value="Tidak_Aktif">Tidak Aktif</option>
            <option v-else value="AKTIF">Aktif</option>
            <option v-if="type === 'bahan'" value="TIDAK_AKTIF">Tidak Aktif</option>
          </select>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nama</th>
              <th v-if="type === 'dapur'">Lokasi</th>
              <th v-else>Kategori</th>
              <th v-if="type === 'bahan'">Satuan</th>
              <th v-if="type === 'bahan'">Stok Minimum</th>
              <th>Status</th>
              <th v-if="type === 'bahan' && canEditMinimum">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading"><td :colspan="columnCount" class="loading-state">Memuat data...</td></tr>
            <tr v-else-if="filteredRows.length === 0"><td :colspan="columnCount" class="empty-state">Belum ada data yang sesuai.</td></tr>
            <tr v-for="row in filteredRows" v-else :key="row.id">
              <td class="id-cell">{{ row.id }}</td>
              <td class="name-cell">{{ row.nama }}</td>
              <td v-if="type === 'dapur'">{{ row.lokasi }}</td>
              <td v-else>{{ row.kategori }}</td>
              <td v-if="type === 'bahan'">{{ row.satuan }}</td>
              <td v-if="type === 'bahan'">{{ row.stokMinimum }}</td>
              <td><span class="status-badge" :class="isActive(row.status) ? 'status-active' : 'status-inactive'">{{ displayStatus(row.status) }}</span></td>
              <td v-if="type === 'bahan' && canEditMinimum" class="action-cell">
                <input v-model.number="minimumDrafts[row.id]" class="table-input" type="number" min="0" step="1" />
                <button class="button button-primary button-small" :disabled="savingId === row.id" @click="saveMinimum(row)">{{ savingId === row.id ? '...' : 'Simpan' }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </MainLayout>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import MainLayout from '../layouts/MainLayout.vue'
import { authService, bahanService, dapurService } from '../services/simbgService'
import { apiError } from '../services/api'

const props = defineProps({ type: { type: String, required: true } })
const title = computed(() => props.type === 'dapur' ? 'Dapur' : 'Bahan Baku')
const description = computed(() => props.type === 'dapur'
  ? 'Referensi dapur SPPG yang digunakan untuk pengadaan dan penyimpanan.'
  : 'Referensi bahan baku aktif beserta batas minimum stoknya.')
const rows = ref([])
const query = ref('')
const status = ref('')
const category = ref('')
const loading = ref(true)
const error = ref('')
const syncing = ref(false)
const lastSync = ref('')
const savingId = ref('')
const minimumDrafts = ref({})
const currentUser = authService.currentUser()
const isAdmin = computed(() => currentUser?.role === 'ADMIN')
const canEditMinimum = computed(() => ['ADMIN', 'KEPALA_SPPG'].includes(currentUser?.role ?? ''))
const categories = computed(() => [...new Set(rows.value.map((row) => row.kategori).filter(Boolean))].sort())
const columnCount = computed(() => props.type === 'dapur' ? 4 : canEditMinimum.value ? 7 : 6)
const sourceLabel = computed(() => import.meta.env.VITE_REFERENCE_SOURCE || 'API SIMBG (fallback mock jika layanan belum aktif)')
const filteredRows = computed(() => rows.value.filter((row) => {
  const text = `${row.id} ${row.nama} ${row.lokasi ?? ''} ${row.kategori ?? ''}`.toLowerCase()
  return !query.value || text.includes(query.value.toLowerCase())
}))

const loadRows = async (type) => {
  loading.value = true
  error.value = ''

  try {
    rows.value = await (type === 'dapur'
      ? dapurService.list({ status: status.value })
      : bahanService.list({ kategori: category.value, status: status.value }))
    rows.value.forEach((row) => { if (type === 'bahan') minimumDrafts.value[row.id] = row.stokMinimum })
  } catch (err) {
    error.value = apiError(err)
  } finally {
    loading.value = false
  }
}

const synchronize = async () => {
  syncing.value = true; error.value = ''
  try { const summary = await (props.type === 'dapur' ? dapurService.sync() : bahanService.sync()); lastSync.value = summary?.waktuSinkron ? `${summary.waktuSinkron} · ditambahkan ${summary.jumlahDitambahkan}, diperbarui ${summary.jumlahDiperbarui}` : ''; await loadRows(props.type) }
  catch (err) {
    error.value = `Sinkronisasi gagal: ${apiError(err)}`
    window.setTimeout(() => { error.value = '' }, 5000)
  }
  finally { syncing.value = false }
}

const saveMinimum = async (row) => {
  savingId.value = row.id; error.value = ''
  try { await bahanService.updateStokMinimum(row.id, minimumDrafts.value[row.id]); await loadRows('bahan') }
  catch (err) { error.value = apiError(err) }
  finally { savingId.value = '' }
}

const isActive = (value) => ['Aktif', 'AKTIF'].includes(value)
const displayStatus = (value) => ['Tidak_Aktif', 'TIDAK_AKTIF', 'NONAKTIF'].includes(value) ? 'Tidak Aktif' : 'Aktif'

watch([() => props.type, status, category], () => loadRows(props.type), { immediate: true })
</script>

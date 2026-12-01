<template>
  <MainLayout breadcrumb="Pemakaian Bahan">
    <section class="page-heading">
      <div>
        <h1 class="page-title">Pemakaian Bahan</h1>
        <p class="page-description">Rencana dan realisasi penggunaan bahan untuk produksi menu.</p>
      </div>
      <router-link v-if="canCreate" class="button button-primary" to="/mbg4/pemakaian-bahan/create">
        ＋ Catat Pemakaian
      </router-link>
    </section>

    <div v-if="error" class="alert-message">{{ error }}</div>

    <section class="content-card filter-section">
      <div class="filter-bar filter-3col">
        <div class="filter-group">
          <label class="field-label">Status</label>
          <select v-model="filters.status" class="field-control" @change="load">
            <option value="">Semua Status</option>
            <option value="DRAFT">Draft</option>
            <option value="DIKONFIRMASI">Dikonfirmasi</option>
            <option value="DIBATALKAN">Dibatalkan</option>
          </select>
        </div>
        <div class="filter-group">
          <label class="field-label">Tanggal Mulai</label>
          <input v-model="filters.tanggalMulai" class="field-control" type="date" @change="load" />
        </div>
        <div class="filter-group">
          <label class="field-label">Tanggal Selesai</label>
          <input v-model="filters.tanggalSelesai" class="field-control" type="date" @change="load" />
        </div>
      </div>
    </section>

    <section class="content-card list-card">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Dapur</th>
              <th>Menu</th>
              <th>Tgl Produksi</th>
              <th>Porsi</th>
              <th>Status</th>
              <th>Pembuat</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="8" class="loading-state">Memuat data pemakaian…</td>
            </tr>
            <tr v-else-if="items.length === 0">
              <td colspan="8" class="empty-state">Belum ada data pemakaian bahan.</td>
            </tr>
            <tr v-for="item in items" :key="item.id">
              <td class="id-cell">{{ item.id }}</td>
              <td>{{ item.dapur || item.namaDapur }}</td>
              <td class="name-cell">{{ item.namaMenu }}</td>
              <td>{{ item.tanggalProduksi }}</td>
              <td>{{ item.jumlahPorsi }}</td>
              <td>
                <span class="status-badge" :class="badgeClass(item.status)">
                  {{ labelStatus(item.status) }}
                </span>
              </td>
              <td>{{ item.namaPembuat }}</td>
              <td class="action-cell">
                <router-link class="detail-link" :to="`/mbg4/pemakaian-bahan/${item.id}`">
                  Detail <span class="detail-arrow">→</span>
                </router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </MainLayout>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'
import { apiError } from '../services/api'
import { authService, pemakaianService } from '../services/simbgService'

const items = ref<any[]>([])
const loading = ref(true)
const error = ref('')
const filters = reactive({ status: '', tanggalMulai: '', tanggalSelesai: '' })
const route = useRoute()
const canCreate = ['ADMIN', 'PETUGAS_SPPG'].includes(authService.currentUser()?.role ?? '')

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    items.value = await pemakaianService.list(filters as Record<string, string>)
  } catch (err) {
    items.value = []
    error.value = apiError(err)
  } finally {
    loading.value = false
  }
}

const badgeClass = (status: string) => {
  if (status === 'DIKONFIRMASI') return 'status-active'
  if (status === 'DIBATALKAN') return 'status-inactive'
  return 'status-warning'
}

const labelStatus = (status: string) => {
  if (status === 'DIKONFIRMASI') return 'Dikonfirmasi'
  if (status === 'DIBATALKAN') return 'Dibatalkan'
  return 'Draft'
}

onMounted(() => { filters.status = String(route.query.status || ''); load() })
</script>

<style scoped>
.filter-section { padding: 18px 24px; margin-bottom: 0; border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
.list-card { border-top-left-radius: 0; border-top-right-radius: 0; border-top: 1px solid #eef0f5; }
.filter-3col { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.filter-group { display: flex; flex-direction: column; gap: 4px; }
@media (max-width: 700px) { .filter-3col { grid-template-columns: 1fr; } }
</style>

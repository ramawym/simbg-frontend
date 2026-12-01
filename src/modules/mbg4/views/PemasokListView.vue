<template>
  <MainLayout breadcrumb="Daftar Pemasok">
    <section class="page-heading">
      <div>
        <h1 class="page-title">Daftar Pemasok</h1>
        <p class="page-description">Kelola informasi pemasok untuk kebutuhan pengadaan.</p>
      </div>

      <router-link v-if="canManage" to="/mbg4/pemasok/create" class="button button-primary">
        <span aria-hidden="true">＋</span>
        Tambah Pemasok Baru
      </router-link>
    </section>

    <div v-if="loadError" class="alert-message">{{ loadError }}</div>

    <section class="content-card list-card">
      <div class="card-heading">
        <h2 class="card-title">Semua Pemasok</h2>
        <p class="card-subtitle">{{ filteredPemasok.length }} pemasok ditampilkan dari {{ pemasok.length }}</p>
      </div>

      <div class="filter-bar">
        <div>
          <label class="field-label" for="search-pemasok">Cari pemasok</label>
          <input
            id="search-pemasok"
            v-model="searchQuery"
            class="field-control"
            type="search"
            placeholder="Cari ID atau nama pemasok"
          />
        </div>

        <div>
          <label class="field-label" for="status-pemasok">Status</label>
          <select id="status-pemasok" v-model="statusFilter" class="field-control">
            <option value="">Semua Status</option>
            <option value="AKTIF">Aktif</option>
            <option value="TIDAK_AKTIF">Tidak Aktif</option>
          </select>
        </div>

        <button type="button" class="reset-filter" @click="resetFilters">Reset Filter</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>ID</th>
              <th>Nama Pemasok</th>
              <th>Alamat</th>
              <th>Telepon</th>
              <th>Email</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="7" class="loading-state">Memuat data pemasok...</td>
            </tr>
            <tr v-else-if="filteredPemasok.length === 0">
              <td colspan="7" class="empty-state">Tidak ada pemasok yang sesuai dengan filter.</td>
            </tr>
            <tr v-for="item in filteredPemasok" v-else :key="item.id">
              <td>{{ filteredPemasok.indexOf(item) + 1 }}</td>
              <td class="id-cell">{{ item.id }}</td>
              <td class="name-cell">{{ item.nama }}</td>
              <td>{{ item.alamat }}</td>
              <td>{{ item.telepon || '-' }}</td>
              <td>{{ item.email || '-' }}</td>
              <td>
                <span
                  class="status-badge"
                  :class="isActive(item.status) ? 'status-active' : 'status-inactive'"
                >
                  {{ displayStatus(item.status) }}
                </span>
              </td>
              <td class="action-cell">
                <router-link class="detail-link" :to="'/mbg4/pemasok/' + item.id">
                  Detail <span class="detail-arrow" aria-hidden="true">→</span>
                </router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </MainLayout>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import MainLayout from '../layouts/MainLayout.vue'
import { apiError } from '../services/api'
import { authService, pemasokService } from '../services/simbgService'

const pemasok = ref([])
const searchQuery = ref('')
const statusFilter = ref('')
const loading = ref(true)
const loadError = ref('')
const currentUser = authService.currentUser()
const canManage = ['ADMIN', 'KEPALA_SPPG'].includes(currentUser?.role ?? '')

const filteredPemasok = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  return pemasok.value.filter((item) => {
    const searchableText = [item.id, item.nama, item.alamat, item.telepon, item.email]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const matchesQuery = !query || searchableText.includes(query)
    const matchesStatus = !statusFilter.value
      || (statusFilter.value === 'AKTIF' && isActive(item.status))
      || (statusFilter.value === 'TIDAK_AKTIF' && !isActive(item.status))
    return matchesQuery && matchesStatus
  })
})

const loadPemasok = async () => {
  loading.value = true
  try {
    pemasok.value = await pemasokService.list()
  } catch (error) {
    pemasok.value = []
    loadError.value = apiError(error)
  } finally {
    loading.value = false
  }
}

const resetFilters = () => {
  searchQuery.value = ''
  statusFilter.value = ''
}

const isActive = (status) => ['AKTIF', 'Aktif'].includes(status)
const displayStatus = (status) => isActive(status) ? 'Aktif' : 'Tidak Aktif'

onMounted(loadPemasok)
</script>

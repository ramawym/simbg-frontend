<template>
  <MainLayout breadcrumb="Detail Pemasok">
    <section class="page-heading">
      <div>
        <h1 class="page-title">{{ pemasok.nama || 'Detail Pemasok' }}</h1>
        <p class="page-description">Informasi pemasok dan riwayat pesanan pembelian.</p>
      </div>

      <div class="detail-actions">
        <button type="button" class="button button-secondary" @click="handleBack">← Daftar Pemasok</button>
        <button v-if="canManage && isActive(pemasok.status)" type="button" class="button button-secondary" @click="handleEdit">
          Ubah Pemasok
        </button>
        <button
          v-if="canManage && isActive(pemasok.status)"
          type="button"
          class="button button-danger"
          @click="handleDeactivate"
        >
          Nonaktifkan Pemasok
        </button>
      </div>
    </section>

    <div v-if="loadError" class="alert-message">{{ loadError }}</div>

    <div v-if="pemasok.id" class="detail-grid">
      <section class="content-card info-card">
        <div class="card-heading-row">
          <h2 class="eyebrow">Informasi Pemasok</h2>
          <span
            class="status-badge"
            :class="isActive(pemasok.status) ? 'status-active' : 'status-inactive'"
          >
            {{ displayStatus(pemasok.status) }}
          </span>
        </div>

        <dl class="info-list">
          <div>
            <dt>Nama Pemasok</dt>
            <dd>{{ pemasok.nama || '-' }}</dd>
          </div>
          <div>
            <dt>ID Pemasok</dt>
            <dd>{{ pemasok.id || '-' }}</dd>
          </div>
          <div>
            <dt>Alamat</dt>
            <dd>{{ pemasok.alamat || '-' }}</dd>
          </div>
          <div>
            <dt>Telepon</dt>
            <dd>{{ pemasok.telepon || '-' }}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd class="email-value">{{ pemasok.email || '-' }}</dd>
          </div>
        </dl>
      </section>

      <section class="content-card history-card">
        <div class="card-heading">
          <h2 class="card-title">Riwayat Pesanan Pembelian</h2>
          <p class="card-subtitle">{{ listPesanan.length }} transaksi terkait pemasok ini</p>
        </div>

        <div class="table-wrap">
          <table class="data-table history-table">
            <thead>
              <tr>
                <th>ID Pesanan</th>
                <th>Dapur</th>
                <th>Tanggal</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in listPesanan" :key="item.id">
                <td class="id-cell">{{ item.id }}</td>
                <td class="name-cell">{{ item.dapur }}</td>
                <td>{{ item.tanggalPesan }}</td>
                <td class="name-cell">{{ formatRupiah(item.totalPesanan) }}</td>
                <td>
                  <span class="status-badge" :class="getStatusStyle(item.status)">{{ item.status }}</span>
                </td>
              </tr>
              <tr v-if="listPesanan.length === 0">
                <td colspan="5" class="empty-state">Belum ada riwayat pesanan pembelian untuk pemasok ini.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </MainLayout>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'
import { apiError } from '../services/api'
import { authService, pemasokService } from '../services/simbgService'

const route = useRoute()
const router = useRouter()
const pemasok = ref({})
const loadError = ref('')
const currentUser = authService.currentUser()
const canManage = ['ADMIN', 'KEPALA_SPPG'].includes(currentUser?.role ?? '')

const listPesanan = ref([])

const fetchDetailPemasok = async () => {
  try {
    pemasok.value = await pemasokService.detail(route.params.id)
    listPesanan.value = pemasok.value.pesanan || []
  } catch (error) {
    pemasok.value = {}
    listPesanan.value = []
    loadError.value = apiError(error)
  }
}

const formatRupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(value)

const getStatusStyle = (status) => {
  if (status === 'Dipesan') return 'status-active'
  if (status === 'Selesai') return 'status-active'
  return 'status-inactive'
}
const isActive = (status) => ['AKTIF', 'Aktif'].includes(status)
const displayStatus = (status) => isActive(status) ? 'Aktif' : 'Tidak Aktif'

const handleBack = () => router.push('/mbg4/pemasok')
const handleEdit = () => router.push(`/mbg4/pemasok/${route.params.id}/update`)

const handleDeactivate = async () => {
  if (!window.confirm('Apakah Anda yakin ingin menonaktifkan pemasok ini?')) return
  try {
    await pemasokService.deactivate(route.params.id)
    pemasok.value.status = 'TIDAK_AKTIF'
  } catch (error) {
    window.alert(apiError(error))
  }
}

onMounted(fetchDetailPemasok)
</script>

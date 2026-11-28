<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { laporanService, type HalamanAudit } from '../services/api'

const filters = ref({
  pengirimanId: '',
  statusBaru: '',
  dilakukanOleh: '',
  sumber: '',
  dari: '',
  sampai: '',
})
const statuses = {
  DIJADWALKAN: 'Dijadwalkan',
  DALAM_PERJALANAN: 'Dalam Perjalanan',
  DITERIMA: 'Diterima',
  DITERIMA_SEBAGIAN: 'Diterima Sebagian',
  DITOLAK: 'Ditolak',
  KEDALUWARSA: 'Kedaluwarsa',
  GAGAL: 'Gagal',
  DIBATALKAN: 'Dibatalkan',
}
const hasil = ref<HalamanAudit>()
const loading = ref(false)
const error = ref('')
let filterAktif = new URLSearchParams()
const waktuWib = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
})

async function muat(page: number) {
  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams(filterAktif)
    params.set('page', String(page))
    params.set('size', '20')
    hasil.value = await laporanService.audit(params)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Riwayat pengiriman gagal dimuat.'
  } finally {
    loading.value = false
  }
}

function terapkanFilter() {
  filterAktif = new URLSearchParams(Object.entries(filters.value).filter(([, nilai]) => nilai))
  hasil.value = undefined
  void muat(0)
}

onMounted(terapkanFilter)
</script>

<template>
  <PageHeader title="Audit Trail Pengiriman" />
  <form
    class="simbg-card mb-4 grid items-end gap-3 p-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3"
    @submit.prevent="terapkanFilter"
  >
    <label class="simbg-field">
      ID Pengiriman
      <input class="simbg-input" v-model.trim="filters.pengirimanId" placeholder="PGR0001" />
    </label>
    <label class="simbg-field">
      Status baru
      <select class="simbg-input" v-model="filters.statusBaru">
        <option value="">Semua status</option>
        <option v-for="(label, kode) in statuses" :key="kode" :value="kode">{{ label }}</option>
      </select>
    </label>
    <label class="simbg-field">
      ID pelaku
      <input class="simbg-input" v-model.trim="filters.dilakukanOleh" placeholder="ID akun" />
    </label>
    <label class="simbg-field">
      Sumber
      <select class="simbg-input" v-model="filters.sumber">
        <option value="">Semua sumber</option>
        <option value="MANUAL">Manual</option>
        <option value="SISTEM">Sistem</option>
      </select>
    </label>
    <label class="simbg-field">
      Dari
      <input class="simbg-input" v-model="filters.dari" type="date" :max="filters.sampai || undefined" />
    </label>
    <label class="simbg-field">
      Sampai
      <input class="simbg-input" v-model="filters.sampai" type="date" :min="filters.dari || undefined" />
    </label>
    <button type="submit" class="simbg-button justify-self-start" :disabled="loading">Terapkan Filter</button>
  </form>
  <p v-if="loading" role="status">Memuat riwayat…</p>
  <p v-if="error" role="alert" class="simbg-alert" data-tone="danger">{{ error }}</p>
  <section v-if="hasil" class="simbg-card">
    <div class="simbg-table-wrap">
      <table class="simbg-table">
        <thead>
          <tr>
            <th>Waktu (WIB)</th>
            <th>Pengiriman</th>
            <th>Sekolah</th>
            <th>Dapur</th>
            <th>Perubahan status</th>
            <th>Pelaku</th>
            <th>Sumber</th>
            <th>Keterangan</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in hasil.items" :key="item.id">
            <td class="whitespace-nowrap">{{ waktuWib.format(new Date(item.tanggalPerubahan)) }}</td>
            <td>
              <RouterLink
                :to="'/mbg3/pengiriman/' + item.pengirimanId"
                class="font-medium text-simbg-primary"
              >
                {{ item.pengirimanId }}
              </RouterLink>
            </td>
            <td>{{ item.namaSekolah }}</td>
            <td>{{ item.namaDapur }}</td>
            <td>
              <span v-if="item.statusSebelumnya">{{ item.statusSebelumnya }} →</span>
              <StatusBadge :status="item.statusBaru" />
            </td>
            <td>
              <div>{{ item.namaPelaku || item.dilakukanOleh || '—' }}</div>
              <div v-if="item.namaPelaku && item.dilakukanOleh !== item.namaPelaku" class="text-simbg-muted">
                {{ item.dilakukanOleh }}
              </div>
              <div v-if="item.peranPengubah" class="text-simbg-muted">{{ item.peranPengubah }}</div>
            </td>
            <td>{{ item.sumber === 'SISTEM' ? 'Sistem' : 'Manual' }}</td>
            <td class="min-w-48 max-w-72 whitespace-normal">{{ item.keterangan || '—' }}</td>
          </tr>
          <tr v-if="!hasil.items.length">
            <td colspan="8" class="simbg-table-empty">Tidak ada riwayat pada filter ini.</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div
      v-if="hasil.totalPages > 0"
      class="flex flex-wrap items-center justify-between gap-3 border-t border-simbg-border p-4 text-sm text-simbg-muted sm:px-6"
    >
      <p>Halaman {{ hasil.page + 1 }} dari {{ hasil.totalPages }} · {{ hasil.totalElements }} perubahan</p>
      <div class="flex gap-2">
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          :disabled="loading || hasil.page === 0"
          @click="muat(hasil.page - 1)"
        >
          Sebelumnya
        </button>
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          :disabled="loading || hasil.page + 1 >= hasil.totalPages"
          @click="muat(hasil.page + 1)"
        >
          Selanjutnya
        </button>
      </div>
    </div>
  </section>
</template>

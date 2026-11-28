<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import {
  dapurService,
  laporanService,
  sekolahService,
  type DapurDistribusi,
  type LaporanRealisasi,
} from '../services/api'

const filters = ref({ dari: '', sampai: '', dapurId: '', sekolahId: '' })
const dapur = ref<DapurDistribusi[]>([])
const sekolah = ref<{ id: string; namaSekolah: string; dapurId: string | null }[]>([])
const sekolahTersedia = computed(() =>
  sekolah.value.filter((item) => !filters.value.dapurId || item.dapurId === filters.value.dapurId),
)
const laporan = ref<LaporanRealisasi>()
const loading = ref(false)
const error = ref('')

async function muat() {
  loading.value = true
  error.value = ''
  laporan.value = undefined
  try {
    const params = new URLSearchParams(Object.entries(filters.value).filter(([, nilai]) => nilai))
    laporan.value = await laporanService.realisasi(params)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Laporan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  const [daftarDapur, daftarSekolah] = await Promise.allSettled([
    dapurService.list(),
    sekolahService.list(),
    muat(),
  ])
  if (daftarDapur.status === 'fulfilled') dapur.value = daftarDapur.value
  if (daftarSekolah.status === 'fulfilled') sekolah.value = daftarSekolah.value
})

function unduhCsv() {
  if (!laporan.value) return
  const { items, dari, sampai } = laporan.value
  const baris = [
    [
      'Dari',
      'Sampai',
      'ID Sekolah',
      'Sekolah',
      'Jumlah Pengiriman',
      'Porsi Dikirim',
      'Porsi Diterima',
      'Porsi Terbuang',
    ],
    ...items.map((item) => [
      dari ?? '',
      sampai ?? '',
      item.sekolahId,
      item.namaSekolah,
      item.jumlahPengiriman,
      item.porsiDikirim,
      item.porsiDiterima,
      item.porsiTerbuang,
    ]),
  ]
  const csv = baris
    .map((row) =>
      row
        .map((cell) => {
          const nilai = String(cell)
          const aman =
            typeof cell === 'string' && /^\s*[=+\-@\t\r\n]/.test(nilai) ? "'" + nilai : nilai
          return '"' + aman.replace(/"/g, '""') + '"'
        })
        .join(','),
    )
    .join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const tautan = document.createElement('a')
  tautan.href = url
  tautan.download = 'laporan-realisasi-porsi.csv'
  tautan.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>

<template>
  <PageHeader title="Laporan Realisasi Porsi" />
  <form
    class="simbg-card mb-4 grid items-end gap-3 p-4 sm:grid-cols-2 sm:px-6 xl:grid-cols-4"
    @submit.prevent="muat"
  >
    <label class="simbg-field">
      Dari
      <input class="simbg-input" v-model="filters.dari" type="date" :max="filters.sampai || undefined" />
    </label>
    <label class="simbg-field">
      Sampai
      <input class="simbg-input" v-model="filters.sampai" type="date" :min="filters.dari || undefined" />
    </label>
    <label class="simbg-field">
      Dapur
      <select class="simbg-input" v-model="filters.dapurId" @change="filters.sekolahId = ''">
        <option value="">Semua dapur dalam cakupan</option>
        <option v-for="item in dapur" :key="item.id" :value="item.id">{{ item.namaDapur }}</option>
      </select>
    </label>
    <label class="simbg-field">
      Sekolah
      <select class="simbg-input" v-model="filters.sekolahId">
        <option value="">Semua sekolah dalam cakupan</option>
        <option v-for="item in sekolahTersedia" :key="item.id" :value="item.id">
          {{ item.namaSekolah }}
        </option>
      </select>
    </label>
    <button type="submit" class="simbg-button justify-self-start" :disabled="loading">Terapkan Filter</button>
  </form>
  <p v-if="loading" role="status">Memuat laporan…</p>
  <p v-if="error" role="alert" class="simbg-alert" data-tone="danger">{{ error }}</p>
  <section v-if="laporan" class="simbg-card">
    <div class="simbg-card-header flex flex-wrap items-center justify-between gap-4">
      <dl class="grid w-full grid-cols-2 gap-4 sm:w-auto sm:grid-cols-4 sm:gap-8">
        <div
          v-for="[label, nilai] in [
          ['Pengiriman', laporan.totalPengiriman],
          ['Dikirim', laporan.porsiDikirim],
          ['Diterima', laporan.porsiDiterima],
          ['Terbuang', laporan.porsiTerbuang],
        ] as const"
          :key="label"
        >
          <dt class="text-sm text-simbg-muted">{{ label }}</dt>
          <dd class="text-xl font-semibold text-simbg-primary tabular-nums">
            {{ nilai.toLocaleString('id-ID') }}
          </dd>
        </div>
      </dl>
      <button type="button" class="simbg-button" data-variant="secondary" @click="unduhCsv">Unduh CSV</button>
    </div>
    <div class="simbg-table-wrap">
      <table class="simbg-table">
        <thead>
          <tr>
            <th>Sekolah</th>
            <th>Pengiriman</th>
            <th>Dikirim</th>
            <th>Diterima</th>
            <th>Terbuang</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in laporan.items" :key="item.sekolahId">
            <td>{{ item.namaSekolah }} ({{ item.sekolahId }})</td>
            <td>{{ item.jumlahPengiriman }}</td>
            <td>{{ item.porsiDikirim }}</td>
            <td>{{ item.porsiDiterima }}</td>
            <td>{{ item.porsiTerbuang }}</td>
          </tr>
          <tr v-if="!laporan.items.length">
            <td colspan="5" class="simbg-table-empty">
              Tidak ada pengiriman berstatus akhir pada filter ini.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

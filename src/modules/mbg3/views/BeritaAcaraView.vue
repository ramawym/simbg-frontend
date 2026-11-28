<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import { laporanService, type BeritaAcara } from '../services/api'

const route = useRoute()
const laporan = ref<BeritaAcara>()
const loading = ref(false)
const error = ref('')
const waktuWib = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
})

watch(
  () => String(route.params.id),
  async (id, _, onCleanup) => {
    let aktif = true
    onCleanup(() => {
      aktif = false
    })
    laporan.value = undefined
    error.value = ''
    loading.value = true
    try {
      const data = await laporanService.beritaAcara(id)
      if (aktif) laporan.value = data
    } catch (e) {
      if (aktif) error.value = e instanceof Error ? e.message : 'Berita acara gagal dimuat.'
    } finally {
      if (aktif) loading.value = false
    }
  },
  { immediate: true },
)

function waktu(nilai: string | null) {
  return nilai ? waktuWib.format(new Date(nilai)) : '—'
}

function cetak() {
  window.print()
}
</script>

<template>
  <section class="berita-acara">
    <div class="aksi-cetak">
      <PageHeader title="Berita Acara Distribusi" :back-to="'/mbg3/jadwal/' + route.params.id" />
    </div>
    <p v-if="loading" role="status">Memuat berita acara…</p>
    <p v-if="error" role="alert" class="simbg-alert" data-tone="danger">{{ error }}</p>
    <article v-if="laporan" class="simbg-card p-4 sm:p-6">
      <h2 class="text-lg font-semibold text-simbg-primary">Berita Acara {{ laporan.jadwalId }}</h2>
      <p class="mt-1 mb-4 text-sm text-simbg-muted">
        {{ laporan.namaDapur }} ({{ laporan.dapurId }}) · {{ laporan.tanggalDistribusi }}
      </p>
      <div class="mb-4 flex flex-wrap gap-x-6 gap-y-2">
        <p>
          Dikirim
          <strong>{{ laporan.porsiDikirim }}</strong>
        </p>
        <p>
          Diterima
          <strong>{{ laporan.porsiDiterima }}</strong>
        </p>
        <p>
          Terbuang
          <strong>{{ laporan.porsiTerbuang }}</strong>
        </p>
      </div>
      <div class="simbg-card simbg-table-wrap">
        <table class="simbg-table">
          <thead>
            <tr>
              <th>Pengiriman</th>
              <th>Sekolah</th>
              <th>Status</th>
              <th>Dikirim</th>
              <th>Diterima</th>
              <th>Terbuang</th>
              <th>Berangkat (WIB)</th>
              <th>Diterima (WIB)</th>
              <th>Penerima</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in laporan.pengiriman" :key="item.pengirimanId">
              <td>{{ item.pengirimanId }}</td>
              <td>{{ item.namaSekolah }}</td>
              <td>{{ item.status }}</td>
              <td>{{ item.jumlahPorsiDikirim }}</td>
              <td>{{ item.jumlahPorsiDiterima }}</td>
              <td>{{ item.porsiTerbuang }}</td>
              <td>{{ waktu(item.waktuBerangkat) }}</td>
              <td>{{ waktu(item.waktuDiterima) }}</td>
              <td>{{ item.namaPenerimaSekolah || '—' }}</td>
            </tr>
            <tr v-if="!laporan.pengiriman.length">
              <td colspan="9" class="simbg-table-empty">Tidak ada pengiriman.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <button type="button" class="simbg-button aksi-cetak mt-5" @click="cetak">Cetak / Simpan PDF</button>
    </article>
  </section>
</template>

<style>
@page berita-acara {
  size: A4 landscape;
  margin: 12mm;
}
@media print {
  body:has(.berita-acara) header,
  body:has(.berita-acara) footer,
  body:has(.berita-acara) main > [role='alert'],
  .berita-acara .aksi-cetak {
    display: none !important;
  }
  body:has(.berita-acara) main {
    padding: 0;
    max-width: none;
  }
  .berita-acara {
    page: berita-acara;
  }
  .berita-acara article {
    border: 0;
    padding: 0;
  }
  .berita-acara .simbg-card {
    overflow: visible;
    box-shadow: none;
  }
  .berita-acara table {
    border-collapse: collapse;
    white-space: normal;
    font-size: 9pt;
  }
  .berita-acara :is(th, td) {
    padding: 2mm;
    overflow-wrap: anywhere;
  }
  .berita-acara tr {
    break-inside: avoid;
  }
}
</style>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '../shared/AppIcon.vue'

const statusTones = {
  Selesai: 'success',
  'Dalam perjalanan': 'info',
  Terjadwal: 'warning',
} as const

type JadwalDistribusi = {
  waktu: string
  sekolah: string
  menu: string
  porsi: number
  status: keyof typeof statusTones
}

const menuHariIni = 'Nasi, ayam, dan sayur'
const jadwal: JadwalDistribusi[] = [
  { waktu: '07.00', sekolah: 'SDN Cempaka 01', menu: menuHariIni, porsi: 320, status: 'Selesai' },
  { waktu: '07.45', sekolah: 'SDN Melati 02', menu: menuHariIni, porsi: 280, status: 'Dalam perjalanan' },
  { waktu: '08.15', sekolah: 'SMPN Harapan', menu: menuHariIni, porsi: 415, status: 'Terjadwal' },
  { waktu: '09.00', sekolah: 'SDN Tunas Bangsa', menu: menuHariIni, porsi: 245, status: 'Terjadwal' },
]

const formatNumber = new Intl.NumberFormat('id-ID').format
const porsiTerjadwal = jadwal.reduce((total, row) => total + row.porsi, 0)
const pengirimanBerjalan = jadwal.filter((row) => row.status === 'Dalam perjalanan').length

const metrics = [
  { label: 'Menu hari ini', value: menuHariIni, icon: 'i-lucide-utensils', accent: 'bg-bgn-sky/45' },
  { label: 'Porsi terjadwal', value: formatNumber(porsiTerjadwal), icon: 'i-lucide-clipboard-list', accent: 'bg-bgn-green/30' },
  { label: 'Pengiriman berjalan', value: formatNumber(pengirimanBerjalan), icon: 'i-lucide-truck', accent: 'bg-bgn-sky/45' },
  { label: 'Stok menipis', value: '2 bahan', icon: 'i-lucide-package', accent: 'bg-bgn-gold/35' },
] as const

const columns = ['Jam (WIB)', 'Sekolah', 'Menu', 'Porsi', 'Status']

const search = ref('')
const filteredJadwal = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('id-ID')
  return jadwal.filter(({ sekolah, menu }) =>
    sekolah.toLocaleLowerCase('id-ID').includes(query)
    || menu.toLocaleLowerCase('id-ID').includes(query),
  )
})
</script>

<template>
  <div class="space-y-6">
    <section class="rounded-2xl bg-simbg-primary p-6 text-white sm:p-8" aria-labelledby="operasional-title">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <h1 id="operasional-title" class="text-3xl sm:text-4xl">Ringkasan Operasional SPPG</h1>
        <span class="simbg-badge" data-tone="brand">Data contoh</span>
      </div>
    </section>

    <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan hari ini">
      <div v-for="metric in metrics" :key="metric.label" class="simbg-card flex items-start gap-3 p-4 sm:p-5">
        <span class="flex size-10 shrink-0 items-center justify-center rounded-xl text-bgn-navy" :class="metric.accent">
          <AppIcon :name="metric.icon" class="size-5" />
        </span>
        <div class="min-w-0">
          <p class="text-sm text-simbg-muted">{{ metric.label }}</p>
          <p class="mt-1 text-lg font-semibold text-bgn-navy">{{ metric.value }}</p>
        </div>
      </div>
    </section>

    <section class="simbg-card" aria-labelledby="jadwal-title">
      <div class="simbg-card-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="jadwal-title" class="text-lg font-semibold text-bgn-navy">Jadwal Distribusi Hari Ini</h2>
          <p class="mt-1 text-sm text-simbg-muted" aria-live="polite">{{ filteredJadwal.length }} jadwal</p>
        </div>
        <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div class="relative w-full sm:w-56">
            <AppIcon name="i-lucide-search" class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-slate-400" />
            <input
              v-model="search"
              type="search"
              aria-label="Cari sekolah atau menu"
              placeholder="Cari sekolah atau menu"
              class="simbg-input pl-8"
            />
          </div>
          <RouterLink to="/mbg3" class="simbg-button">
            Buka Distribusi
            <AppIcon name="i-lucide-arrow-right" class="size-4" />
          </RouterLink>
        </div>
      </div>

      <div class="simbg-table-wrap">
        <table aria-labelledby="jadwal-title" class="simbg-table">
          <thead>
            <tr>
              <th v-for="column in columns" :key="column" scope="col">
                {{ column }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in filteredJadwal" :key="row.sekolah">
              <td>{{ row.waktu }}</td>
              <td>{{ row.sekolah }}</td>
              <td>{{ row.menu }}</td>
              <td>{{ formatNumber(row.porsi) }}</td>
              <td>
                <span class="simbg-badge" :data-tone="statusTones[row.status]">
                  {{ row.status }}
                </span>
              </td>
            </tr>
            <tr v-if="!filteredJadwal.length">
              <td :colspan="columns.length" class="simbg-table-empty">Jadwal tidak ditemukan.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import Chart from 'chart.js/auto'
import { api, errorMessage, rupiah, today } from '../services/api'
import { canAccess } from '../services/access'
import { akunSesi } from '../../../shared/session'
import type { Statistik } from '../types'
const canReadMenu = computed(() => canAccess(akunSesi.value?.role, 'readMenu'))
const period = ref('bulanan'),
  year = ref(Number(today().slice(0, 4)))
const rows = ref<Statistik[]>([]),
  error = ref(''),
  loading = ref(false)
const canvas = ref<HTMLCanvasElement>()
let chart: Chart | undefined
let requestNumber = 0
async function load() {
  const currentRequest = ++requestNumber
  loading.value = true
  error.value = ''
  rows.value = []
  chart?.destroy()
  chart = undefined
  try {
    const result = await api<Statistik[]>(
      `/menu/statistik?period=${period.value}&year=${year.value}`,
    )
    if (currentRequest !== requestNumber) return
    rows.value = result
    await nextTick()
    if (currentRequest !== requestNumber || !canvas.value || !rows.value.length) return
    chart = new Chart(canvas.value, {
      type: 'bar',
      data: {
        labels: result.map((r) => r.label),
        datasets: [
          {
            type: 'bar',
            label: 'Jumlah menu disetujui',
            data: result.map((r) => r.jumlahMenu),
            backgroundColor: getComputedStyle(document.documentElement)
              .getPropertyValue('--color-bgn-navy')
              .trim(),
            borderRadius: 5,
            yAxisID: 'jumlah',
          },
          {
            type: 'line',
            label: 'Rata-rata biaya / porsi (Rp)',
            data: result.map((r) => r.rataRataBiayaPerPorsi),
            borderColor: getComputedStyle(document.documentElement)
              .getPropertyValue('--color-bgn-gold')
              .trim(),
            backgroundColor: getComputedStyle(document.documentElement)
              .getPropertyValue('--color-bgn-gold')
              .trim(),
            borderWidth: 2,
            pointRadius: 4,
            yAxisID: 'biaya',
            spanGaps: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          jumlah: {
            beginAtZero: true,
            position: 'left',
            ticks: { precision: 0 },
            title: { display: true, text: 'Jumlah menu' },
          },
          biaya: {
            beginAtZero: true,
            position: 'right',
            grid: { drawOnChartArea: false },
            title: { display: true, text: 'Biaya per porsi (Rp)' },
          },
        },
        plugins: { legend: { position: 'bottom' } },
      },
    })
  } catch (e) {
    if (currentRequest === requestNumber) error.value = errorMessage(e)
  } finally {
    if (currentRequest === requestNumber) loading.value = false
  }
}
onMounted(load)
onBeforeUnmount(() => {
  requestNumber++
  chart?.destroy()
})
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">LAPORAN / MENU & BIAYA</p>
      <h1>Statistik menu</h1>
      <p>Jumlah menu disetujui dan rata-rata biaya per porsi berdasarkan tanggal pelaksanaan.</p>
    </div>
    <RouterLink
      class="simbg-button"
      data-variant="secondary"
      :to="canReadMenu ? '/mbg1/menu-siklus' : '/mbg1'"
    >
      ← {{ canReadMenu ? 'Menu siklus' : 'Beranda' }}
    </RouterLink>
  </div>
  <section class="simbg-card detail-panel">
    <form class="stat-filters" @submit.prevent="load">
      <label class="simbg-field"
        >Periode<select class="simbg-input" v-model="period">
          <option value="bulanan">Bulanan</option>
          <option value="kuartalan">Kuartalan</option>
        </select></label
      ><label class="simbg-field"
        >Tahun<input
          class="simbg-input"
          v-model.number="year"
          type="number"
          min="1"
          max="9999"
          required /></label
      ><button class="simbg-button" :disabled="loading">
        {{ loading ? 'Memuat…' : 'Tampilkan' }}
      </button>
    </form>
    <p v-if="error" class="simbg-alert error" data-tone="danger" role="alert">{{ error }}</p>
    <div v-show="rows.length" class="chart-container">
      <canvas
        ref="canvas"
        role="img"
        aria-label="Grafik jumlah menu disetujui dan rata-rata biaya per porsi"
      ></canvas>
    </div>
    <p v-if="rows.length" class="muted">
      Periode tanpa menu disetujui memiliki jumlah 0 dan biaya kosong.
    </p>
    <div v-if="rows.length" class="simbg-table-wrap">
      <table class="simbg-table">
        <thead>
          <tr>
            <th>Periode</th>
            <th>Menu disetujui</th>
            <th>Rata-rata biaya / porsi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.label">
            <td>{{ row.label }}</td>
            <td>{{ row.jumlahMenu }}</td>
            <td>
              {{ row.rataRataBiayaPerPorsi === null ? '—' : rupiah(row.rataRataBiayaPerPorsi) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

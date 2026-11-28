<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Chart from 'chart.js/auto'
import {
  pengirimanService,
  type PeriodeDistribusi,
  type StatistikDistribusi,
  type StatistikPeriode,
} from '../services/api'
import { ApiError } from '../services/apiClient'
import PageHeader from '../components/PageHeader.vue'

const period = ref<PeriodeDistribusi>('BULANAN')
const year = ref(new Date().getFullYear())
const result = ref<StatistikDistribusi | null>(null)
const error = ref('')
const loading = ref(false)
const canvas = ref<HTMLCanvasElement | null>(null)
const wastedCanvas = ref<HTMLCanvasElement | null>(null)
let chart: Chart | undefined
let wastedChart: Chart | undefined
let revision = 0

const totals = computed(() => {
  const data = result.value?.data ?? []
  return {
    totalPorsiDikirim: data.reduce((sum, row) => sum + row.totalPorsiDikirim, 0),
    totalPorsiDiterima: data.reduce((sum, row) => sum + row.totalPorsiDiterima, 0),
    totalPorsiTerbuang: data.reduce((sum, row) => sum + row.totalPorsiTerbuang, 0),
  }
})
const finals: [keyof StatistikPeriode, string, string][] = [
  ['diterima', 'Diterima', '#10b981'],
  ['diterimaSebagian', 'Diterima Sebagian', '#84cc16'],
  ['ditolak', 'Ditolak', '#f97316'],
  ['kedaluwarsa', 'Kedaluwarsa', '#ef4444'],
  ['gagal', 'Gagal', '#64748b'],
]

async function load() {
  const request = ++revision
  error.value = ''
  loading.value = false
  result.value = null
  clearCharts()
  if (!Number.isInteger(year.value) || year.value < 1 || year.value > 9999) {
    error.value = 'Masukkan tahun antara 1 dan 9999.'
    return
  }
  loading.value = true
  try {
    const data = await pengirimanService.statistik(period.value, year.value)
    if (request !== revision) return
    result.value = data
    draw(data)
  } catch (e) {
    if (request !== revision) return
    error.value = e instanceof ApiError ? e.message : 'Gagal memuat statistik.'
  } finally {
    if (request === revision) loading.value = false
  }
}

function clearCharts() {
  chart?.destroy()
  wastedChart?.destroy()
  chart = undefined
  wastedChart = undefined
}

function draw(data: StatistikDistribusi) {
  if (!canvas.value || !wastedCanvas.value) return
  const labels = data.period === 'KUARTAL'
    ? ['Q1', 'Q2', 'Q3', 'Q4']
    : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
  const rows = new Map(data.data.map((row) => [row.periode, row]))
  const datasets = finals.map(([key, label, color]) => ({
    label,
    backgroundColor: color,
    data: labels.map((_, i) => rows.get(i + 1)?.[key] ?? 0),
  }))
  const wasted = labels.map((_, i) => rows.get(i + 1)?.totalPorsiTerbuang ?? 0)
  chart = new Chart(canvas.value, {
    type: 'bar',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { stacked: true },
        y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } },
      },
      plugins: { legend: { position: 'bottom' } },
    },
  })
  wastedChart = new Chart(wastedCanvas.value, {
    type: 'bar',
    data: {
      labels,
      datasets: [{ label: 'Porsi terbuang', data: wasted, backgroundColor: getComputedStyle(wastedCanvas.value).getPropertyValue('--color-bgn-navy').trim() }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      plugins: { legend: { position: 'bottom' } },
    },
  })
}
watch([period, year], load)
onMounted(load)
onBeforeUnmount(() => {
  revision++
  clearCharts()
})
</script>
<template>
  <section class="space-y-5">
    <PageHeader
      back-to="/mbg3/pengiriman"
      title="Statistik Distribusi"
      subtitle="Laporan porsi berdasarkan tanggal distribusi."
    />
    <div class="simbg-card flex flex-wrap items-end gap-3 p-4">
      <label class="simbg-field">
        Periode
        <select v-model="period" class="simbg-input">
          <option value="BULANAN">Bulanan</option>
          <option value="KUARTAL">Kuartal</option>
        </select>
      </label>
      <label class="simbg-field">
        Tahun
        <input v-model.number="year" type="number" min="1" max="9999" class="simbg-input" />
      </label>
    </div>
    <p v-if="error" role="alert" class="simbg-alert" data-tone="danger">
      {{ error }}
    </p>
    <p v-else-if="loading" role="status" class="text-sm text-simbg-muted">Memuat statistik…</p>
    <div class="grid gap-4 sm:grid-cols-3">
      <article
        v-for="(label, key) in {
          totalPorsiDikirim: 'Total porsi dikirim',
          totalPorsiDiterima: 'Total porsi diterima',
          totalPorsiTerbuang: 'Total porsi terbuang',
        }"
        :key="key"
        class="simbg-card min-w-0 p-4 sm:p-5"
      >
        <p class="text-sm text-simbg-muted">{{ label }}</p>
        <p class="mt-2 text-2xl font-semibold text-simbg-primary tabular-nums">
          {{ totals[key as keyof typeof totals].toLocaleString('id-ID') }}
        </p>
      </article>
    </div>
    <div class="grid gap-4 lg:grid-cols-2">
      <div class="simbg-card min-w-0">
        <h2 class="simbg-card-header font-semibold text-simbg-primary">Pengiriman per status akhir</h2>
        <div class="p-4 sm:px-6">
          <div class="h-72">
            <canvas ref="canvas" aria-label="Pengiriman per status akhir"></canvas>
          </div>
        </div>
      </div>
      <div class="simbg-card min-w-0">
        <h2 class="simbg-card-header font-semibold text-simbg-primary">Porsi terbuang per periode</h2>
        <div class="p-4 sm:px-6">
          <div class="h-72">
            <canvas ref="wastedCanvas" aria-label="Porsi terbuang per periode"></canvas>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

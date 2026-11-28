<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Chart from 'chart.js/auto'
import { berandaService, jadwalService, pengirimanService } from '../services/api'
import AppIcon from '../../../shared/AppIcon.vue'
import type { IconName } from '../../../shared/icon-names'
import { akunSesi, rolesLaporan } from '../services/session'
import { useAutoDismiss } from '../composables/useAutoDismiss'
const summary = ref<any>(),
  jadwal = ref<any[]>([]),
  pengiriman = ref<any[]>([]),
  queue = ref<any[]>([]),
  stats = ref<any>(),
  loading = ref(true),
  error = ref(''),
  canvas = ref<HTMLCanvasElement | null>(null),
  now = ref(Date.now())
useAutoDismiss(error)
const operator = computed(() => akunSesi.value?.role === 'OPERATOR_SEKOLAH')
const lihatStatistik = computed(() => rolesLaporan.some((allowed) => allowed === akunSesi.value?.role))
let chart: Chart | undefined, timer: number | undefined
watch(loading, async (value) => {
  if (!value) {
    await nextTick()
    draw()
  }
})
const today = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10),
  month = today.slice(0, 7),
  finals = ['Diterima', 'Diterima Sebagian', 'Ditolak', 'Kedaluwarsa', 'Gagal']
const currentMonth = () =>
  pengiriman.value.filter(
    (p) =>
      String(
        p.tanggalDistribusi || p.jadwal?.tanggalDistribusi || p.waktuBerangkat || '',
      ).startsWith(month) && finals.includes(p.status),
  )
const successRate = () => {
  const a = currentMonth(),
    s = a.filter((p) => ['Diterima', 'Diterima Sebagian'].includes(p.status)).length
  return a.length ? Math.round((s / a.length) * 100) : 0
}
function index(item: any) {
  const raw = String(item.periode ?? item.label ?? item.bulan ?? item.kuartal ?? '')
  const match = raw.match(/[0-9]+/)
  if (raw.includes('-')) return Number(raw.split('-')[1]) - 1
  const names = [
    'januari',
    'februari',
    'maret',
    'april',
    'mei',
    'juni',
    'juli',
    'agustus',
    'september',
    'oktober',
    'november',
    'desember',
  ]
  const m = names.findIndex((x) => raw.toLowerCase().startsWith(x))
  return m >= 0 ? m : match ? Number(match[0]) - 1 : -1
}
function draw() {
  if (!canvas.value) return
  chart?.destroy()
  const items = Array.isArray(stats.value)
    ? stats.value
    : stats.value?.data || stats.value?.items || stats.value?.periode || []
  const labels = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ]
  const keys: [string, string][] = [
    ['diterima', 'Diterima'],
    ['diterimaSebagian', 'Diterima Sebagian'],
    ['ditolak', 'Ditolak'],
    ['kedaluwarsa', 'Kedaluwarsa'],
    ['gagal', 'Gagal'],
  ]
  const colors = ['#10b981', '#84cc16', '#f97316', '#ef4444', '#64748b']
  chart = new Chart(canvas.value, {
    type: 'bar',
    data: {
      labels,
      datasets: keys.map(([key, label], k) => ({
        label,
        data: labels.map((_, i) =>
          items
            .filter((r: any) => index(r) === i)
            .reduce((sum: number, r: any) => {
              const source = r.jumlahPerStatus || r.perStatus || r.status || r
              return sum + Number(source[key] || source[label] || 0)
            }, 0),
        ),
        backgroundColor: colors[k] || '#64748b',
      })),
    },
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
}
async function load() {
  loading.value = true
  error.value = ''
  try {
    const [home, j, p, q, s] = await Promise.all([
      berandaService.summary().catch(() => null),
      operator.value ? Promise.resolve([]) : jadwalService.list(),
      pengirimanService.list(),
      operator.value ? Promise.resolve([]) : pengirimanService.antrian().catch(() => []),
      lihatStatistik.value ? pengirimanService.statistik('BULANAN', new Date().getFullYear()).catch(() => null) : Promise.resolve(null),
    ])
    summary.value = home
    jadwal.value = j || []
    pengiriman.value = p || []
    queue.value = (q || []).sort((a: any, b: any) =>
      String(a.batasWaktuTiba).localeCompare(String(b.batasWaktuTiba)),
    )
    stats.value = s
    await nextTick()
    draw()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat ringkasan.'
  } finally {
    loading.value = false
  }
}
onMounted(() => {
  load()
  timer = window.setInterval(() => (now.value = Date.now()), 30000)
})
onBeforeUnmount(() => {
  chart?.destroy()
  window.clearInterval(timer)
})
const wasted = () =>
  currentMonth().reduce(
    (n, x) =>
      n + Number(x.porsiTerbuang ?? Math.max(0, Number(x.jumlahPorsiDikirim || 0) - Number(x.jumlahPorsiDiterima || 0))),
    0,
  )
const left = (p: any) => Math.ceil((new Date(p.batasWaktuTiba).getTime() - now.value) / 60000)
const cards = computed(() => ([
  {
    label: 'Jadwal hari ini',
    icon: 'i-lucide-clipboard-list',
    accent: 'bg-bgn-sky/45',
    value:
      summary.value?.jadwalHariIni ??
      jadwal.value.filter((x) => x.tanggalDistribusi === today && x.status !== 'Dibatalkan').length,
    note: 'jadwal distribusi',
  },
  {
    label: 'Dalam perjalanan',
    icon: 'i-lucide-truck',
    accent: 'bg-bgn-sky/45',
    to: '/mbg3/pengiriman/antrian-konfirmasi',
    value: summary.value?.dalamPerjalanan ?? queue.value.length,
    note: 'menunggu konfirmasi',
  },
  {
    label: 'Keberhasilan bulan ini',
    icon: 'i-lucide-layout-dashboard',
    accent: 'bg-bgn-green/35',
    value: `${Math.round(summary.value?.successRateBulanIni ?? successRate())}%`,
    note: `${currentMonth().filter((p) => ['Diterima', 'Diterima Sebagian'].includes(p.status)).length} pengiriman berhasil`,
  },
  {
    label: 'Kedaluwarsa / Gagal',
    icon: 'i-lucide-package',
    accent: 'bg-bgn-gold/35',
    value: summary.value?.kedaluwarsaDanGagalBulanIni ?? currentMonth().filter((p) => ['Kedaluwarsa', 'Gagal'].includes(p.status)).length,
    note: 'bulan ini',
  },
  {
    label: 'Porsi terbuang',
    icon: 'i-lucide-utensils',
    accent: 'bg-bgn-gold/35',
    value: Number(summary.value?.totalPorsiTerbuangBulanIni ?? wasted()).toLocaleString('id-ID'),
    note: 'akumulasi porsi',
  },
] satisfies { label: string; icon: IconName; accent: string; value: string | number; note: string; to?: string }[])
  .filter((card) => !operator.value || !card.to))
</script>
<template>
  <div class="space-y-6">
    <section class="rounded-2xl bg-simbg-primary p-6 text-white sm:p-8">
      <h1 class="text-3xl sm:text-4xl">Ringkasan Distribusi Porsi</h1>
    </section>
    <div
      v-if="error"
      class="simbg-alert flex flex-wrap items-center justify-between gap-3"
      data-tone="danger"
      role="alert"
    >
      <span>{{ error }}</span>
      <button type="button" class="simbg-button" data-variant="secondary" @click="load">Coba lagi</button>
    </div>
    <p v-if="loading" class="simbg-card p-8 text-center text-sm text-simbg-muted" role="status">
      Memuat ringkasan…
    </p>
    <template v-else>
      <section
        class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5"
        aria-label="Ringkasan distribusi"
      >
        <article v-for="card in cards" :key="card.label" class="simbg-card min-w-0 p-4">
          <div class="flex items-center gap-3">
            <span
              class="grid size-9 shrink-0 place-items-center rounded-lg text-simbg-primary"
              :class="card.accent"
            >
              <AppIcon :name="card.icon" class="size-4" />
            </span>
            <RouterLink
              v-if="card.to"
              :to="card.to"
              class="text-sm font-medium text-simbg-primary hover:underline"
            >
              {{ card.label }}
            </RouterLink>
            <p v-else class="text-sm font-medium text-simbg-muted">{{ card.label }}</p>
          </div>
          <p class="mt-4 text-2xl font-semibold tracking-tight text-simbg-primary tabular-nums">
            {{ card.value }}
          </p>
          <p class="mt-1 text-xs text-simbg-muted">{{ card.note }}</p>
        </article>
      </section>
      <div class="grid gap-5" :class="{ 'xl:grid-cols-2': !operator && lihatStatistik }">
        <section v-if="!operator" class="simbg-card min-w-0">
          <div class="simbg-card-header flex flex-wrap items-center justify-between gap-3">
            <h2 class="font-semibold text-simbg-primary">Antrian Konfirmasi</h2>
            <RouterLink
              to="/mbg3/pengiriman/antrian-konfirmasi"
              class="simbg-button"
              data-variant="secondary"
            >
              Lihat antrian
              <AppIcon name="i-lucide-arrow-right" class="size-4" />
            </RouterLink>
          </div>
          <p v-if="!queue.length" class="p-8 text-center text-sm text-simbg-muted">
            Semua pengiriman sudah dikonfirmasi.
          </p>
          <ul v-else class="divide-y divide-simbg-border">
            <li
              v-for="p in queue.slice(0, 5)"
              :key="p.id"
              class="flex flex-wrap items-start justify-between gap-2 px-4 py-3 sm:px-6"
            >
              <div class="min-w-0">
                <RouterLink
                  :to="`/mbg3/pengiriman/${p.id}`"
                  class="text-sm font-semibold text-simbg-primary hover:underline"
                >
                  {{ p.namaSekolah || p.sekolah?.namaSekolah || p.sekolah || p.sekolahId }}
                </RouterLink>
                <p class="text-xs text-simbg-muted">{{ p.id }} · {{ p.jumlahPorsiDikirim }} porsi</p>
                <p v-if="left(p) < 0" class="mt-1 text-xs text-rose-700">
                  Porsi tidak layak dikonsumsi, status Kedaluwarsa saat jumlah diterima 0
                </p>
              </div>
              <span
                class="simbg-badge shrink-0"
                :data-tone="left(p) < 0 ? 'danger' : left(p) < 30 ? 'warning' : 'info'"
              >
                {{ left(p) < 0 ? `Lewat ${Math.abs(left(p))} menit` : `Sisa ${left(p)} menit` }}
              </span>
            </li>
          </ul>
        </section>
        <section v-if="lihatStatistik" class="simbg-card min-w-0">
          <div class="simbg-card-header flex flex-wrap items-center justify-between gap-3">
            <h2 class="font-semibold text-simbg-primary">
              Statistik Distribusi {{ new Date().getFullYear() }}
            </h2>
            <RouterLink to="/mbg3/pengiriman/statistik" class="simbg-button" data-variant="secondary">
              Lihat statistik
              <AppIcon name="i-lucide-arrow-right" class="size-4" />
            </RouterLink>
          </div>
          <p v-if="!stats" class="p-8 text-center text-sm text-simbg-muted">Statistik belum tersedia.</p>
          <div v-else class="p-4 sm:px-6">
            <div class="h-72">
              <canvas ref="canvas" aria-label="Statistik pengiriman bulanan"></canvas>
            </div>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

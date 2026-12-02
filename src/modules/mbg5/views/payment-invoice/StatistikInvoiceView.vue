<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import { PaymentInvoiceService } from '../../services/payment-invoice.service'
import type { StatistikResponse } from '../../types/payment-invoice'
import { formatDate, formatRupiah } from '../../utils/format'

const statistik = ref<StatistikResponse | null>(null)
const isLoading = ref(true)
const error = ref<string | null>(null)
const filterError = ref<string | null>(null)
const startDate = ref('')
const endDate = ref('')

const isAllDataEmpty = computed(() => {
  if (!statistik.value) return false
  const invEmpty = statistik.value.invoiceStatistics.length === 0
  const claimsTotal = statistik.value.claimStatistics.reduce((sum, item) => sum + (item.jumlah || 0), 0)
  return invEmpty && claimsTotal === 0
})

function formatBarDate(dateStr?: string): string {
  if (!dateStr) return '-'
  const parts = dateStr.split('-')
  if (parts.length === 2) {
    return formatDate(`${parts[0]}-${parts[1]}-01`)
  }
  return formatDate(dateStr)
}

const maxInvoiceAmount = computed(() => {
  if (!statistik.value || !statistik.value.invoiceStatistics.length) return 1
  const max = Math.max(...statistik.value.invoiceStatistics.map((i) => i.totalNominal || 0))
  return max > 0 ? max : 1
})

function getBarHeight(nominal: number): string {
  if (!nominal || nominal <= 0) return '0%'
  const pct = (nominal / maxInvoiceAmount.value) * 100
  return `${Math.max(4, Math.round(pct))}%`
}

const maxClaimCount = computed(() => {
  if (!statistik.value || !statistik.value.claimStatistics.length) return 1
  const counts = statistik.value.claimStatistics.map((c) => c.jumlah || 0)
  const max = Math.max(0, ...counts)
  return max > 0 ? max : 1
})

const claimRows = computed(() => {
  const orderedConfig = [
    { status: 'DIAJUKAN', label: 'Diajukan', dotColor: 'bg-amber-500', barColor: 'bg-amber-500' },
    { status: 'DISETUJUI', label: 'Disetujui', dotColor: 'bg-bgn-green', barColor: 'bg-bgn-green' },
    { status: 'DITOLAK', label: 'Ditolak', dotColor: 'bg-rose-600', barColor: 'bg-rose-600' },
    { status: 'DIBATALKAN', label: 'Dibatalkan', dotColor: 'bg-slate-400', barColor: 'bg-slate-400' },
  ]

  if (!statistik.value) {
    return orderedConfig.map((cfg) => ({
      ...cfg,
      jumlah: 0,
      totalNominal: 0,
      widthPercent: 0,
    }))
  }

  return orderedConfig.map((cfg) => {
    const found = statistik.value?.claimStatistics?.find((c) => c.status === cfg.status)
    const jumlah = found?.jumlah ?? 0
    const totalNominal = found?.totalNominal ?? 0
    const widthPercent = jumlah > 0 ? (jumlah / maxClaimCount.value) * 100 : 0

    return {
      ...cfg,
      jumlah,
      totalNominal,
      widthPercent,
    }
  })
})

async function loadStatistik() {
  isLoading.value = true
  error.value = null
  try {
    statistik.value = await PaymentInvoiceService.getStatistik({
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    })
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat data statistik invoice'
  } finally {
    isLoading.value = false
  }
}

async function applyFilter() {
  filterError.value = null
  if (startDate.value && endDate.value && endDate.value < startDate.value) {
    filterError.value = 'Tanggal akhir tidak boleh lebih awal dari tanggal awal.'
    return
  }
  await loadStatistik()
}

async function resetFilter() {
  filterError.value = null
  startDate.value = ''
  endDate.value = ''
  await loadStatistik()
}

onMounted(() => {
  void loadStatistik()
})
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Statistik Klaim dan Invoice"
      subtitle="Ringkasan nominal penerbitan invoice bulanan serta distribusi status pengajuan klaim."
      back-to="/mbg5/invoice"
      back-label="Kembali ke Invoice"
    />

    <form class="simbg-card p-4 sm:p-5 space-y-3" @submit.prevent="applyFilter">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="flex flex-wrap items-end gap-3">
          <label class="simbg-field">
            <span>Dari Tanggal</span>
            <input v-model="startDate" type="date" class="simbg-input w-auto" />
          </label>
          <label class="simbg-field">
            <span>Sampai Tanggal</span>
            <input v-model="endDate" type="date" class="simbg-input w-auto" />
          </label>
        </div>

        <div class="flex items-center gap-2">
          <button
            v-if="startDate || endDate"
            type="button"
            class="simbg-button"
            data-variant="secondary"
            @click="resetFilter"
          >
            Reset
          </button>
          <button type="submit" class="simbg-button" :disabled="isLoading">
            Terapkan Filter
          </button>
        </div>
      </div>

      <div v-if="filterError" role="alert" data-tone="warning" class="simbg-alert">
        {{ filterError }}
      </div>
    </form>

    <LoadingSpinner v-if="isLoading" text="Memuat ringkasan statistik..." />

    <div
      v-else-if="error"
      role="alert"
      data-tone="danger"
      class="simbg-alert flex flex-wrap items-center justify-between gap-3"
    >
      <span>{{ error }}</span>
      <button type="button" class="simbg-button" data-variant="secondary" @click="loadStatistik">
        Coba lagi
      </button>
    </div>

    <div v-else-if="isAllDataEmpty" class="simbg-card p-10 text-center">
      <p class="text-base font-semibold text-simbg-text">Belum ada data statistik</p>
      <p class="mt-1 text-sm text-simbg-muted">
        Belum ada data klaim atau invoice untuk rentang periode yang dipilih.
      </p>
    </div>

    <template v-else-if="statistik">
      <div class="simbg-card">
        <div class="simbg-card-header flex items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-semibold text-simbg-primary">Invoice per Bulan</h2>
            <p class="mt-0.5 text-sm text-simbg-muted">Tren nominal tagihan diterbitkan</p>
          </div>
          <span class="simbg-badge">{{ statistik.invoiceStatistics.length }} periode</span>
        </div>

        <div class="p-6">
          <div v-if="statistik.invoiceStatistics.length === 0" class="py-12 text-center text-sm text-simbg-muted">
            Belum ada data penerbitan invoice yang tercatat pada periode ini.
          </div>

          <div v-else class="simbg-scroll flex min-h-56 items-end justify-around gap-4 overflow-x-auto px-4 pb-2 pt-4">
            <div
              v-for="inv in statistik.invoiceStatistics"
              :key="inv.status"
              class="flex max-w-36 flex-1 flex-col items-center"
            >
              <span class="mb-2 whitespace-nowrap text-xs font-medium text-simbg-muted tabular-nums">
                {{ formatRupiah(inv.totalNominal) }}
              </span>
              <div class="flex h-40 w-9 flex-col justify-end overflow-hidden rounded-md bg-bgn-sky/30">
                <div
                  class="w-full rounded-md bg-bgn-navy transition-all duration-500"
                  :style="{ height: getBarHeight(inv.totalNominal) }"
                />
              </div>
              <span class="mt-2.5 whitespace-nowrap text-xs font-semibold text-simbg-text">
                {{ formatBarDate(inv.status) }}
              </span>
              <span class="mt-0.5 whitespace-nowrap text-xs text-simbg-muted tabular-nums">
                {{ inv.jumlah }} invoice
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="simbg-card">
        <div class="simbg-card-header">
          <h2 class="text-base font-semibold text-simbg-primary">Status Klaim</h2>
          <p class="mt-0.5 text-sm text-simbg-muted">Distribusi jumlah dan total nominal klaim berdasarkan status</p>
        </div>

        <div class="space-y-5 p-6">
          <div v-for="row in claimRows" :key="row.status" class="flex items-center gap-4">
            <div class="flex w-32 shrink-0 items-center gap-2.5 sm:w-36">
              <span :class="row.dotColor" class="inline-block size-2.5 shrink-0 rounded-full" />
              <span class="text-sm font-medium text-simbg-text">{{ row.label }}</span>
            </div>
            <div class="h-3.5 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                :class="row.barColor"
                class="h-full rounded-full transition-all duration-500"
                :style="{ width: `${row.widthPercent}%` }"
              />
            </div>
            <div class="w-10 shrink-0 text-right text-sm font-semibold text-simbg-primary tabular-nums">
              {{ row.jumlah }}
            </div>
            <div class="w-28 shrink-0 text-right text-xs text-simbg-muted tabular-nums sm:w-32">
              {{ formatRupiah(row.totalNominal) }}
            </div>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

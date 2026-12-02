<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '../../../shared/AppIcon.vue'
import LoadingSpinner from '../components/LoadingSpinner.vue'
import Mbg5PageHeader from '../components/Mbg5PageHeader.vue'
import { useMbg5Auth } from '../services/access'
import { HomeService } from '../services/home.service'
import type { HomeResponse } from '../types/home'
import { formatRupiah } from '../utils/format'

const authStore = useMbg5Auth()
const homeData = ref<HomeResponse | null>(null)
const isLoading = ref(true)
const error = ref<string | null>(null)

const isKepalaSppg = computed(() => authStore.userRole === 'KEPALA_SPPG')

const currentDate = computed(() =>
  new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }),
)

async function loadSummary() {
  isLoading.value = true
  error.value = null
  try {
    homeData.value = await HomeService.getRingkasan()
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat ringkasan data'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  void loadSummary()
})
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Ringkasan Anggaran dan Tagihan"
      subtitle="Ikhtisar pengelolaan pagu anggaran, alokasi belanja, dan pencairan tagihan sekolah."
    >
      <template #actions>
        <span class="text-sm text-simbg-muted">{{ currentDate }}</span>
      </template>
    </Mbg5PageHeader>

    <LoadingSpinner v-if="isLoading" text="Memuat ringkasan data..." />

    <div
      v-else-if="error"
      role="alert"
      data-tone="danger"
      class="simbg-alert flex flex-wrap items-center justify-between gap-3"
    >
      <span>{{ error }}</span>
      <button type="button" class="simbg-button" data-variant="secondary" @click="loadSummary">
        Coba lagi
      </button>
    </div>

    <div v-else-if="homeData" class="grid grid-cols-1 gap-4 md:grid-cols-3">
      <div class="flex min-h-36 flex-col justify-between rounded-lg bg-bgn-navy p-5 text-white">
        <div class="flex items-center justify-between gap-3">
          <p class="text-sm text-bgn-sky">Total anggaran</p>
          <div class="grid size-8 place-items-center rounded-md bg-white/10 text-bgn-sky">
            <AppIcon name="i-lucide-receipt-text" class="size-4" />
          </div>
        </div>

        <p class="my-2 text-2xl font-semibold tracking-tight tabular-nums">
          {{ formatRupiah(homeData.totalAnggaran) }}
        </p>

        <div class="flex items-center justify-between gap-2 text-xs text-slate-200">
          <span>{{ homeData.jumlahAnggaran ?? 0 }} periode anggaran</span>
          <span class="font-medium text-bgn-green">
            {{ homeData.persentaseTeralokasi ?? 0 }}% teralokasi
          </span>
        </div>
      </div>

      <div class="simbg-card flex min-h-36 flex-col justify-between border-s-4 border-bgn-gold p-5">
        <div class="flex items-center justify-between gap-3">
          <p class="text-sm text-simbg-muted">Sekolah terdaftar</p>
          <div class="grid size-8 place-items-center rounded-md bg-bgn-sky/50 text-simbg-primary">
            <AppIcon name="i-lucide-school" class="size-4" />
          </div>
        </div>

        <p class="my-2 text-2xl font-semibold tracking-tight text-simbg-primary tabular-nums">
          {{ homeData.jumlahSekolah }}
        </p>

        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="text-simbg-muted">Institusi penerima program</span>
          <RouterLink
            to="/mbg5/sekolah"
            class="inline-flex items-center gap-1 font-medium text-simbg-primary hover:underline"
          >
            <span>Lihat</span>
            <AppIcon name="i-lucide-arrow-right" class="size-3.5" />
          </RouterLink>
        </div>
      </div>

      <div class="simbg-card flex min-h-36 flex-col justify-between p-5">
        <div class="flex items-center justify-between gap-3">
          <p class="text-sm text-simbg-muted">
            {{ isKepalaSppg ? 'Invoice klaim Anda' : 'Invoice diterbitkan' }}
          </p>
          <div class="grid size-8 place-items-center rounded-md bg-bgn-sky/50 text-simbg-primary">
            <AppIcon name="i-lucide-clipboard-list" class="size-4" />
          </div>
        </div>

        <p class="my-2 text-2xl font-semibold tracking-tight text-simbg-primary tabular-nums">
          {{ homeData.jumlahInvoice }}
        </p>

        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="text-simbg-muted tabular-nums">
            Nilai {{ formatRupiah(homeData.totalNominalInvoice) }}
          </span>
          <RouterLink
            to="/mbg5/invoice"
            class="inline-flex items-center gap-1 font-medium text-simbg-primary hover:underline"
          >
            <span>Detail</span>
            <AppIcon name="i-lucide-arrow-right" class="size-3.5" />
          </RouterLink>
        </div>
      </div>
    </div>
  </section>
</template>

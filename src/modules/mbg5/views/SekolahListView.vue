<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppIcon from '../../../shared/AppIcon.vue'
import LoadingSpinner from '../components/LoadingSpinner.vue'
import Mbg5PageHeader from '../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../components/Mbg5StatusBadge.vue'
import { AnggaranService } from '../services/anggaran.service'
import { SekolahService } from '../services/sekolah.service'
import type { AnggaranResponse } from '../types/anggaran'
import type { SekolahResponse } from '../types/sekolah'

const sekolahList = ref<SekolahResponse[]>([])
const activeBudgetMap = ref<Record<string, number>>({})
const searchQuery = ref('')
const isLoading = ref(true)
const error = ref<string | null>(null)

const filteredSekolah = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return sekolahList.value
  return sekolahList.value.filter(
    (s) =>
      s.nama?.toLowerCase().includes(q) ||
      s.id?.toLowerCase().includes(q) ||
      s.npsn?.toLowerCase().includes(q) ||
      s.educationLevel?.toLowerCase().includes(q) ||
      s.address?.toLowerCase().includes(q),
  )
})

function getActiveBudgetCount(sekolahId: string): number {
  return activeBudgetMap.value[sekolahId] || 0
}

async function loadData() {
  isLoading.value = true
  error.value = null
  try {
    const [sekolahData, anggaranData] = await Promise.all([
      SekolahService.getAllSekolah(),
      AnggaranService.getAllAnggaran().catch((): AnggaranResponse[] => []),
    ])

    sekolahList.value = sekolahData
    const counts: Record<string, number> = {}
    for (const ang of anggaranData) {
      const sId = ang.sekolahId
      if (sId && (!ang.status || ang.status.toUpperCase() === 'AKTIF')) {
        counts[sId] = (counts[sId] || 0) + 1
      }
    }
    activeBudgetMap.value = counts
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat data sekolah'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  void loadData()
})
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Data Sekolah"
      subtitle="Institusi pendidikan mitra yang terdaftar pada layanan MBG 2 (read-only)."
    />

    <LoadingSpinner v-if="isLoading" text="Memuat data sekolah..." />

    <div
      v-else-if="error"
      role="alert"
      data-tone="danger"
      class="simbg-alert flex flex-wrap items-center justify-between gap-3"
    >
      <span>{{ error }}</span>
      <button type="button" class="simbg-button" data-variant="secondary" @click="loadData">
        Coba lagi
      </button>
    </div>

    <div v-else class="simbg-card">
      <div class="simbg-card-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-simbg-primary">Direktori Sekolah</h2>
          <p class="mt-0.5 text-sm text-simbg-muted">{{ filteredSekolah.length }} institusi terdaftar</p>
        </div>

        <label class="relative block w-full sm:w-64">
          <span class="sr-only">Cari sekolah</span>
          <AppIcon
            name="i-lucide-search"
            class="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-simbg-muted"
          />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari sekolah..."
            class="simbg-input ps-8"
          />
        </label>
      </div>

      <div class="simbg-table-wrap">
        <table class="simbg-table">
          <thead>
            <tr>
              <th>Institusi</th>
              <th>ID Sekolah</th>
              <th>Jenjang</th>
              <th>Status Mitra</th>
              <th>Alamat</th>
              <th>Anggaran Aktif</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in filteredSekolah" :key="item.id">
              <td>
                <div class="flex items-center gap-3">
                  <div
                    class="grid size-8 shrink-0 place-items-center rounded-md bg-bgn-sky/50 text-xs font-semibold text-simbg-primary"
                  >
                    {{ item.nama ? item.nama.charAt(0).toUpperCase() : 'S' }}
                  </div>
                  <div>
                    <div class="font-medium text-simbg-text">{{ item.nama }}</div>
                    <div v-if="item.npsn" class="text-xs text-simbg-muted">NPSN {{ item.npsn }}</div>
                  </div>
                </div>
              </td>
              <td class="font-mono text-xs text-simbg-text">{{ item.id }}</td>
              <td>
                <span class="simbg-badge" data-tone="info">{{ item.educationLevel || '-' }}</span>
              </td>
              <td>
                <Mbg5StatusBadge :status="item.statusMitra || 'AKTIF'" kind="sekolah" />
              </td>
              <td class="max-w-md whitespace-normal">{{ item.address || '-' }}</td>
              <td class="tabular-nums">
                <span :class="getActiveBudgetCount(item.id) > 0 ? 'font-medium text-simbg-text' : 'text-simbg-muted'">
                  {{ getActiveBudgetCount(item.id) }} periode
                </span>
              </td>
            </tr>

            <tr v-if="sekolahList.length === 0">
              <td colspan="6" class="simbg-table-empty">Belum ada data sekolah.</td>
            </tr>
            <tr v-else-if="filteredSekolah.length === 0">
              <td colspan="6" class="simbg-table-empty">
                Tidak ada sekolah yang cocok dengan pencarian "{{ searchQuery }}".
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

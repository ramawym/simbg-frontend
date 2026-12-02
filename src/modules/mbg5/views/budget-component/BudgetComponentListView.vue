<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../../components/Mbg5StatusBadge.vue'
import { useMbg5Auth } from '../../services/access'
import { AnggaranService } from '../../services/anggaran.service'
import { BudgetComponentService } from '../../services/budget-component.service'
import type { AnggaranResponse } from '../../types/anggaran'
import type { BudgetComponentResponse } from '../../types/budget-component'
import { formatRupiah } from '../../utils/format'

const route = useRoute()
const authStore = useMbg5Auth()

const componentsList = ref<BudgetComponentResponse[]>([])
const anggaranList = ref<AnggaranResponse[]>([])
const selectedAnggaranId = ref<string>(typeof route.query.anggaranId === 'string' ? route.query.anggaranId : '')
const isLoading = ref(true)
const error = ref<string | null>(null)

const selectedAnggaran = computed(
  () => anggaranList.value.find((a) => a.id === selectedAnggaranId.value) || null,
)

const filteredComponents = computed(() => {
  if (!selectedAnggaranId.value) return componentsList.value
  return componentsList.value.filter((c) => c.anggaranId === selectedAnggaranId.value)
})

const totalAllocatedSum = computed(() =>
  filteredComponents.value.reduce((acc, cur) => acc + (cur.allocatedAmount || 0), 0),
)

const parentTotalAnggaran = computed(() => {
  if (selectedAnggaran.value) return selectedAnggaran.value.totalAnggaran || 0
  return anggaranList.value.reduce((acc, cur) => acc + (cur.totalAnggaran || 0), 0)
})

async function loadData() {
  isLoading.value = true
  error.value = null
  try {
    const [comps, angs] = await Promise.all([
      BudgetComponentService.getAll(),
      AnggaranService.getAllAnggaran().catch((): AnggaranResponse[] => []),
    ])
    componentsList.value = comps
    anggaranList.value = angs
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat komponen anggaran'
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
      title="Komponen Anggaran"
      subtitle="Kelola rincian komponen belanja berdasarkan katalog bahan baku MBG 1."
    >
      <template #actions>
        <RouterLink
          v-if="authStore.canManageAnggaran"
          :to="selectedAnggaranId ? `/mbg5/budget-component/tambah?anggaranId=${selectedAnggaranId}` : '/mbg5/budget-component/tambah'"
          class="simbg-button"
        >
          Tambah Komponen
        </RouterLink>
      </template>
    </Mbg5PageHeader>

    <LoadingSpinner v-if="isLoading" text="Memuat data komponen anggaran..." />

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

    <template v-else>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div class="simbg-card p-4">
          <p class="text-sm text-simbg-muted">Total alokasi komponen</p>
          <p class="mt-1 text-2xl font-semibold text-simbg-primary tabular-nums">
            {{ formatRupiah(totalAllocatedSum) }}
          </p>
        </div>

        <div class="simbg-card p-4">
          <p class="text-sm text-simbg-muted">
            {{ selectedAnggaran ? `Total pagu (${selectedAnggaran.id})` : 'Total pagu anggaran induk' }}
          </p>
          <p class="mt-1 text-2xl font-semibold text-simbg-primary tabular-nums">
            {{ formatRupiah(parentTotalAnggaran) }}
          </p>
        </div>

        <div class="simbg-card p-4">
          <label class="simbg-field">
            <span class="text-simbg-muted">Filter anggaran induk</span>
            <select v-model="selectedAnggaranId" class="simbg-input">
              <option value="">Semua anggaran</option>
              <option v-for="ang in anggaranList" :key="ang.id" :value="ang.id">
                {{ ang.id }} · {{ ang.namaSekolah || ang.sekolahId }}
              </option>
            </select>
          </label>
        </div>
      </div>

      <div class="simbg-card">
        <div class="simbg-table-wrap">
          <table class="simbg-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Komponen</th>
                <th>Bahan Baku Terkait</th>
                <th>Anggaran</th>
                <th>Alokasi</th>
                <th>Basis Tarif</th>
                <th>Maks. Tarif</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in filteredComponents" :key="item.id">
                <td class="font-mono text-xs font-semibold text-simbg-primary">{{ item.id }}</td>
                <td class="font-medium text-simbg-text">{{ item.componentName }}</td>
                <td>
                  <span v-if="item.bahanBakuId || item.satuan" class="simbg-badge" data-tone="info">
                    {{ item.bahanBakuId || item.componentName }}
                    <template v-if="item.satuan"> · {{ item.satuan }}</template>
                  </span>
                  <span v-else class="text-simbg-muted">-</span>
                </td>
                <td class="font-mono text-xs">{{ item.anggaranId }}</td>
                <td class="font-medium text-simbg-text tabular-nums">{{ formatRupiah(item.allocatedAmount) }}</td>
                <td>
                  <Mbg5StatusBadge :status="item.rateBasis" kind="rate" />
                </td>
                <td class="tabular-nums">{{ formatRupiah(item.maxRate) }}</td>
                <td class="text-right">
                  <div class="inline-flex items-center gap-2">
                    <RouterLink
                      :to="`/mbg5/budget-component/${item.id}`"
                      class="simbg-button"
                      data-variant="secondary"
                    >
                      Detail
                    </RouterLink>
                    <RouterLink
                      v-if="authStore.canManageAnggaran"
                      :to="`/mbg5/budget-component/${item.id}/edit`"
                      class="simbg-button"
                      data-variant="secondary"
                    >
                      Ubah
                    </RouterLink>
                  </div>
                </td>
              </tr>

              <tr v-if="filteredComponents.length === 0">
                <td colspan="8" class="simbg-table-empty">Belum ada komponen anggaran.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </section>
</template>

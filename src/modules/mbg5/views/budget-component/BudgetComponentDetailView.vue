<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../../components/Mbg5StatusBadge.vue'
import { useMbg5Auth } from '../../services/access'
import { BudgetComponentService } from '../../services/budget-component.service'
import type { BudgetComponentResponse } from '../../types/budget-component'
import { formatRupiah } from '../../utils/format'

const route = useRoute()
const authStore = useMbg5Auth()
const component = ref<BudgetComponentResponse | null>(null)
const isLoading = ref(true)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    component.value = await BudgetComponentService.getById(route.params.id as string)
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat detail komponen'
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Detail Komponen Anggaran"
      subtitle="Rincian alokasi dana, bahan baku terkait, dan batas tarif komponen."
      back-to="/mbg5/budget-component"
      back-label="Kembali ke Daftar Komponen"
    >
      <template #actions>
        <RouterLink
          v-if="component && authStore.canManageAnggaran"
          :to="`/mbg5/budget-component/${component.id}/edit`"
          class="simbg-button"
          data-variant="secondary"
        >
          Ubah Komponen
        </RouterLink>
      </template>
    </Mbg5PageHeader>

    <LoadingSpinner v-if="isLoading" text="Memuat detail komponen anggaran..." />

    <div v-else-if="error" role="alert" data-tone="danger" class="simbg-alert">
      {{ error }}
    </div>

    <div v-else-if="component" class="simbg-card max-w-3xl p-5 sm:p-6">
      <dl class="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <dt class="text-xs font-medium text-simbg-muted">ID Komponen</dt>
          <dd class="mt-1 font-mono font-semibold text-simbg-primary">{{ component.id }}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Anggaran Induk</dt>
          <dd class="mt-1">
            <RouterLink
              :to="`/mbg5/anggaran/${component.anggaranId}`"
              class="font-mono font-semibold text-simbg-primary hover:underline"
            >
              {{ component.anggaranId }}
            </RouterLink>
          </dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Nama Komponen</dt>
          <dd class="mt-1 font-medium text-simbg-text">{{ component.componentName }}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Bahan Baku Terkait (MBG 1)</dt>
          <dd class="mt-1 text-simbg-text">
            {{ component.bahanBakuId || '-' }}
            <template v-if="component.satuan">({{ component.satuan }})</template>
          </dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Basis Tarif</dt>
          <dd class="mt-1">
            <Mbg5StatusBadge :status="component.rateBasis" kind="rate" />
          </dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Batas Maksimal (Max Rate)</dt>
          <dd class="mt-1 font-medium text-simbg-text tabular-nums">{{ formatRupiah(component.maxRate) }}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Alokasi Dana</dt>
          <dd class="mt-1 font-semibold text-simbg-primary tabular-nums">
            {{ formatRupiah(component.allocatedAmount) }}
          </dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Terpakai / Tersisa</dt>
          <dd class="mt-1 text-simbg-text tabular-nums">
            {{ formatRupiah(component.usedAmount ?? 0) }} /
            {{ formatRupiah(component.remainingAmount ?? component.allocatedAmount) }}
          </dd>
        </div>
        <div class="sm:col-span-2">
          <dt class="text-xs font-medium text-simbg-muted">Deskripsi</dt>
          <dd class="mt-1 text-simbg-text">{{ component.description || '-' }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>

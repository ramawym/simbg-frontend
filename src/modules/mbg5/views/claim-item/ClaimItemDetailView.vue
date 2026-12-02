<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import { useMbg5Auth } from '../../services/access'
import { ClaimItemService } from '../../services/claim-item.service'
import type { ClaimItemResponse } from '../../types/claim-item'
import { formatRupiah } from '../../utils/format'

const route = useRoute()
const authStore = useMbg5Auth()
const item = ref<ClaimItemResponse | null>(null)
const isLoading = ref(true)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    item.value = await ClaimItemService.getById(route.params.id as string)
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat detail item klaim'
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Detail Item Klaim"
      subtitle="Rincian kuantitas, harga satuan, komponen anggaran, dan klaim induk terkait."
      back-to="/mbg5/claim-item"
      back-label="Kembali ke Daftar Item"
    >
      <template #actions>
        <RouterLink
          v-if="item && authStore.canCreateOrEditClaim"
          :to="`/mbg5/claim-item/${item.id}/edit`"
          class="simbg-button"
          data-variant="secondary"
        >
          Ubah Item
        </RouterLink>
      </template>
    </Mbg5PageHeader>

    <LoadingSpinner v-if="isLoading" text="Memuat detail item klaim..." />

    <div v-else-if="error" role="alert" data-tone="danger" class="simbg-alert">
      {{ error }}
    </div>

    <div v-else-if="item" class="simbg-card max-w-3xl p-5 sm:p-6">
      <dl class="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <dt class="text-xs font-medium text-simbg-muted">ID Item</dt>
          <dd class="mt-1 font-mono font-semibold text-simbg-primary">{{ item.id }}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Klaim Induk</dt>
          <dd class="mt-1">
            <RouterLink
              :to="`/mbg5/klaim/${item.claimId}`"
              class="font-mono font-semibold text-simbg-primary hover:underline"
            >
              {{ item.claimId }}
            </RouterLink>
          </dd>
        </div>
        <div class="sm:col-span-2">
          <dt class="text-xs font-medium text-simbg-muted">Deskripsi Pengeluaran</dt>
          <dd class="mt-1 font-medium text-simbg-text">{{ item.description }}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Komponen Anggaran</dt>
          <dd class="mt-1">
            <RouterLink
              :to="`/mbg5/budget-component/${item.budgetComponentId}`"
              class="font-mono font-semibold text-simbg-primary hover:underline"
            >
              {{ item.budgetComponentId }}
            </RouterLink>
            <span v-if="item.componentName" class="ml-1.5 text-sm text-simbg-muted">
              ({{ item.componentName }})
            </span>
          </dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Kuantitas</dt>
          <dd class="mt-1 font-medium text-simbg-text tabular-nums">
            {{ item.quantity.toLocaleString('id-ID') }}
          </dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Harga Satuan</dt>
          <dd class="mt-1 font-medium text-simbg-text tabular-nums">
            {{ formatRupiah(item.unitPrice) }}
          </dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-simbg-muted">Total Pengeluaran</dt>
          <dd class="mt-1 text-base font-bold text-simbg-primary tabular-nums">
            {{ formatRupiah(item.amount) }}
          </dd>
        </div>
      </dl>
    </div>
  </section>
</template>

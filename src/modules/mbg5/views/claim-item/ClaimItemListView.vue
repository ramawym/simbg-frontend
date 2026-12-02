<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import { useMbg5Auth } from '../../services/access'
import { ClaimItemService } from '../../services/claim-item.service'
import type { ClaimItemResponse } from '../../types/claim-item'
import { formatRupiah } from '../../utils/format'

const authStore = useMbg5Auth()
const itemList = ref<ClaimItemResponse[]>([])
const isLoading = ref(true)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    itemList.value = await ClaimItemService.getAll()
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat daftar item klaim'
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Daftar Item Klaim"
      subtitle="Rincian item pengeluaran yang terhubung pada pengajuan klaim anggaran."
      back-to="/mbg5/klaim"
      back-label="Kembali ke Daftar Klaim"
    >
      <template #actions>
        <RouterLink
          v-if="authStore.canCreateOrEditClaim"
          to="/mbg5/claim-item/tambah"
          class="simbg-button"
          data-variant="primary"
        >
          Tambah Item Klaim
        </RouterLink>
      </template>
    </Mbg5PageHeader>

    <LoadingSpinner v-if="isLoading" text="Memuat daftar item klaim..." />

    <div v-else-if="error" role="alert" data-tone="danger" class="simbg-alert">
      {{ error }}
    </div>

    <div v-else class="simbg-card overflow-hidden">
      <div class="simbg-table-wrap">
        <table class="simbg-table">
          <thead>
            <tr>
              <th>ID Item</th>
              <th>Deskripsi</th>
              <th>Klaim Induk</th>
              <th class="text-right">Jumlah</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in itemList" :key="item.id">
              <td class="font-mono font-semibold text-simbg-primary">{{ item.id }}</td>
              <td class="text-simbg-text">{{ item.description }}</td>
              <td>
                <RouterLink
                  :to="`/mbg5/klaim/${item.claimId}`"
                  class="font-mono font-semibold text-simbg-primary hover:underline"
                >
                  {{ item.claimId }}
                </RouterLink>
              </td>
              <td class="text-right font-medium text-simbg-text tabular-nums">
                {{ formatRupiah(item.amount) }}
              </td>
              <td class="text-right">
                <div class="inline-flex flex-wrap justify-end gap-2">
                  <RouterLink
                    :to="`/mbg5/claim-item/${item.id}`"
                    class="simbg-button"
                    data-variant="secondary"
                  >
                    Detail
                  </RouterLink>
                  <RouterLink
                    v-if="authStore.canCreateOrEditClaim"
                    :to="`/mbg5/claim-item/${item.id}/edit`"
                    class="simbg-button"
                    data-variant="secondary"
                  >
                    Ubah
                  </RouterLink>
                </div>
              </td>
            </tr>
            <tr v-if="itemList.length === 0">
              <td colspan="5" class="simbg-table-empty">Belum ada item klaim yang tercatat.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

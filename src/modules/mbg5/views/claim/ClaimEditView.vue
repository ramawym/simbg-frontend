<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../../components/Mbg5StatusBadge.vue'
import { ClaimService } from '../../services/claim.service'
import { toast } from '../../services/notice'
import type { UpdateClaimRequest } from '../../types/claim'
import { normalizeClaimStatus, toDateInputValue } from '../../utils/format'

const route = useRoute()
const router = useRouter()
const claimId = route.params.id as string

const isSubmitting = ref(false)
const isLoadingData = ref(true)
const error = ref<string | null>(null)
const existingStatus = ref('')

const formData = ref<UpdateClaimRequest>({
  claimDate: '',
  description: '',
})
const originalForm = ref<UpdateClaimRequest>({
  claimDate: '',
  description: '',
})

const isEditableStatus = computed(() => existingStatus.value === 'DIAJUKAN')
const isDirty = computed(
  () =>
    formData.value.claimDate !== originalForm.value.claimDate ||
    (formData.value.description || '') !== (originalForm.value.description || ''),
)

onMounted(async () => {
  try {
    const existingData = await ClaimService.getById(claimId)
    existingStatus.value = normalizeClaimStatus(existingData.status)
    const initial: UpdateClaimRequest = {
      claimDate: toDateInputValue(existingData.claimDate),
      description: existingData.description || '',
    }
    formData.value = { ...initial }
    originalForm.value = { ...initial }
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat data klaim'
  } finally {
    isLoadingData.value = false
  }
})

const submitForm = async () => {
  if (!isEditableStatus.value || !isDirty.value) return
  isSubmitting.value = true
  error.value = null
  try {
    await ClaimService.update(claimId, { ...formData.value })
    toast.success('Pengajuan klaim berhasil diperbarui')
    router.push(`/mbg5/klaim/${claimId}`)
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal mengubah pengajuan klaim'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Ubah Pengajuan Klaim"
      subtitle="Perbarui tanggal klaim dan keterangan pengajuan yang masih berstatus DIAJUKAN."
      :back-to="`/mbg5/klaim/${claimId}`"
      back-label="Kembali ke Detail Klaim"
    >
      <template v-if="existingStatus" #badges>
        <Mbg5StatusBadge :status="existingStatus" kind="claim" />
      </template>
    </Mbg5PageHeader>

    <LoadingSpinner v-if="isLoadingData" text="Memuat data pengajuan klaim..." />

    <form v-else class="simbg-card max-w-xl space-y-5 p-5 sm:p-6" @submit.prevent="submitForm">
      <div v-if="error" role="alert" data-tone="danger" class="simbg-alert">
        {{ error }}
      </div>
      <div v-if="!isEditableStatus" role="alert" data-tone="warning" class="simbg-alert">
        Klaim berstatus {{ existingStatus || '-' }} tidak dapat diubah. Perubahan hanya diizinkan
        saat berstatus DIAJUKAN.
      </div>

      <div class="simbg-field">
        <label class="simbg-label" for="claim-edit-date">
          Tanggal Klaim <span class="text-rose-600">*</span>
        </label>
        <input
          id="claim-edit-date"
          v-model="formData.claimDate"
          type="date"
          :disabled="!isEditableStatus"
          required
          class="simbg-input"
        />
      </div>

      <div class="simbg-field">
        <label class="simbg-label" for="claim-edit-desc">Deskripsi</label>
        <textarea
          id="claim-edit-desc"
          v-model="formData.description"
          :disabled="!isEditableStatus"
          rows="3"
          placeholder="Deskripsi klaim..."
          class="simbg-input resize-none"
        ></textarea>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-3 border-t border-simbg-border pt-4">
        <RouterLink :to="`/mbg5/klaim/${claimId}`" class="simbg-button" data-variant="secondary">
          Batal
        </RouterLink>
        <button
          type="submit"
          :disabled="isSubmitting || !isEditableStatus || !isDirty || !formData.claimDate"
          class="simbg-button"
          data-variant="primary"
        >
          {{ isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
      </div>
    </form>
  </section>
</template>

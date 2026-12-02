<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../../components/Mbg5StatusBadge.vue'
import { ClaimItemService } from '../../services/claim-item.service'
import { ClaimService } from '../../services/claim.service'
import { toast } from '../../services/notice'
import type { UpdateClaimItemRequest } from '../../types/claim-item'
import { formatRupiah, normalizeClaimStatus } from '../../utils/format'

const route = useRoute()
const router = useRouter()
const itemId = route.params.id as string

const isSubmitting = ref(false)
const isLoadingData = ref(true)
const error = ref<string | null>(null)

const parentClaimId = ref('')
const parentClaimStatus = ref('')

const formData = ref<UpdateClaimItemRequest>({
  description: '',
  quantity: 1,
  unitPrice: 1,
})
const originalData = ref<UpdateClaimItemRequest>({
  description: '',
  quantity: 1,
  unitPrice: 1,
})

const isClaimEditable = computed(() => parentClaimStatus.value === 'DIAJUKAN')
const isFormValid = computed(() =>
  Boolean(
    formData.value.description.trim() &&
      formData.value.quantity > 0 &&
      formData.value.unitPrice > 0,
  ),
)
const isDirty = computed(
  () =>
    formData.value.description !== originalData.value.description ||
    formData.value.quantity !== originalData.value.quantity ||
    formData.value.unitPrice !== originalData.value.unitPrice,
)

onMounted(async () => {
  try {
    const existingData = await ClaimItemService.getById(itemId)
    parentClaimId.value = existingData.claimId || ''
    if (existingData.claimId) {
      const parentClaim = await ClaimService.getById(existingData.claimId).catch(() => null)
      parentClaimStatus.value = parentClaim ? normalizeClaimStatus(parentClaim.status) : ''
    }
    const initial: UpdateClaimItemRequest = {
      description: existingData.description || '',
      quantity: existingData.quantity || 0,
      unitPrice: existingData.unitPrice || 0,
      budgetComponentId: existingData.budgetComponentId,
    }
    formData.value = { ...initial }
    originalData.value = { ...initial }
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat data item klaim'
  } finally {
    isLoadingData.value = false
  }
})

const submitForm = async () => {
  if (!isClaimEditable.value || !isDirty.value || !isFormValid.value) return
  isSubmitting.value = true
  error.value = null
  try {
    await ClaimItemService.update(itemId, formData.value, parentClaimId.value || undefined)
    toast.success('Item klaim berhasil diperbarui')
    router.push(parentClaimId.value ? `/mbg5/klaim/${parentClaimId.value}` : `/mbg5/claim-item/${itemId}`)
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memperbarui item klaim'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Ubah Item Klaim"
      subtitle="Perbarui deskripsi, kuantitas, atau harga satuan item klaim."
      :back-to="parentClaimId ? `/mbg5/klaim/${parentClaimId}` : '/mbg5/claim-item'"
      :back-label="parentClaimId ? 'Kembali ke Detail Klaim' : 'Kembali ke Daftar Item'"
    >
      <template v-if="parentClaimStatus" #badges>
        <Mbg5StatusBadge :status="parentClaimStatus" kind="claim" />
      </template>
    </Mbg5PageHeader>

    <LoadingSpinner v-if="isLoadingData" text="Memuat data item klaim..." />

    <form v-else class="simbg-card max-w-2xl space-y-5 p-5 sm:p-6" @submit.prevent="submitForm">
      <div
        v-if="parentClaimId"
        class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-simbg-border bg-simbg-canvas px-4 py-3 text-xs"
      >
        <span class="text-simbg-muted">
          Klaim Induk:
          <RouterLink
            :to="`/mbg5/klaim/${parentClaimId}`"
            class="font-mono font-semibold text-simbg-primary hover:underline"
          >
            {{ parentClaimId }}
          </RouterLink>
        </span>
        <Mbg5StatusBadge :status="parentClaimStatus || '-'" kind="claim" />
      </div>

      <div v-if="!isClaimEditable" role="alert" data-tone="warning" class="simbg-alert">
        Item tidak dapat diubah karena klaim induk tidak berstatus DIAJUKAN (mode hanya-baca).
      </div>

      <div v-if="error" role="alert" data-tone="danger" class="simbg-alert">
        {{ error }}
      </div>

      <div class="simbg-field">
        <label class="simbg-label" for="ci-edit-desc">
          Deskripsi <span class="text-rose-600">*</span>
        </label>
        <textarea
          id="ci-edit-desc"
          v-model="formData.description"
          :disabled="!isClaimEditable"
          rows="2"
          required
          class="simbg-input resize-none"
        ></textarea>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="simbg-field">
          <label class="simbg-label" for="ci-edit-qty">
            Kuantitas <span class="text-rose-600">*</span>
          </label>
          <input
            id="ci-edit-qty"
            v-model.number="formData.quantity"
            type="number"
            min="1"
            :disabled="!isClaimEditable"
            required
            class="simbg-input"
          />
        </div>
        <div class="simbg-field">
          <label class="simbg-label" for="ci-edit-price">
            Harga Satuan (Rp) <span class="text-rose-600">*</span>
          </label>
          <input
            id="ci-edit-price"
            v-model.number="formData.unitPrice"
            type="number"
            min="1"
            :disabled="!isClaimEditable"
            required
            class="simbg-input"
          />
        </div>
      </div>

      <div
        class="flex items-center justify-between rounded-xl border border-simbg-border bg-simbg-canvas px-4 py-3 text-sm"
      >
        <span class="text-simbg-muted">Preview Amount</span>
        <span class="font-bold text-simbg-primary tabular-nums">
          {{ formatRupiah((formData.quantity || 0) * (formData.unitPrice || 0)) }}
        </span>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-3 border-t border-simbg-border pt-4">
        <RouterLink
          :to="parentClaimId ? `/mbg5/klaim/${parentClaimId}` : '/mbg5/claim-item'"
          class="simbg-button"
          data-variant="secondary"
        >
          Batal
        </RouterLink>
        <button
          type="submit"
          :disabled="isSubmitting || !isClaimEditable || !isDirty || !isFormValid"
          class="simbg-button"
          data-variant="primary"
        >
          {{ isSubmitting ? 'Menyimpan...' : 'Perbarui Item Klaim' }}
        </button>
      </div>
    </form>
  </section>
</template>

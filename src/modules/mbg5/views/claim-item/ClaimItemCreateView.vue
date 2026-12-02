<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import { BudgetComponentService } from '../../services/budget-component.service'
import { ClaimItemService } from '../../services/claim-item.service'
import { ClaimService } from '../../services/claim.service'
import { toast } from '../../services/notice'
import type { BudgetComponentResponse } from '../../types/budget-component'
import type { ClaimResponse } from '../../types/claim'
import type { CreateClaimItemRequest } from '../../types/claim-item'
import { formatRupiah } from '../../utils/format'

const router = useRouter()
const isSubmitting = ref(false)
const isLoadingComponents = ref(false)
const error = ref<string | null>(null)

const eligibleClaims = ref<ClaimResponse[]>([])
const budgetComponents = ref<BudgetComponentResponse[]>([])

const formData = ref<CreateClaimItemRequest>({
  description: '',
  quantity: 1,
  unitPrice: 0,
  claimId: '',
  budgetComponentId: '',
})

const selectedComponent = computed(() =>
  budgetComponents.value.find((b) => b.id === formData.value.budgetComponentId),
)

const isFormValid = computed(() =>
  Boolean(
    formData.value.claimId &&
      formData.value.budgetComponentId &&
      formData.value.description.trim() &&
      formData.value.quantity > 0 &&
      formData.value.unitPrice > 0,
  ),
)

const getRemainingAmount = (bc: BudgetComponentResponse) => {
  if (bc.remainingAmount !== undefined && bc.remainingAmount !== null) return bc.remainingAmount
  return (bc.allocatedAmount || 0) - (bc.usedAmount || 0)
}

const onClaimChange = async () => {
  formData.value.budgetComponentId = ''
  const selectedClaim = eligibleClaims.value.find((c) => c.id === formData.value.claimId)
  if (!selectedClaim?.anggaranId) {
    budgetComponents.value = []
    return
  }
  isLoadingComponents.value = true
  try {
    budgetComponents.value = await BudgetComponentService.getByAnggaranId(selectedClaim.anggaranId)
  } catch {
    budgetComponents.value = []
  } finally {
    isLoadingComponents.value = false
  }
}

const onComponentChange = () => {
  if (selectedComponent.value && (!formData.value.unitPrice || formData.value.unitPrice <= 0)) {
    formData.value.unitPrice = selectedComponent.value.maxRate || 0
  }
}

onMounted(async () => {
  try {
    eligibleClaims.value = await ClaimService.getAll({ status: 'DIAJUKAN' })
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat daftar klaim'
  }
})

const submitForm = async () => {
  if (!isFormValid.value) return
  isSubmitting.value = true
  error.value = null
  try {
    await ClaimItemService.create(formData.value)
    toast.success('Item klaim berhasil ditambahkan')
    router.push(`/mbg5/klaim/${formData.value.claimId}`)
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal menyimpan item klaim'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Tambah Item Klaim"
      subtitle="Tambahkan item pengeluaran pada klaim yang masih berstatus DIAJUKAN."
      back-to="/mbg5/claim-item"
      back-label="Kembali ke Daftar Item"
    />

    <form class="simbg-card max-w-2xl space-y-5 p-5 sm:p-6" @submit.prevent="submitForm">
      <div v-if="error" role="alert" data-tone="danger" class="simbg-alert">
        {{ error }}
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="simbg-field">
          <label class="simbg-label" for="ci-create-claim">
            Klaim Induk (DIAJUKAN) <span class="text-rose-600">*</span>
          </label>
          <select
            id="ci-create-claim"
            v-model="formData.claimId"
            required
            class="simbg-input"
            @change="onClaimChange"
          >
            <option value="" disabled>Pilih klaim berstatus DIAJUKAN...</option>
            <option v-for="cl in eligibleClaims" :key="cl.id" :value="cl.id">
              {{ cl.id }} · {{ cl.description || cl.anggaranId }}
            </option>
          </select>
        </div>

        <div class="simbg-field">
          <label class="simbg-label" for="ci-create-bc">
            Komponen Anggaran <span class="text-rose-600">*</span>
          </label>
          <select
            id="ci-create-bc"
            v-model="formData.budgetComponentId"
            required
            :disabled="!formData.claimId || isLoadingComponents"
            class="simbg-input"
            @change="onComponentChange"
          >
            <option value="" disabled>
              {{ isLoadingComponents ? 'Memuat komponen...' : 'Pilih komponen anggaran...' }}
            </option>
            <option v-for="bc in budgetComponents" :key="bc.id" :value="bc.id">
              {{ bc.componentName }} · Sisa {{ formatRupiah(getRemainingAmount(bc)) }}
            </option>
          </select>
        </div>
      </div>

      <div v-if="selectedComponent" data-tone="info" class="simbg-alert">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>
            Max Rate:
            <strong>
              {{ formatRupiah(selectedComponent.maxRate) }} / {{ selectedComponent.rateBasis }}
            </strong>
          </span>
          <span>
            Alokasi Tersisa:
            <strong>{{ formatRupiah(getRemainingAmount(selectedComponent)) }}</strong>
          </span>
        </div>
      </div>

      <div class="simbg-field">
        <label class="simbg-label" for="ci-create-desc">
          Deskripsi Pengeluaran <span class="text-rose-600">*</span>
        </label>
        <textarea
          id="ci-create-desc"
          v-model="formData.description"
          required
          rows="2"
          class="simbg-input resize-none"
          placeholder="Contoh: Pembelian Beras"
        ></textarea>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="simbg-field">
          <label class="simbg-label" for="ci-create-qty">
            Kuantitas <span class="text-rose-600">*</span>
          </label>
          <input
            id="ci-create-qty"
            v-model.number="formData.quantity"
            type="number"
            min="1"
            required
            class="simbg-input"
          />
        </div>
        <div class="simbg-field">
          <label class="simbg-label" for="ci-create-price">
            Harga Satuan (Rp) <span class="text-rose-600">*</span>
          </label>
          <input
            id="ci-create-price"
            v-model.number="formData.unitPrice"
            type="number"
            min="1"
            required
            class="simbg-input"
          />
        </div>
      </div>

      <div
        class="flex items-center justify-between rounded-xl border border-simbg-border bg-simbg-canvas px-4 py-3 text-sm"
      >
        <span class="text-simbg-muted">Estimasi Amount</span>
        <span class="font-bold text-simbg-primary tabular-nums">
          {{ formatRupiah((formData.quantity || 0) * (formData.unitPrice || 0)) }}
        </span>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-3 border-t border-simbg-border pt-4">
        <RouterLink to="/mbg5/claim-item" class="simbg-button" data-variant="secondary">
          Batal
        </RouterLink>
        <button
          type="submit"
          :disabled="isSubmitting || !isFormValid"
          class="simbg-button"
          data-variant="primary"
        >
          {{ isSubmitting ? 'Menyimpan...' : 'Simpan Item Klaim' }}
        </button>
      </div>
    </form>
  </section>
</template>

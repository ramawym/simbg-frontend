<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import { BahanBakuService } from '../../services/bahan-baku.service'
import { BudgetComponentService } from '../../services/budget-component.service'
import { toast } from '../../services/notice'
import type {
  BahanBakuOption,
  BudgetComponentResponse,
  UpdateBudgetComponentRequest,
} from '../../types/budget-component'

const route = useRoute()
const router = useRouter()
const componentId = route.params.id as string

const isSubmitting = ref(false)
const isLoadingData = ref(true)
const catalogError = ref<string | null>(null)
const formError = ref<string | null>(null)

const existingComponent = ref<BudgetComponentResponse | null>(null)
const bahanOptions = ref<BahanBakuOption[]>([])
const selectedBahanBakuId = ref('')
const initialSnapshot = ref('')

const formData = ref<UpdateBudgetComponentRequest>({
  bahanBakuId: '',
  componentName: '',
  allocatedAmount: 0,
  maxRate: 0,
  rateBasis: 'PER_PORSI',
  description: '',
})

const selectableBahanOptions = computed(() => {
  const options = bahanOptions.value.filter(
    (b) => (b.status || '').toLowerCase() !== 'nonaktif' || b.id === selectedBahanBakuId.value,
  )
  const fallbackId = existingComponent.value?.bahanBakuId
  if (fallbackId && !options.some((b) => b.id === fallbackId)) {
    options.push({
      id: fallbackId,
      nama: existingComponent.value?.componentName || fallbackId,
      satuan: existingComponent.value?.satuan || '-',
      status: 'nonaktif',
    })
  }
  return options
})

const selectedBahan = computed(
  () => selectableBahanOptions.value.find((b) => b.id === selectedBahanBakuId.value) || null,
)

const currentSnapshot = computed(() =>
  JSON.stringify({
    bahanBakuId: selectedBahanBakuId.value,
    allocatedAmount: formData.value.allocatedAmount,
    maxRate: formData.value.maxRate,
    rateBasis: formData.value.rateBasis,
    description: (formData.value.description || '').trim(),
  }),
)

const hasChanges = computed(() => currentSnapshot.value !== initialSnapshot.value)

const isFormValid = computed(
  () =>
    Boolean(selectedBahan.value) &&
    Number(formData.value.allocatedAmount) > 0 &&
    Number(formData.value.maxRate) > 0 &&
    ['PER_PORSI', 'PER_HARI', 'TOTAL'].includes(formData.value.rateBasis),
)

onMounted(async () => {
  try {
    const [existingData, bahans] = await Promise.all([
      BudgetComponentService.getById(componentId),
      BahanBakuService.getAll().catch((err: unknown) => {
        catalogError.value =
          err instanceof Error ? err.message : 'Gagal memuat katalog bahan baku dari MBG 1'
        return [] as BahanBakuOption[]
      }),
    ])

    existingComponent.value = existingData
    bahanOptions.value = bahans
    const matched = bahans.find(
      (b) =>
        (existingData.bahanBakuId && b.id === existingData.bahanBakuId) ||
        b.nama.toLowerCase() === (existingData.componentName || '').toLowerCase(),
    )
    selectedBahanBakuId.value = matched?.id || existingData.bahanBakuId || ''

    formData.value = {
      bahanBakuId: selectedBahanBakuId.value,
      componentName: existingData.componentName,
      allocatedAmount: existingData.allocatedAmount,
      maxRate: existingData.maxRate,
      rateBasis: existingData.rateBasis,
      description: existingData.description || '',
    }

    initialSnapshot.value = JSON.stringify({
      bahanBakuId: selectedBahanBakuId.value,
      allocatedAmount: formData.value.allocatedAmount,
      maxRate: formData.value.maxRate,
      rateBasis: formData.value.rateBasis,
      description: (formData.value.description || '').trim(),
    })
  } catch (err: unknown) {
    formError.value = err instanceof Error ? err.message : 'Gagal memuat data komponen'
  } finally {
    isLoadingData.value = false
  }
})

const submitForm = async () => {
  if (!selectedBahan.value || !hasChanges.value) return
  formError.value = null
  isSubmitting.value = true
  try {
    await BudgetComponentService.update(componentId, {
      ...formData.value,
      bahanBakuId: selectedBahan.value.id,
      componentName: selectedBahan.value.nama,
    })
    toast.success('Komponen anggaran berhasil diperbarui')
    router.push(`/mbg5/budget-component/${componentId}`)
  } catch (err: unknown) {
    formError.value = err instanceof Error ? err.message : 'Gagal memperbarui komponen anggaran'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Ubah Komponen Anggaran"
      subtitle="Perbarui alokasi dana, batas tarif, basis tarif, atau deskripsi komponen."
      :back-to="`/mbg5/budget-component/${componentId}`"
      back-label="Kembali ke Detail Komponen"
    />

    <LoadingSpinner v-if="isLoadingData" text="Memuat data komponen anggaran..." />

    <form v-else class="simbg-card max-w-2xl space-y-5 p-5 sm:p-6" @submit.prevent="submitForm">
      <div
        v-if="catalogError"
        role="alert"
        :data-tone="selectedBahan ? 'warning' : 'danger'"
        class="simbg-alert"
      >
        {{ catalogError }}
        <template v-if="selectedBahan">
          — Bahan baku sebelumnya tetap dipertahankan sehingga alokasi, tarif, dan deskripsi tetap
          dapat diperbarui.
        </template>
      </div>
      <div v-if="formError" role="alert" data-tone="danger" class="simbg-alert">
        {{ formError }}
      </div>

      <div class="simbg-field">
        <label class="simbg-label" for="bc-edit-bahan">
          Bahan Baku (Katalog MBG 1) <span class="text-rose-600">*</span>
        </label>
        <select
          id="bc-edit-bahan"
          v-model="selectedBahanBakuId"
          :disabled="selectableBahanOptions.length === 0"
          required
          class="simbg-input"
        >
          <option value="" disabled>Pilih bahan baku</option>
          <option v-for="b in selectableBahanOptions" :key="b.id" :value="b.id">
            {{ b.nama }} ({{ b.satuan }}) · {{ b.id
            }}{{ (b.status || '').toLowerCase() === 'nonaktif' ? ' [Nonaktif]' : '' }}
          </option>
        </select>
        <p v-if="selectedBahan" class="simbg-field-message" data-tone="info">
          Nama komponen: {{ selectedBahan.nama }} · Satuan katalog: {{ selectedBahan.satuan }}
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="simbg-field">
          <label class="simbg-label" for="bc-edit-allocated">
            Alokasi Dana (Rp) <span class="text-rose-600">*</span>
          </label>
          <input
            id="bc-edit-allocated"
            v-model.number="formData.allocatedAmount"
            type="number"
            min="1"
            required
            class="simbg-input"
          />
        </div>
        <div class="simbg-field">
          <label class="simbg-label" for="bc-edit-rate">
            Batas Tarif Maksimum (Max Rate) <span class="text-rose-600">*</span>
          </label>
          <input
            id="bc-edit-rate"
            v-model.number="formData.maxRate"
            type="number"
            min="1"
            required
            class="simbg-input"
          />
        </div>
      </div>

      <div class="simbg-field">
        <label class="simbg-label" for="bc-edit-basis">
          Basis Tarif <span class="text-rose-600">*</span>
        </label>
        <select id="bc-edit-basis" v-model="formData.rateBasis" required class="simbg-input">
          <option value="PER_PORSI">PER_PORSI</option>
          <option value="PER_HARI">PER_HARI</option>
          <option value="TOTAL">TOTAL</option>
        </select>
      </div>

      <div class="simbg-field">
        <label class="simbg-label" for="bc-edit-desc">Deskripsi</label>
        <textarea
          id="bc-edit-desc"
          v-model="formData.description"
          rows="3"
          class="simbg-input resize-none"
        ></textarea>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-3 border-t border-simbg-border pt-4">
        <RouterLink
          :to="`/mbg5/budget-component/${componentId}`"
          class="simbg-button"
          data-variant="secondary"
        >
          Batal
        </RouterLink>
        <button
          type="submit"
          :disabled="isSubmitting || (!selectedBahan && Boolean(catalogError)) || !hasChanges || !isFormValid"
          class="simbg-button"
          data-variant="primary"
        >
          {{ isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import { AnggaranService } from '../../services/anggaran.service'
import { BahanBakuService } from '../../services/bahan-baku.service'
import { BudgetComponentService } from '../../services/budget-component.service'
import { toast } from '../../services/notice'
import type { AnggaranResponse } from '../../types/anggaran'
import type { BahanBakuOption, CreateBudgetComponentRequest } from '../../types/budget-component'
import { formatRupiah } from '../../utils/format'

const route = useRoute()
const router = useRouter()

const isLoadingRefs = ref(true)
const isSubmitting = ref(false)
const catalogError = ref<string | null>(null)
const formError = ref<string | null>(null)

const anggaranOptions = ref<AnggaranResponse[]>([])
const bahanOptions = ref<BahanBakuOption[]>([])
const selectedBahanBakuId = ref('')

const formData = ref<CreateBudgetComponentRequest>({
  bahanBakuId: '',
  componentName: '',
  allocatedAmount: 0,
  maxRate: 0,
  rateBasis: 'PER_PORSI',
  description: '',
  anggaranId: typeof route.query.anggaranId === 'string' ? route.query.anggaranId : '',
})

const activeAnggaranOptions = computed(() =>
  anggaranOptions.value.filter((ang) => (ang.status || 'AKTIF').toUpperCase() !== 'NONAKTIF'),
)

const activeBahanOptions = computed(() =>
  bahanOptions.value.filter((b) => (b.status || '').toLowerCase() !== 'nonaktif'),
)

const selectedBahan = computed(
  () => activeBahanOptions.value.find((b) => b.id === selectedBahanBakuId.value) || null,
)

const isFormValid = computed(
  () =>
    Boolean(formData.value.anggaranId) &&
    Boolean(selectedBahan.value) &&
    Number(formData.value.allocatedAmount) > 0 &&
    Number(formData.value.maxRate) > 0 &&
    ['PER_PORSI', 'PER_HARI', 'TOTAL'].includes(formData.value.rateBasis),
)

onMounted(async () => {
  try {
    const [angs, bahans] = await Promise.all([
      AnggaranService.getAllAnggaran().catch((): AnggaranResponse[] => []),
      BahanBakuService.getAll().catch((err: unknown) => {
        catalogError.value =
          err instanceof Error ? err.message : 'Gagal memuat katalog bahan baku dari MBG 1'
        return [] as BahanBakuOption[]
      }),
    ])
    anggaranOptions.value = angs
    bahanOptions.value = bahans
    if (
      formData.value.anggaranId &&
      !activeAnggaranOptions.value.some((ang) => ang.id === formData.value.anggaranId)
    ) {
      formData.value.anggaranId = ''
    }
  } finally {
    isLoadingRefs.value = false
  }
})

const submitForm = async () => {
  if (!selectedBahan.value) return
  formError.value = null
  isSubmitting.value = true
  try {
    await BudgetComponentService.create({
      ...formData.value,
      bahanBakuId: selectedBahan.value.id,
      componentName: selectedBahan.value.nama,
    })
    toast.success('Komponen anggaran berhasil ditambahkan')
    router.push(
      formData.value.anggaranId
        ? `/mbg5/budget-component?anggaranId=${formData.value.anggaranId}`
        : '/mbg5/budget-component',
    )
  } catch (err: unknown) {
    formError.value = err instanceof Error ? err.message : 'Gagal membuat komponen anggaran'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Tambah Komponen Anggaran"
      subtitle="Tambahkan komponen belanja dari katalog bahan baku MBG 1 ke anggaran aktif."
      back-to="/mbg5/budget-component"
      back-label="Kembali ke Daftar Komponen"
    />

    <LoadingSpinner
      v-if="isLoadingRefs"
      text="Memuat daftar anggaran aktif dan katalog bahan baku..."
    />

    <form v-else class="simbg-card max-w-2xl space-y-5 p-5 sm:p-6" @submit.prevent="submitForm">
      <div v-if="catalogError" role="alert" data-tone="danger" class="simbg-alert">
        {{ catalogError }}
      </div>
      <div v-if="formError" role="alert" data-tone="danger" class="simbg-alert">
        {{ formError }}
      </div>

      <div class="simbg-field">
        <label class="simbg-label" for="bc-create-anggaran">
          Anggaran Induk (Aktif) <span class="text-rose-600">*</span>
        </label>
        <select id="bc-create-anggaran" v-model="formData.anggaranId" required class="simbg-input">
          <option value="" disabled>
            {{
              activeAnggaranOptions.length === 0
                ? 'Tidak ada anggaran aktif tersedia'
                : 'Pilih anggaran induk'
            }}
          </option>
          <option v-for="ang in activeAnggaranOptions" :key="ang.id" :value="ang.id">
            {{ ang.id }} · {{ ang.namaSekolah || ang.sekolahId }} (Sisa:
            {{ formatRupiah(ang.remainingAmount ?? ang.totalAnggaran) }})
          </option>
        </select>
      </div>

      <div class="simbg-field">
        <label class="simbg-label" for="bc-create-bahan">
          Bahan Baku (Katalog MBG 1) <span class="text-rose-600">*</span>
        </label>
        <select
          id="bc-create-bahan"
          v-model="selectedBahanBakuId"
          :disabled="Boolean(catalogError) || activeBahanOptions.length === 0"
          required
          class="simbg-input"
        >
          <option value="" disabled>
            {{
              activeBahanOptions.length === 0
                ? 'Tidak ada bahan baku tersedia'
                : 'Pilih bahan baku dari katalog'
            }}
          </option>
          <option v-for="b in activeBahanOptions" :key="b.id" :value="b.id">
            {{ b.nama }} ({{ b.satuan }}) · {{ b.id }}
          </option>
        </select>
        <p v-if="selectedBahan" class="simbg-field-message" data-tone="info">
          Nama komponen: {{ selectedBahan.nama }} · Satuan katalog: {{ selectedBahan.satuan }}
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="simbg-field">
          <label class="simbg-label" for="bc-create-allocated">
            Alokasi Dana (Rp) <span class="text-rose-600">*</span>
          </label>
          <input
            id="bc-create-allocated"
            v-model.number="formData.allocatedAmount"
            type="number"
            min="1"
            required
            class="simbg-input"
          />
        </div>
        <div class="simbg-field">
          <label class="simbg-label" for="bc-create-rate">
            Batas Tarif Maksimum (Max Rate) <span class="text-rose-600">*</span>
          </label>
          <input
            id="bc-create-rate"
            v-model.number="formData.maxRate"
            type="number"
            min="1"
            required
            class="simbg-input"
          />
        </div>
      </div>

      <div class="simbg-field">
        <label class="simbg-label" for="bc-create-basis">
          Basis Tarif <span class="text-rose-600">*</span>
        </label>
        <select id="bc-create-basis" v-model="formData.rateBasis" required class="simbg-input">
          <option value="" disabled>Pilih basis tarif</option>
          <option value="PER_PORSI">PER_PORSI</option>
          <option value="PER_HARI">PER_HARI</option>
          <option value="TOTAL">TOTAL</option>
        </select>
      </div>

      <div class="simbg-field">
        <label class="simbg-label" for="bc-create-desc">Deskripsi</label>
        <textarea
          id="bc-create-desc"
          v-model="formData.description"
          rows="3"
          class="simbg-input resize-none"
          placeholder="Catatan alokasi komponen (opsional)..."
        ></textarea>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-3 border-t border-simbg-border pt-4">
        <RouterLink to="/mbg5/budget-component" class="simbg-button" data-variant="secondary">
          Batal
        </RouterLink>
        <button
          type="submit"
          :disabled="isSubmitting || Boolean(catalogError) || !isFormValid"
          class="simbg-button"
          data-variant="primary"
        >
          {{ isSubmitting ? 'Menyimpan...' : 'Simpan Komponen' }}
        </button>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AppIcon from '../../../../shared/AppIcon.vue'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5Dialog from '../../components/Mbg5Dialog.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../../components/Mbg5StatusBadge.vue'
import { useMbg5Auth } from '../../services/access'
import { AnggaranService } from '../../services/anggaran.service'
import { BahanBakuService } from '../../services/bahan-baku.service'
import { BudgetComponentService } from '../../services/budget-component.service'
import { toast } from '../../services/notice'
import type { AnggaranResponse, UpdateAnggaranRequest } from '../../types/anggaran'
import type { BahanBakuOption, BudgetComponentResponse } from '../../types/budget-component'
import { formatDate, formatDateTime, formatRupiah, toDateInputValue } from '../../utils/format'

const route = useRoute()
const authStore = useMbg5Auth()
const anggaranId = route.params.id as string

const anggaran = ref<AnggaranResponse | null>(null)
const components = ref<BudgetComponentResponse[]>([])
const bahanOptions = ref<BahanBakuOption[]>([])
const isLoading = ref(true)
const isLoadingCatalog = ref(false)
const error = ref<string | null>(null)
const catalogError = ref<string | null>(null)
const modalError = ref<string | null>(null)

const isModalOpen = ref(false)
const isEditing = ref(false)
const editingId = ref<string | null>(null)
const editingFallbackBahan = ref<BahanBakuOption | null>(null)
const editInitialSnapshot = ref('')
const isSubmitting = ref(false)

interface CompFormState {
  bahanBakuId: string
  allocatedAmount: number | null
  maxRate: number | null
  rateBasis: string
  description: string
}

const compForm = ref<CompFormState>({
  bahanBakuId: '',
  allocatedAmount: null,
  maxRate: null,
  rateBasis: 'PER_PORSI',
  description: '',
})

const isAnggaranModalOpen = ref(false)
const isSubmittingAnggaran = ref(false)
const anggaranModalError = ref<string | null>(null)
const anggaranForm = ref<UpdateAnggaranRequest>({
  startPeriod: '',
  endPeriod: '',
  totalAnggaran: 0,
  status: 'AKTIF',
  description: '',
})

const anggaranPeriodError = computed(() => {
  if (anggaranForm.value.startPeriod && anggaranForm.value.endPeriod) {
    if (anggaranForm.value.endPeriod < anggaranForm.value.startPeriod) {
      return 'Tanggal akhir periode tidak boleh mendahului tanggal mulai.'
    }
  }
  return null
})

const isAnggaranFormValid = computed(() =>
  Boolean(anggaranForm.value.startPeriod) &&
  Boolean(anggaranForm.value.endPeriod) &&
  !anggaranPeriodError.value &&
  Number(anggaranForm.value.totalAnggaran) >= Number(anggaran.value?.totalAllocated ?? 0) &&
  Number(anggaranForm.value.totalAnggaran) > 0,
)

const selectableBahanOptions = computed(() => {
  const active = bahanOptions.value.filter(
    (b) =>
      (b.status || '').toLowerCase() !== 'nonaktif' ||
      (isEditing.value && b.id === compForm.value.bahanBakuId),
  )
  if (
    isEditing.value &&
    editingFallbackBahan.value &&
    !active.some((b) => b.id === editingFallbackBahan.value?.id)
  ) {
    return [editingFallbackBahan.value, ...active]
  }
  return active
})

const selectedModalBahan = computed(
  () => selectableBahanOptions.value.find((b) => b.id === compForm.value.bahanBakuId) || null,
)

const isModalFormValid = computed(() =>
  Boolean(selectedModalBahan.value) &&
  Number(compForm.value.allocatedAmount) > 0 &&
  Number(compForm.value.maxRate) > 0 &&
  ['PER_PORSI', 'PER_HARI', 'TOTAL'].includes(compForm.value.rateBasis),
)

const currentEditSnapshot = computed(() =>
  JSON.stringify({
    bahanBakuId: compForm.value.bahanBakuId,
    allocatedAmount: compForm.value.allocatedAmount,
    maxRate: compForm.value.maxRate,
    rateBasis: compForm.value.rateBasis,
    description: (compForm.value.description || '').trim(),
  }),
)

const hasEditChanges = computed(() => currentEditSnapshot.value !== editInitialSnapshot.value)

function getProgressPercent(comp: BudgetComponentResponse): number {
  if (!comp.allocatedAmount || comp.allocatedAmount <= 0) return 0
  const used = comp.usedAmount ?? 0
  const percent = (used / comp.allocatedAmount) * 100
  return Math.min(100, Math.max(0, Math.round(percent)))
}

async function ensureCatalogLoaded() {
  if (bahanOptions.value.length > 0) return
  isLoadingCatalog.value = true
  catalogError.value = null
  try {
    bahanOptions.value = await BahanBakuService.getAll()
  } catch (err: unknown) {
    catalogError.value = err instanceof Error ? err.message : 'Gagal memuat katalog bahan baku dari MBG 1'
  } finally {
    isLoadingCatalog.value = false
  }
}

function openAnggaranEditModal() {
  if (!anggaran.value) return
  anggaranModalError.value = null
  anggaranForm.value = {
    startPeriod: toDateInputValue(anggaran.value.startPeriod),
    endPeriod: toDateInputValue(anggaran.value.endPeriod),
    totalAnggaran: anggaran.value.totalAnggaran,
    status: (anggaran.value.status || 'AKTIF').toUpperCase(),
    description: anggaran.value.description || '',
  }
  isAnggaranModalOpen.value = true
}

function closeAnggaranEditModal() {
  isAnggaranModalOpen.value = false
  anggaranModalError.value = null
}

async function submitAnggaranUpdate() {
  if (!isAnggaranFormValid.value) return
  anggaranModalError.value = null
  isSubmittingAnggaran.value = true
  try {
    await AnggaranService.updateAnggaran(anggaranId, {
      startPeriod: anggaranForm.value.startPeriod,
      endPeriod: anggaranForm.value.endPeriod,
      totalAnggaran: Number(anggaranForm.value.totalAnggaran),
      status: anggaranForm.value.status,
      description: anggaranForm.value.description?.trim() || undefined,
    })
    closeAnggaranEditModal()
    toast.success('Anggaran berhasil diperbarui')
    await loadData()
  } catch (err: unknown) {
    anggaranModalError.value = err instanceof Error ? err.message : 'Gagal memperbarui anggaran'
  } finally {
    isSubmittingAnggaran.value = false
  }
}

async function openCreateModal() {
  isEditing.value = false
  editingId.value = null
  editingFallbackBahan.value = null
  modalError.value = null
  compForm.value = {
    bahanBakuId: '',
    allocatedAmount: null,
    maxRate: null,
    rateBasis: 'PER_PORSI',
    description: '',
  }
  isModalOpen.value = true
  await ensureCatalogLoaded()
}

async function openEditModal(comp: BudgetComponentResponse) {
  isEditing.value = true
  editingId.value = comp.id
  editingFallbackBahan.value = null
  modalError.value = null
  isModalOpen.value = true
  await ensureCatalogLoaded()

  const matched = bahanOptions.value.find(
    (b) =>
      (comp.bahanBakuId && b.id === comp.bahanBakuId) ||
      b.nama.toLowerCase() === (comp.componentName || '').toLowerCase(),
  )
  const resolvedBahanId = matched?.id || comp.bahanBakuId || comp.id
  if (!matched) {
    editingFallbackBahan.value = {
      id: resolvedBahanId,
      nama: comp.componentName,
      kategori: '-',
      satuan: comp.satuan || '-',
      hargaPerSatuan: 0,
      status: 'Nonaktif',
    }
  }

  compForm.value = {
    bahanBakuId: resolvedBahanId,
    allocatedAmount: comp.allocatedAmount,
    maxRate: comp.maxRate,
    rateBasis: comp.rateBasis || 'PER_PORSI',
    description: comp.description || '',
  }
  editInitialSnapshot.value = JSON.stringify({
    bahanBakuId: resolvedBahanId,
    allocatedAmount: compForm.value.allocatedAmount,
    maxRate: compForm.value.maxRate,
    rateBasis: compForm.value.rateBasis,
    description: (compForm.value.description || '').trim(),
  })
}

function closeModal() {
  isModalOpen.value = false
  isEditing.value = false
  editingId.value = null
  editingFallbackBahan.value = null
  modalError.value = null
}

async function submitCompForm() {
  if (!selectedModalBahan.value || !isModalFormValid.value) return
  modalError.value = null
  isSubmitting.value = true
  try {
    if (isEditing.value && editingId.value) {
      await BudgetComponentService.update(editingId.value, {
        bahanBakuId: selectedModalBahan.value.id,
        componentName: selectedModalBahan.value.nama,
        allocatedAmount: compForm.value.allocatedAmount!,
        maxRate: compForm.value.maxRate!,
        rateBasis: compForm.value.rateBasis,
        description: compForm.value.description,
      })
      toast.success('Komponen anggaran berhasil diperbarui')
    } else {
      await BudgetComponentService.create({
        anggaranId,
        bahanBakuId: selectedModalBahan.value.id,
        componentName: selectedModalBahan.value.nama,
        allocatedAmount: compForm.value.allocatedAmount!,
        maxRate: compForm.value.maxRate!,
        rateBasis: compForm.value.rateBasis,
        description: compForm.value.description,
      })
      toast.success('Komponen anggaran berhasil ditambahkan')
    }
    closeModal()
    await loadData()
  } catch (err: unknown) {
    modalError.value = err instanceof Error ? err.message : 'Gagal menyimpan komponen anggaran'
  } finally {
    isSubmitting.value = false
  }
}

async function loadData() {
  error.value = null
  try {
    const [anggaranData, componentsData] = await Promise.all([
      AnggaranService.getAnggaranById(anggaranId),
      BudgetComponentService.getByAnggaranId(anggaranId).catch(() =>
        BudgetComponentService.getAll(anggaranId),
      ),
    ])
    anggaran.value = anggaranData
    components.value = componentsData
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat rincian anggaran'
  }
}

onMounted(async () => {
  isLoading.value = true
  await loadData()
  isLoading.value = false
})
</script>

<template>
  <section class="space-y-6">
    <LoadingSpinner v-if="isLoading" text="Memuat detail anggaran dan komponen..." />

    <div
      v-else-if="error"
      role="alert"
      data-tone="danger"
      class="simbg-alert flex flex-wrap items-center justify-between gap-3"
    >
      <span>{{ error }}</span>
      <RouterLink to="/mbg5/anggaran" class="simbg-button" data-variant="secondary">
        Kembali ke Daftar Anggaran
      </RouterLink>
    </div>

    <template v-else-if="anggaran">
      <Mbg5PageHeader
        :title="anggaran.namaSekolah || anggaran.sekolahId || anggaran.id"
        :subtitle="anggaran.description || 'Rincian pagu dan komponen alokasi anggaran operasional.'"
        back-to="/mbg5/anggaran"
        back-label="Kembali ke Daftar Anggaran"
      >
        <template #badges>
          <span class="simbg-badge font-mono">{{ anggaran.id }}</span>
          <Mbg5StatusBadge :status="anggaran.status" kind="anggaran" />
        </template>

        <template #actions>
          <RouterLink
            :to="`/mbg5/budget-component?anggaranId=${anggaran.id}`"
            class="simbg-button"
            data-variant="secondary"
          >
            Lihat Daftar Komponen
          </RouterLink>

          <button
            v-if="authStore.canManageAnggaran"
            type="button"
            class="simbg-button"
            data-variant="secondary"
            @click="openAnggaranEditModal"
          >
            Ubah Anggaran
          </button>

          <button
            v-if="authStore.canManageAnggaran && anggaran.status !== 'NONAKTIF'"
            type="button"
            class="simbg-button"
            @click="openCreateModal"
          >
            Tambah Komponen
          </button>
        </template>
      </Mbg5PageHeader>

      <div class="simbg-card p-5 sm:p-6">
        <dl class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Sekolah</dt>
            <dd class="mt-1 font-medium text-simbg-text">{{ anggaran.namaSekolah || '-' }}</dd>
            <dd class="font-mono text-xs text-simbg-muted">{{ anggaran.sekolahId }}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Periode Anggaran</dt>
            <dd class="mt-1 font-medium text-simbg-text">
              {{ formatDate(anggaran.startPeriod) }} – {{ formatDate(anggaran.endPeriod) }}
            </dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Total Anggaran</dt>
            <dd class="mt-1 text-lg font-semibold text-simbg-primary tabular-nums">
              {{ formatRupiah(anggaran.totalAnggaran) }}
            </dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Alokasi &amp; Sisa Dana</dt>
            <dd class="mt-1 font-semibold text-simbg-primary tabular-nums">
              Teralokasi: {{ formatRupiah(anggaran.totalAllocated ?? 0) }}
            </dd>
            <dd class="text-xs text-simbg-muted tabular-nums">
              Sisa:
              {{
                formatRupiah(
                  anggaran.remainingAmount ?? anggaran.totalAnggaran - (anggaran.totalAllocated ?? 0),
                )
              }}
            </dd>
          </div>
        </dl>

        <dl class="mt-5 grid grid-cols-2 gap-5 border-t border-simbg-border pt-4 text-sm sm:grid-cols-4">
          <div>
            <dt class="text-xs text-simbg-muted">ID Anggaran</dt>
            <dd class="mt-0.5 font-mono text-xs text-simbg-text">{{ anggaran.id }}</dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Jumlah Komponen</dt>
            <dd class="mt-0.5 font-medium text-simbg-text">{{ components.length }} komponen</dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Dibuat Pada</dt>
            <dd class="mt-0.5 text-simbg-text">{{ formatDateTime(anggaran.createdAt) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Diperbarui Pada</dt>
            <dd class="mt-0.5 text-simbg-text">{{ formatDateTime(anggaran.updatedAt) }}</dd>
          </div>
        </dl>
      </div>

      <div v-if="components.length > 0" class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div v-for="comp in components" :key="comp.id" class="simbg-card space-y-3 p-5">
          <div class="flex items-center justify-between gap-2">
            <div class="grid size-8 place-items-center rounded-md bg-bgn-sky/50 text-simbg-primary">
              <AppIcon name="i-lucide-package" class="size-4" />
            </div>

            <button
              v-if="authStore.canManageAnggaran"
              type="button"
              class="simbg-button"
              data-variant="secondary"
              @click="openEditModal(comp)"
            >
              Ubah
            </button>
          </div>

          <div>
            <h2 class="text-base font-semibold text-simbg-primary">
              {{ comp.componentName }}
              <span v-if="comp.satuan" class="text-xs font-normal text-simbg-muted">({{ comp.satuan }})</span>
            </h2>
            <p class="mt-0.5 text-xs text-simbg-muted tabular-nums">
              {{ formatRupiah(comp.allocatedAmount) }} dialokasikan
            </p>
          </div>

          <div class="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              class="h-full rounded-full bg-simbg-primary transition-all duration-300"
              :style="{ width: `${getProgressPercent(comp)}%` }"
            />
          </div>

          <div class="flex items-center justify-between gap-2 text-xs text-simbg-muted">
            <span class="tabular-nums">
              Tersisa
              {{
                formatRupiah(
                  comp.remainingAmount !== undefined
                    ? comp.remainingAmount
                    : comp.allocatedAmount - (comp.usedAmount || 0),
                )
              }}
            </span>
            <Mbg5StatusBadge :status="comp.rateBasis" kind="rate" />
          </div>
        </div>
      </div>

      <div v-else class="simbg-card p-10 text-center">
        <p class="text-base font-semibold text-simbg-text">Belum ada komponen anggaran</p>
        <p class="mt-1 text-sm text-simbg-muted">
          Klik tombol Tambah Komponen untuk mengalokasikan komponen belanja.
        </p>
      </div>
    </template>

    <Mbg5Dialog
      :open="isModalOpen"
      :title="isEditing ? 'Ubah Komponen Anggaran' : 'Tambah Komponen Anggaran'"
      subtitle="Pilih bahan baku MBG 1 dan tentukan pagu serta tarif maksimal komponen."
      :busy="isSubmitting"
      @close="closeModal"
    >
      <form id="comp-modal-form" class="space-y-4" @submit.prevent="submitCompForm">
        <fieldset :disabled="isSubmitting" class="space-y-4">
          <div v-if="catalogError" role="alert" data-tone="warning" class="simbg-alert">
            {{ catalogError }}
          </div>
          <div v-if="modalError" role="alert" data-tone="danger" class="simbg-alert">
            {{ modalError }}
          </div>

          <label class="simbg-field">
            <span>Bahan Baku (Katalog MBG 1) *</span>
            <select
              v-model="compForm.bahanBakuId"
              :disabled="isLoadingCatalog || selectableBahanOptions.length === 0"
              required
              class="simbg-input"
            >
              <option value="" disabled>
                {{ isLoadingCatalog ? 'Memuat katalog bahan baku...' : 'Pilih bahan baku dari katalog' }}
              </option>
              <option v-for="b in selectableBahanOptions" :key="b.id" :value="b.id">
                {{ b.nama }} ({{ b.satuan }}) · {{ b.id }}
              </option>
            </select>
            <span v-if="selectedModalBahan" class="simbg-field-message">
              Nama komponen: {{ selectedModalBahan.nama }} · Satuan: {{ selectedModalBahan.satuan }}
            </span>
          </label>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label class="simbg-field">
              <span>Alokasi Dana (Rp) *</span>
              <input
                v-model.number="compForm.allocatedAmount"
                type="number"
                min="1"
                required
                placeholder="100000"
                class="simbg-input"
              />
            </label>

            <label class="simbg-field">
              <span>Tarif Maksimum (Rp) *</span>
              <input
                v-model.number="compForm.maxRate"
                type="number"
                min="1"
                required
                placeholder="20000"
                class="simbg-input"
              />
            </label>
          </div>

          <label class="simbg-field">
            <span>Basis Tarif *</span>
            <select v-model="compForm.rateBasis" required class="simbg-input">
              <option value="PER_PORSI">PER_PORSI</option>
              <option value="PER_HARI">PER_HARI</option>
              <option value="TOTAL">TOTAL</option>
            </select>
          </label>

          <label class="simbg-field">
            <span>Deskripsi</span>
            <textarea
              v-model="compForm.description"
              rows="3"
              placeholder="Contoh: Kebutuhan bahan pangan pokok"
              class="simbg-input resize-none"
            />
          </label>
        </fieldset>
      </form>

      <template #footer>
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          :disabled="isSubmitting"
          @click="closeModal"
        >
          Batal
        </button>
        <button
          type="submit"
          form="comp-modal-form"
          class="simbg-button"
          :disabled="isSubmitting || !isModalFormValid || (isEditing && !hasEditChanges)"
        >
          {{ isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
      </template>
    </Mbg5Dialog>

    <Mbg5Dialog
      :open="isAnggaranModalOpen"
      title="Ubah Data Anggaran"
      subtitle="Perbarui periode, nominal pagu, status, atau deskripsi anggaran."
      :busy="isSubmittingAnggaran"
      @close="closeAnggaranEditModal"
    >
      <form id="edit-anggaran-form" class="space-y-4" @submit.prevent="submitAnggaranUpdate">
        <fieldset :disabled="isSubmittingAnggaran" class="space-y-4">
          <div v-if="anggaranModalError" role="alert" data-tone="danger" class="simbg-alert">
            {{ anggaranModalError }}
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label class="simbg-field">
              <span>Mulai Periode *</span>
              <input v-model="anggaranForm.startPeriod" type="date" required class="simbg-input" />
            </label>

            <label class="simbg-field">
              <span>Akhir Periode *</span>
              <input
                v-model="anggaranForm.endPeriod"
                type="date"
                required
                :aria-invalid="Boolean(anggaranPeriodError)"
                class="simbg-input"
              />
            </label>
          </div>

          <p v-if="anggaranPeriodError" data-tone="danger" class="simbg-field-message">
            {{ anggaranPeriodError }}
          </p>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label class="simbg-field">
              <span>Total Anggaran (Rp) *</span>
              <input
                v-model.number="anggaranForm.totalAnggaran"
                type="number"
                :min="Math.max(1, anggaran?.totalAllocated ?? 0)"
                required
                class="simbg-input"
              />
              <span class="simbg-field-message">
                Minimal {{ formatRupiah(anggaran?.totalAllocated ?? 0) }} (total dialokasikan).
              </span>
            </label>

            <label class="simbg-field">
              <span>Status *</span>
              <select v-model="anggaranForm.status" required class="simbg-input">
                <option value="AKTIF">Aktif</option>
                <option value="NONAKTIF">Nonaktif</option>
              </select>
            </label>
          </div>

          <label class="simbg-field">
            <span>Deskripsi</span>
            <textarea v-model="anggaranForm.description" rows="3" class="simbg-input resize-none" />
          </label>
        </fieldset>
      </form>

      <template #footer>
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          :disabled="isSubmittingAnggaran"
          @click="closeAnggaranEditModal"
        >
          Batal
        </button>
        <button
          type="submit"
          form="edit-anggaran-form"
          class="simbg-button"
          :disabled="isSubmittingAnggaran || !isAnggaranFormValid"
        >
          {{ isSubmittingAnggaran ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
      </template>
    </Mbg5Dialog>
  </section>
</template>

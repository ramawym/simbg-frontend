<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '../../../../shared/AppIcon.vue'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5Dialog from '../../components/Mbg5Dialog.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../../components/Mbg5StatusBadge.vue'
import { useMbg5Auth } from '../../services/access'
import { AnggaranService } from '../../services/anggaran.service'
import { toast } from '../../services/notice'
import { SekolahService } from '../../services/sekolah.service'
import type { AnggaranResponse, CreateAnggaranRequest } from '../../types/anggaran'
import type { SekolahResponse } from '../../types/sekolah'
import { formatDate, formatRupiah } from '../../utils/format'

const route = useRoute()
const router = useRouter()
const authStore = useMbg5Auth()

const anggaranList = ref<AnggaranResponse[]>([])
const sekolahList = ref<SekolahResponse[]>([])
const isLoading = ref(true)
const error = ref<string | null>(null)
const sekolahLoadError = ref<string | null>(null)
const createError = ref<string | null>(null)
const searchQuery = ref('')

const isModalOpen = ref(false)
const isSubmitting = ref(false)

const formData = ref<CreateAnggaranRequest>({
  sekolahId: '',
  startPeriod: '',
  endPeriod: '',
  totalAnggaran: 0,
  status: 'AKTIF',
  description: '',
})

const activeSekolahOptions = computed(() =>
  sekolahList.value.filter((s) => (s.statusMitra || '').toUpperCase() !== 'NONAKTIF'),
)

const filteredList = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return anggaranList.value
  return anggaranList.value.filter(
    (item) =>
      item.id.toLowerCase().includes(q) ||
      (item.namaSekolah && item.namaSekolah.toLowerCase().includes(q)) ||
      (item.sekolahId && item.sekolahId.toLowerCase().includes(q)),
  )
})

const periodValidationError = computed(() => {
  if (formData.value.startPeriod && formData.value.endPeriod) {
    if (formData.value.endPeriod < formData.value.startPeriod) {
      return 'Tanggal selesai tidak boleh mendahului tanggal mulai.'
    }
  }
  return null
})

const isCreateFormValid = computed(() =>
  Boolean(formData.value.sekolahId) &&
  Boolean(formData.value.startPeriod) &&
  Boolean(formData.value.endPeriod) &&
  !periodValidationError.value &&
  Number(formData.value.totalAnggaran) > 0,
)

function openCreateModal() {
  createError.value = null
  const firstActive = activeSekolahOptions.value[0]
  formData.value = {
    sekolahId: firstActive ? firstActive.id : '',
    startPeriod: '',
    endPeriod: '',
    totalAnggaran: 0,
    status: 'AKTIF',
    description: '',
  }
  isModalOpen.value = true
}

function closeModal() {
  isModalOpen.value = false
  createError.value = null
  if (route.query.create) {
    void router.replace({ path: '/mbg5/anggaran' })
  }
}

async function submitCreateForm() {
  if (!isCreateFormValid.value) return
  createError.value = null
  isSubmitting.value = true
  try {
    const created = await AnggaranService.createAnggaran({ ...formData.value })
    isModalOpen.value = false
    toast.success('Anggaran berhasil dibuat')
    await router.push(`/mbg5/anggaran/${created.id}`)
  } catch (err: unknown) {
    createError.value = err instanceof Error ? err.message : 'Gagal membuat anggaran'
  } finally {
    isSubmitting.value = false
  }
}

async function loadData() {
  isLoading.value = true
  error.value = null
  sekolahLoadError.value = null
  try {
    const [anggaranData, sekolahData] = await Promise.all([
      AnggaranService.getAllAnggaran(),
      SekolahService.getAllSekolah().catch((err: unknown): SekolahResponse[] => {
        sekolahLoadError.value =
          err instanceof Error
            ? `Daftar sekolah dari MBG 2 belum dapat dimuat (${err.message})`
            : 'Daftar sekolah dari MBG 2 sedang tidak tersedia'
        return []
      }),
    ])
    anggaranList.value = anggaranData
    sekolahList.value = sekolahData
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat data anggaran'
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  await loadData()
  if (route.query.create === 'true' && authStore.canManageAnggaran) {
    openCreateModal()
  }
})
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Anggaran Bantuan"
      subtitle="Kelola periode, pagu anggaran, dan rincian alokasi belanja untuk setiap sekolah."
    >
      <template #actions>
        <button
          v-if="authStore.canManageAnggaran"
          type="button"
          class="simbg-button"
          @click="openCreateModal"
        >
          Tambah Anggaran
        </button>
      </template>
    </Mbg5PageHeader>

    <LoadingSpinner v-if="isLoading" text="Memuat data anggaran..." />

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

    <div v-else class="simbg-card">
      <div class="simbg-card-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-simbg-primary">Daftar Anggaran</h2>
          <p class="mt-0.5 text-sm text-simbg-muted">{{ filteredList.length }} periode tercatat</p>
        </div>

        <label class="relative block w-full sm:w-64">
          <span class="sr-only">Cari sekolah atau ID anggaran</span>
          <AppIcon
            name="i-lucide-search"
            class="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-simbg-muted"
          />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari sekolah atau ID..."
            class="simbg-input ps-8"
          />
        </label>
      </div>

      <div class="simbg-table-wrap">
        <table class="simbg-table">
          <thead>
            <tr>
              <th>ID & Periode</th>
              <th>Sekolah</th>
              <th>Total Anggaran</th>
              <th>Dialokasikan</th>
              <th>Sisa Dana</th>
              <th>Status</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in filteredList" :key="item.id">
              <td>
                <div class="font-mono text-xs font-semibold text-simbg-primary">{{ item.id }}</div>
                <div class="text-xs text-simbg-muted">
                  {{ formatDate(item.startPeriod) }} – {{ formatDate(item.endPeriod) }}
                </div>
              </td>
              <td class="text-simbg-text">{{ item.namaSekolah || item.sekolahId || '-' }}</td>
              <td class="font-medium text-simbg-text tabular-nums">{{ formatRupiah(item.totalAnggaran) }}</td>
              <td class="tabular-nums">{{ formatRupiah(item.totalAllocated ?? 0) }}</td>
              <td class="tabular-nums">
                {{
                  formatRupiah(
                    item.remainingAmount !== undefined
                      ? item.remainingAmount
                      : item.totalAnggaran - (item.totalAllocated || 0),
                  )
                }}
              </td>
              <td>
                <Mbg5StatusBadge :status="item.status" kind="anggaran" />
              </td>
              <td class="text-right">
                <RouterLink
                  :to="`/mbg5/anggaran/${item.id}`"
                  class="simbg-button"
                  data-variant="secondary"
                >
                  Detail
                </RouterLink>
              </td>
            </tr>

            <tr v-if="anggaranList.length === 0">
              <td colspan="7" class="simbg-table-empty">Belum ada data anggaran.</td>
            </tr>
            <tr v-else-if="filteredList.length === 0">
              <td colspan="7" class="simbg-table-empty">
                Tidak ada data anggaran yang sesuai pencarian "{{ searchQuery }}".
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <Mbg5Dialog
      :open="isModalOpen"
      title="Buat Anggaran Baru"
      subtitle="Tetapkan periode dan plafon dana bantuan sekolah."
      :busy="isSubmitting"
      @close="closeModal"
    >
      <form id="create-anggaran-form" class="space-y-4" @submit.prevent="submitCreateForm">
        <fieldset :disabled="isSubmitting" class="space-y-4">
          <div v-if="createError" role="alert" data-tone="danger" class="simbg-alert">
            {{ createError }}
          </div>
          <div v-if="sekolahLoadError" role="status" data-tone="warning" class="simbg-alert">
            {{ sekolahLoadError }}
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label class="simbg-field">
              <span>Sekolah *</span>
              <select v-model="formData.sekolahId" required class="simbg-input">
                <option value="" disabled>
                  {{ activeSekolahOptions.length ? 'Pilih sekolah aktif' : 'Tidak ada sekolah aktif' }}
                </option>
                <option v-for="s in activeSekolahOptions" :key="s.id" :value="s.id">
                  {{ s.nama }} · {{ s.id }}
                </option>
              </select>
            </label>

            <label class="simbg-field">
              <span>Status *</span>
              <select v-model="formData.status" required class="simbg-input">
                <option value="AKTIF">Aktif</option>
                <option value="NONAKTIF">Nonaktif</option>
              </select>
            </label>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label class="simbg-field">
              <span>Mulai Periode *</span>
              <input v-model="formData.startPeriod" type="date" required class="simbg-input" />
            </label>

            <label class="simbg-field">
              <span>Akhir Periode *</span>
              <input
                v-model="formData.endPeriod"
                type="date"
                required
                :aria-invalid="Boolean(periodValidationError)"
                class="simbg-input"
              />
            </label>
          </div>

          <p v-if="periodValidationError" data-tone="danger" class="simbg-field-message">
            {{ periodValidationError }}
          </p>

          <label class="simbg-field">
            <span>Total Anggaran (Rp) *</span>
            <input
              v-model.number="formData.totalAnggaran"
              type="number"
              min="1"
              required
              placeholder="200000000"
              class="simbg-input"
            />
            <span
              v-if="formData.totalAnggaran !== undefined && formData.totalAnggaran <= 0"
              class="simbg-field-message"
            >
              Nominal anggaran harus lebih besar dari 0.
            </span>
          </label>

          <label class="simbg-field">
            <span>Deskripsi</span>
            <textarea
              v-model="formData.description"
              rows="3"
              placeholder="Contoh: Anggaran MBG Semester Ganjil"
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
          form="create-anggaran-form"
          class="simbg-button"
          :disabled="isSubmitting || !isCreateFormValid"
        >
          {{ isSubmitting ? 'Menyimpan...' : 'Simpan Anggaran' }}
        </button>
      </template>
    </Mbg5Dialog>
  </section>
</template>

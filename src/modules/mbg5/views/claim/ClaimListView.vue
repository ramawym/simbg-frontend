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
import { BudgetComponentService } from '../../services/budget-component.service'
import { ClaimService } from '../../services/claim.service'
import { toast } from '../../services/notice'
import { PesananService } from '../../services/pesanan.service'
import type { AnggaranResponse } from '../../types/anggaran'
import type { BudgetComponentResponse } from '../../types/budget-component'
import type { ClaimResponse, CreateClaimItemPayload } from '../../types/claim'
import type { Mbg4PesananDto } from '../../types/pesanan'
import { formatDate, formatRupiah, normalizeClaimStatus } from '../../utils/format'

const router = useRouter()
const route = useRoute()
const authStore = useMbg5Auth()

const claimList = ref<ClaimResponse[]>([])
const anggaranOptions = ref<AnggaranResponse[]>([])
const createBudgetComponents = ref<BudgetComponentResponse[]>([])
const pesananOptions = ref<Mbg4PesananDto[]>([])
const isLoading = ref(true)
const isLoadingComponents = ref(false)
const isLoadingPesanan = ref(false)
const isSubmitting = ref(false)
const error = ref<string | null>(null)
const createError = ref<string | null>(null)
const pesananLoadWarning = ref<string | null>(null)
const searchQuery = ref('')
const filterStatus = ref('')
const filterAnggaranId = ref('')

const showCreateModal = ref(false)
const createForm = ref<{
  anggaranId: string
  pesananId: string
  claimDate: string
  description: string
  items: CreateClaimItemPayload[]
}>({
  anggaranId: '',
  pesananId: '',
  claimDate: new Date().toISOString().split('T')[0] || '',
  description: '',
  items: [],
})

const activeAnggaranOptions = computed(() =>
  anggaranOptions.value.filter((ang) => (ang.status || 'AKTIF').toUpperCase() !== 'NONAKTIF'),
)

const selectedPesanan = computed(
  () => pesananOptions.value.find((po) => po.id === createForm.value.pesananId) ?? null,
)

const approvedCount = computed(
  () => claimList.value.filter((c) => normalizeClaimStatus(c.status) === 'DISETUJUI').length,
)

const pendingReviewCount = computed(
  () => claimList.value.filter((c) => normalizeClaimStatus(c.status) === 'DIAJUKAN').length,
)

const filteredClaims = computed(() => {
  const query = searchQuery.value.toLowerCase().trim()
  if (!query) return claimList.value
  return claimList.value.filter((item) => {
    const id = item.id ? item.id.toLowerCase() : ''
    const status = normalizeClaimStatus(item.status).toLowerCase()
    const anggaran = item.anggaranId ? item.anggaranId.toLowerCase() : ''
    const desc = item.description ? item.description.toLowerCase() : ''
    return id.includes(query) || status.includes(query) || anggaran.includes(query) || desc.includes(query)
  })
})

const createClaimTotalPreview = computed(() =>
  createForm.value.items.reduce((sum, row) => {
    const q = row.quantity || 0
    const p = row.unitPrice || 0
    return sum + (q > 0 && p > 0 ? q * p : 0)
  }, 0),
)

function getRemainingAmount(bc: BudgetComponentResponse): number {
  if (bc.remainingAmount !== undefined && bc.remainingAmount !== null) return bc.remainingAmount
  return (bc.allocatedAmount || 0) - (bc.usedAmount || 0)
}

function getRowValidationError(row: CreateClaimItemPayload): string | null {
  if (!row.budgetComponentId) return null
  const bc = createBudgetComponents.value.find((b) => b.id === row.budgetComponentId)
  if (!bc) return null
  if ((row.unitPrice || 0) > (bc.maxRate || 0)) {
    return `Melebihi batas tarif (${formatRupiah(bc.maxRate)})`
  }
  const totalForComponent = createForm.value.items
    .filter((item) => item.budgetComponentId === row.budgetComponentId)
    .reduce((acc, item) => acc + (item.quantity || 0) * (item.unitPrice || 0), 0)
  const remaining = getRemainingAmount(bc)
  if (totalForComponent > remaining) {
    return `Total melebihi sisa alokasi (${formatRupiah(remaining)})`
  }
  return null
}

const isCreateFormValid = computed(() => {
  if (!createForm.value.anggaranId || !createForm.value.claimDate) return false
  if (createForm.value.items.length === 0) return false
  return createForm.value.items.every((row) => {
    if (!row.budgetComponentId || !row.description.trim()) return false
    if ((row.quantity || 0) <= 0 || (row.unitPrice || 0) <= 0) return false
    return getRowValidationError(row) === null
  })
})

function getItemCount(item: ClaimResponse): number {
  if (item.itemCount !== undefined && item.itemCount !== null) return item.itemCount
  if (item.claimItems && Array.isArray(item.claimItems)) return item.claimItems.length
  return 0
}

function emptyItemRow(): CreateClaimItemPayload {
  return {
    budgetComponentId: createBudgetComponents.value[0]?.id || '',
    description: '',
    quantity: 1,
    unitPrice: createBudgetComponents.value[0]?.maxRate || 0,
  }
}

async function loadCreateComponents(anggaranId: string) {
  if (!anggaranId) {
    createBudgetComponents.value = []
    return
  }
  isLoadingComponents.value = true
  try {
    createBudgetComponents.value = await BudgetComponentService.getByAnggaranId(anggaranId)
  } catch {
    createBudgetComponents.value = await BudgetComponentService.getAll(anggaranId).catch(() => [])
  } finally {
    isLoadingComponents.value = false
  }
}

async function onAnggaranChange() {
  await loadCreateComponents(createForm.value.anggaranId)
  createForm.value.items = [emptyItemRow()]
}

function onCreateComponentSelect(idx: number) {
  const row = createForm.value.items[idx]
  if (!row) return
  const bc = createBudgetComponents.value.find((b) => b.id === row.budgetComponentId)
  if (bc && (!row.unitPrice || row.unitPrice <= 0)) {
    row.unitPrice = bc.maxRate || 0
  }
}

function addCreateItemRow() {
  createForm.value.items.push(emptyItemRow())
}

function removeCreateItemRow(idx: number) {
  if (createForm.value.items.length > 1) {
    createForm.value.items.splice(idx, 1)
  }
}

async function loadCreatePesanan() {
  isLoadingPesanan.value = true
  pesananLoadWarning.value = null
  try {
    pesananOptions.value = await PesananService.getAll()
  } catch (err: unknown) {
    pesananOptions.value = []
    pesananLoadWarning.value =
      err instanceof Error ? err.message : 'Daftar PO SIMBG 4 tidak tersedia (layanan tidak merespons).'
  } finally {
    isLoadingPesanan.value = false
  }
}

function onPesananSelect() {
  if (!selectedPesanan.value) return
  if (!createForm.value.description.trim()) {
    const supplier = selectedPesanan.value.pemasok ? ` (${selectedPesanan.value.pemasok})` : ''
    createForm.value.description = `Klaim pengadaan PO ${selectedPesanan.value.id}${supplier}`
  }
}

async function openCreateModal() {
  createError.value = null
  const defaultAnggaranId = activeAnggaranOptions.value[0]?.id || ''
  createForm.value = {
    anggaranId: defaultAnggaranId,
    pesananId: '',
    claimDate: new Date().toISOString().split('T')[0] || '',
    description: '',
    items: [],
  }
  showCreateModal.value = true
  await Promise.all([loadCreateComponents(defaultAnggaranId), loadCreatePesanan()])
  createForm.value.items = [emptyItemRow()]
}

function closeCreateModal() {
  showCreateModal.value = false
  if (route.query.create) {
    void router.replace({ path: '/mbg5/klaim' })
  }
}

async function submitCreateClaim() {
  if (!isCreateFormValid.value) {
    createError.value = 'Lengkapi seluruh data klaim dan minimal 1 item yang valid.'
    return
  }

  isSubmitting.value = true
  createError.value = null

  try {
    const res = await ClaimService.create({
      anggaranId: createForm.value.anggaranId,
      pesananId: createForm.value.pesananId || undefined,
      claimDate: createForm.value.claimDate,
      description: createForm.value.description,
      items: createForm.value.items.map((i) => ({
        budgetComponentId: i.budgetComponentId,
        description: i.description.trim(),
        quantity: i.quantity,
        unitPrice: i.unitPrice,
      })),
    })
    showCreateModal.value = false
    toast.success(`Klaim ${res.id} berhasil diajukan`)
    await router.push(`/mbg5/klaim/${res.id}`)
  } catch (err: unknown) {
    createError.value = err instanceof Error ? err.message : 'Gagal membuat pengajuan klaim'
  } finally {
    isSubmitting.value = false
  }
}

async function fetchClaims() {
  isLoading.value = true
  error.value = null
  try {
    claimList.value = await ClaimService.getAll({
      status: filterStatus.value || undefined,
      anggaranId: filterAnggaranId.value || undefined,
    })
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat data klaim'
  } finally {
    isLoading.value = false
  }
}

async function loadData() {
  isLoading.value = true
  error.value = null
  try {
    const [claims, anggarans] = await Promise.all([
      ClaimService.getAll({
        status: filterStatus.value || undefined,
        anggaranId: filterAnggaranId.value || undefined,
      }),
      AnggaranService.getAllAnggaran().catch((): AnggaranResponse[] => []),
    ])
    claimList.value = claims
    anggaranOptions.value = anggarans
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat data klaim'
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  await loadData()
  if (route.query.create === 'true' && authStore.canCreateOrEditClaim) {
    await openCreateModal()
  }
})
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Manajemen Klaim"
      subtitle="Tinjau pengajuan, kelola item klaim, dan perbarui status verifikasi klaim."
    >
      <template #actions>
        <button
          v-if="authStore.canCreateOrEditClaim"
          type="button"
          class="simbg-button"
          @click="openCreateModal"
        >
          Buat Klaim
        </button>
      </template>
    </Mbg5PageHeader>

    <div class="flex flex-wrap items-center gap-2">
      <span class="simbg-badge">{{ claimList.length }} klaim tercatat</span>
      <span class="simbg-badge" data-tone="success">{{ approvedCount }} disetujui</span>
      <span class="simbg-badge" data-tone="warning">{{ pendingReviewCount }} diajukan</span>
    </div>

    <div
      v-if="error"
      role="alert"
      data-tone="danger"
      class="simbg-alert flex flex-wrap items-center justify-between gap-3"
    >
      <span>{{ error }}</span>
      <button type="button" class="simbg-button" data-variant="secondary" @click="loadData">
        Coba lagi
      </button>
    </div>

    <LoadingSpinner v-if="isLoading" text="Memuat daftar klaim..." />

    <div v-else class="simbg-card">
      <div class="simbg-card-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-simbg-primary">Daftar Klaim</h2>
          <p class="mt-0.5 text-sm text-simbg-muted">Pengajuan dan rincian klaim sekolah</p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <select
            v-model="filterStatus"
            aria-label="Filter status klaim"
            class="simbg-input w-auto"
            @change="fetchClaims"
          >
            <option value="">Semua Status</option>
            <option value="DIAJUKAN">Diajukan</option>
            <option value="DISETUJUI">Disetujui</option>
            <option value="DITOLAK">Ditolak</option>
            <option value="DIBATALKAN">Dibatalkan</option>
          </select>

          <select
            v-model="filterAnggaranId"
            aria-label="Filter anggaran"
            class="simbg-input w-auto"
            @change="fetchClaims"
          >
            <option value="">Semua Anggaran</option>
            <option v-for="ang in anggaranOptions" :key="ang.id" :value="ang.id">
              {{ ang.id }} · {{ ang.namaSekolah || ang.sekolahId }}
            </option>
          </select>

          <label class="relative block w-full sm:w-56">
            <span class="sr-only">Cari ID atau deskripsi klaim</span>
            <AppIcon
              name="i-lucide-search"
              class="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-simbg-muted"
            />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Cari ID atau deskripsi..."
              class="simbg-input ps-8"
            />
          </label>
        </div>
      </div>

      <div class="simbg-table-wrap">
        <table class="simbg-table">
          <thead>
            <tr>
              <th>ID Klaim</th>
              <th>Tanggal Pengajuan</th>
              <th>Anggaran</th>
              <th>Item</th>
              <th>Nilai Klaim</th>
              <th>Status</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in filteredClaims" :key="item.id">
              <td class="font-mono text-xs font-semibold text-simbg-primary">{{ item.id }}</td>
              <td>{{ formatDate(item.claimDate) }}</td>
              <td class="font-mono text-xs">{{ item.anggaranId || '-' }}</td>
              <td class="tabular-nums">{{ getItemCount(item) }} item</td>
              <td class="font-medium text-simbg-text tabular-nums">{{ formatRupiah(item.totalClaim) }}</td>
              <td>
                <Mbg5StatusBadge :status="item.status" kind="claim" />
              </td>
              <td class="text-right">
                <RouterLink :to="`/mbg5/klaim/${item.id}`" class="simbg-button" data-variant="secondary">
                  Detail
                </RouterLink>
              </td>
            </tr>

            <tr v-if="filteredClaims.length === 0">
              <td colspan="7" class="simbg-table-empty">
                Tidak ada pengajuan klaim yang sesuai dengan filter atau pencarian.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <Mbg5Dialog
      :open="showCreateModal"
      title="Buat dan Ajukan Klaim Baru"
      subtitle="Pilih anggaran aktif, referensi PO (opsional), dan minimal satu item klaim."
      size="xl"
      :busy="isSubmitting"
      @close="closeCreateModal"
    >
      <form id="create-claim-form" class="space-y-4" @submit.prevent="submitCreateClaim">
        <fieldset :disabled="isSubmitting" class="space-y-4">
          <div v-if="createError" role="alert" data-tone="danger" class="simbg-alert">
            {{ createError }}
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label class="simbg-field">
              <span>Anggaran Aktif *</span>
              <select
                v-model="createForm.anggaranId"
                required
                class="simbg-input"
                @change="onAnggaranChange"
              >
                <option value="" disabled>Pilih anggaran aktif...</option>
                <option v-for="ang in activeAnggaranOptions" :key="ang.id" :value="ang.id">
                  {{ ang.namaSekolah || ang.sekolahId || 'Sekolah' }} · {{ ang.id }}
                </option>
              </select>
            </label>

            <label class="simbg-field">
              <span>Tanggal Klaim *</span>
              <input v-model="createForm.claimDate" type="date" required class="simbg-input" />
            </label>
          </div>

          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <label for="claim-po-select" class="text-sm font-medium text-simbg-text">
                Referensi PO Pengadaan (SIMBG 4, Opsional)
              </label>
              <span v-if="isLoadingPesanan" class="text-xs text-simbg-muted">Memuat daftar PO...</span>
            </div>
            <select
              id="claim-po-select"
              v-model="createForm.pesananId"
              class="simbg-input"
              @change="onPesananSelect"
            >
              <option value="">Tanpa referensi PO (klaim manual)</option>
              <option v-for="po in pesananOptions" :key="po.id" :value="po.id">
                {{ po.id }} · {{ po.pemasok || 'Pemasok -' }} · {{ formatDate(po.tanggalPesanan) }} ({{
                  formatRupiah(po.totalNilaiDiterima)
                }})
              </option>
            </select>
            <p v-if="pesananLoadWarning" class="simbg-field-message">
              {{ pesananLoadWarning }} Anda tetap dapat membuat klaim secara manual.
            </p>
            <div
              v-if="selectedPesanan"
              data-tone="info"
              class="simbg-alert flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <span>
                PO <span class="font-mono font-semibold">{{ selectedPesanan.id }}</span>
                · Pemasok: <strong>{{ selectedPesanan.pemasok || '-' }}</strong>
                · Status: <strong>{{ selectedPesanan.status || '-' }}</strong>
              </span>
              <span class="font-semibold tabular-nums">
                Total Diterima: {{ formatRupiah(selectedPesanan.totalNilaiDiterima) }}
              </span>
            </div>
          </div>

          <label class="simbg-field">
            <span>Deskripsi Klaim</span>
            <textarea
              v-model="createForm.description"
              rows="2"
              placeholder="Contoh: Pengajuan belanja bahan makanan minggu ke-2"
              class="simbg-input resize-y"
            />
          </label>

          <div class="border-t border-simbg-border pt-4 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-sm font-semibold text-simbg-primary">Rincian Item Klaim (Min. 1)</h3>
                <p class="text-xs text-simbg-muted">Pilih komponen anggaran dari anggaran induk terpilih.</p>
              </div>
              <button
                type="button"
                class="simbg-button"
                data-variant="secondary"
                :disabled="!createForm.anggaranId || createBudgetComponents.length === 0"
                @click="addCreateItemRow"
              >
                Tambah Item
              </button>
            </div>

            <div v-if="isLoadingComponents" class="text-sm text-simbg-muted">
              Memuat komponen anggaran...
            </div>
            <div
              v-else-if="createForm.anggaranId && createBudgetComponents.length === 0"
              data-tone="warning"
              class="simbg-alert"
            >
              Anggaran ini belum memiliki komponen belanja. Tambahkan komponen anggaran terlebih dahulu.
            </div>

            <div class="space-y-3">
              <div
                v-for="(row, idx) in createForm.items"
                :key="idx"
                class="simbg-card space-y-3 bg-simbg-canvas p-4"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold text-simbg-primary">Item #{{ idx + 1 }}</span>
                  <button
                    v-if="createForm.items.length > 1"
                    type="button"
                    class="simbg-button"
                    data-variant="danger"
                    @click="removeCreateItemRow(idx)"
                  >
                    Hapus
                  </button>
                </div>

                <label class="simbg-field">
                  <span>Komponen Anggaran *</span>
                  <select
                    v-model="row.budgetComponentId"
                    required
                    class="simbg-input"
                    @change="onCreateComponentSelect(idx)"
                  >
                    <option value="" disabled>Pilih komponen...</option>
                    <option v-for="bc in createBudgetComponents" :key="bc.id" :value="bc.id">
                      {{ bc.componentName }} · Sisa {{ formatRupiah(getRemainingAmount(bc)) }} · Maks
                      {{ formatRupiah(bc.maxRate) }}/{{ bc.rateBasis }}
                    </option>
                  </select>
                </label>

                <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label class="simbg-field">
                    <span>Deskripsi Item *</span>
                    <input
                      v-model="row.description"
                      type="text"
                      required
                      placeholder="Misal: Beras 10 kg"
                      class="simbg-input"
                    />
                  </label>

                  <label class="simbg-field">
                    <span>Kuantitas *</span>
                    <input v-model.number="row.quantity" type="number" min="1" required class="simbg-input" />
                  </label>

                  <label class="simbg-field">
                    <span>Harga Satuan (Rp) *</span>
                    <input v-model.number="row.unitPrice" type="number" min="1" required class="simbg-input" />
                  </label>
                </div>

                <div class="flex items-center justify-between text-xs">
                  <span v-if="getRowValidationError(row)" class="font-medium text-rose-700">
                    {{ getRowValidationError(row) }}
                  </span>
                  <span v-else class="text-simbg-muted">Subtotal baris</span>
                  <span class="font-semibold text-simbg-primary tabular-nums">
                    {{ formatRupiah((row.quantity || 0) * (row.unitPrice || 0)) }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div
            data-tone="info"
            class="simbg-alert flex items-center justify-between gap-3 font-medium"
          >
            <span>Perkiraan Total Nominal Klaim</span>
            <span class="text-base font-semibold text-simbg-primary tabular-nums">
              {{ formatRupiah(createClaimTotalPreview) }}
            </span>
          </div>
        </fieldset>
      </form>

      <template #footer>
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          :disabled="isSubmitting"
          @click="closeCreateModal"
        >
          Batal
        </button>
        <button
          type="submit"
          form="create-claim-form"
          class="simbg-button"
          :disabled="isSubmitting || !isCreateFormValid"
        >
          {{ isSubmitting ? 'Mengajukan...' : 'Ajukan Klaim' }}
        </button>
      </template>
    </Mbg5Dialog>
  </section>
</template>

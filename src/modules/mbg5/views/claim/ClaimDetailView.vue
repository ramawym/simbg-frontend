<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5Dialog from '../../components/Mbg5Dialog.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../../components/Mbg5StatusBadge.vue'
import { useMbg5Auth } from '../../services/access'
import { BudgetComponentService } from '../../services/budget-component.service'
import { ClaimItemService } from '../../services/claim-item.service'
import { ClaimService } from '../../services/claim.service'
import { toast } from '../../services/notice'
import type { BudgetComponentResponse } from '../../types/budget-component'
import type { ClaimItemResponse, ClaimResponse } from '../../types/claim'
import { formatDate, formatDateTime, formatRupiah, normalizeClaimStatus } from '../../utils/format'

const route = useRoute()
const authStore = useMbg5Auth()

const claim = ref<ClaimResponse | null>(null)
const claimItems = ref<ClaimItemResponse[]>([])
const budgetComponents = ref<BudgetComponentResponse[]>([])

const isLoading = ref(true)
const error = ref<string | null>(null)
const actionError = ref<string | null>(null)

const showItemModal = ref(false)
const editingItemId = ref<string | null>(null)
const isSubmittingItem = ref(false)
const itemError = ref<string | null>(null)
const itemForm = ref({
  budgetComponentId: '',
  description: '',
  quantity: 1,
  unitPrice: 0,
})
const originalItemForm = ref({
  budgetComponentId: '',
  description: '',
  quantity: 1,
  unitPrice: 0,
})

const showDeleteItemModal = ref(false)
const itemToDelete = ref<ClaimItemResponse | null>(null)
const isDeletingItem = ref(false)

const showStatusModal = ref(false)
const statusStep = ref<'form' | 'confirm'>('form')
const isSubmittingStatus = ref(false)
const statusError = ref<string | null>(null)
const selectedNextStatus = ref('')
const rejectReason = ref('')

const showEditClaimModal = ref(false)
const isSubmittingEditClaim = ref(false)
const editClaimError = ref<string | null>(null)
const editClaimForm = ref({
  claimDate: '',
  description: '',
})

const normalizedStatus = computed(() => normalizeClaimStatus(claim.value?.status))

const isOwnerOrAdmin = computed(() => {
  if (!claim.value) return false
  if (authStore.userRole === 'ADMIN') return true
  if (authStore.userRole === 'KEPALA_SPPG') {
    return !claim.value.createdBy || claim.value.createdBy === authStore.user?.id
  }
  return false
})

const canEditClaim = computed(() => {
  if (!claim.value) return false
  return normalizedStatus.value === 'DIAJUKAN' && isOwnerOrAdmin.value
})

const selectedBudgetComponent = computed(() =>
  budgetComponents.value.find((b) => b.id === itemForm.value.budgetComponentId),
)

const referencedComponents = computed(() => {
  const ids = new Set(claimItems.value.map((i) => i.budgetComponentId))
  return budgetComponents.value.filter((bc) => ids.has(bc.id))
})

const isItemFormValid = computed(() =>
  Boolean(
    itemForm.value.budgetComponentId &&
      itemForm.value.description.trim() &&
      itemForm.value.quantity > 0 &&
      itemForm.value.unitPrice > 0,
  ),
)

const isItemDirty = computed(
  () =>
    itemForm.value.budgetComponentId !== originalItemForm.value.budgetComponentId ||
    itemForm.value.description !== originalItemForm.value.description ||
    itemForm.value.quantity !== originalItemForm.value.quantity ||
    itemForm.value.unitPrice !== originalItemForm.value.unitPrice,
)

function getRemainingAmount(bc: BudgetComponentResponse): number {
  if (bc.remainingAmount !== undefined && bc.remainingAmount !== null) return bc.remainingAmount
  return (bc.allocatedAmount || 0) - (bc.usedAmount || 0)
}

const allowedNextStatuses = computed(() => {
  if (!claim.value) return []
  const current = normalizedStatus.value
  const options: Array<{ value: string; label: string }> = []

  if (current === 'DIAJUKAN' || current === 'DIVERIFIKASI') {
    if (authStore.canProcessClaim) {
      options.push({ value: 'DISETUJUI', label: 'Setujui (DISETUJUI)' })
      options.push({ value: 'DITOLAK', label: 'Tolak (DITOLAK)' })
    }
    if (isOwnerOrAdmin.value) {
      options.push({ value: 'DIBATALKAN', label: 'Batalkan (DIBATALKAN)' })
    }
  } else if (current === 'DITOLAK') {
    if (isOwnerOrAdmin.value && (claim.value.rejectionCount ?? 0) < 3) {
      options.push({ value: 'DIAJUKAN', label: 'Ajukan Kembali (DIAJUKAN)' })
    }
  }
  return options
})

async function loadClaimData() {
  isLoading.value = true
  error.value = null
  try {
    const claimId = route.params.id as string
    const claimData = await ClaimService.getById(claimId)
    claim.value = claimData
    try {
      claimItems.value = await ClaimItemService.getByClaimId(claimId)
    } catch {
      claimItems.value = claimData.claimItems || []
    }
    if (claimData.anggaranId) {
      try {
        budgetComponents.value = await BudgetComponentService.getByAnggaranId(claimData.anggaranId)
      } catch {
        budgetComponents.value = await BudgetComponentService.getAll(claimData.anggaranId)
      }
    }
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat detail klaim'
  } finally {
    isLoading.value = false
  }
}

function openAddItemModal() {
  editingItemId.value = null
  itemError.value = null
  const initial = {
    budgetComponentId: budgetComponents.value[0]?.id || '',
    description: '',
    quantity: 1,
    unitPrice: budgetComponents.value[0]?.maxRate || 0,
  }
  itemForm.value = { ...initial }
  originalItemForm.value = { ...initial }
  showItemModal.value = true
}

function openEditItemModal(item: ClaimItemResponse) {
  editingItemId.value = item.id
  itemError.value = null
  const initial = {
    budgetComponentId: item.budgetComponentId,
    description: item.description,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  }
  itemForm.value = { ...initial }
  originalItemForm.value = { ...initial }
  showItemModal.value = true
}

function closeItemModal() {
  showItemModal.value = false
}

async function submitItemForm() {
  if (!claim.value) return
  if (!isItemFormValid.value) {
    itemError.value = 'Lengkapi seluruh data item klaim dengan nilai lebih dari 0'
    return
  }

  isSubmittingItem.value = true
  itemError.value = null

  try {
    if (editingItemId.value) {
      await ClaimItemService.update(
        editingItemId.value,
        {
          description: itemForm.value.description.trim(),
          quantity: itemForm.value.quantity,
          unitPrice: itemForm.value.unitPrice,
          budgetComponentId: itemForm.value.budgetComponentId,
        },
        claim.value.id,
      )
      toast.success('Item klaim berhasil diperbarui')
    } else {
      await ClaimItemService.create({
        claimId: claim.value.id,
        budgetComponentId: itemForm.value.budgetComponentId,
        description: itemForm.value.description.trim(),
        quantity: itemForm.value.quantity,
        unitPrice: itemForm.value.unitPrice,
      })
      toast.success('Item klaim berhasil ditambahkan')
    }
    closeItemModal()
    await loadClaimData()
  } catch (err: unknown) {
    itemError.value = err instanceof Error ? err.message : 'Gagal menyimpan item klaim'
  } finally {
    isSubmittingItem.value = false
  }
}

function requestDeleteItem(item: ClaimItemResponse) {
  if (!claim.value || claimItems.value.length <= 1) return
  itemToDelete.value = item
  showDeleteItemModal.value = true
}

function closeDeleteItemModal() {
  showDeleteItemModal.value = false
  itemToDelete.value = null
}

async function confirmDeleteItem() {
  if (!claim.value || !itemToDelete.value || claimItems.value.length <= 1) return
  actionError.value = null
  isDeletingItem.value = true
  try {
    await ClaimItemService.delete(itemToDelete.value.id, claim.value.id)
    closeDeleteItemModal()
    toast.success('Item klaim berhasil dihapus')
    await loadClaimData()
  } catch (err: unknown) {
    actionError.value = err instanceof Error ? err.message : 'Gagal menghapus item klaim'
    closeDeleteItemModal()
  } finally {
    isDeletingItem.value = false
  }
}

function openReviewStatusModal() {
  statusError.value = null
  statusStep.value = 'form'
  selectedNextStatus.value = allowedNextStatuses.value[0]?.value || ''
  rejectReason.value = ''
  showStatusModal.value = true
}

function closeStatusModal() {
  showStatusModal.value = false
}

function proceedToStatusConfirm() {
  statusError.value = null
  if (!selectedNextStatus.value) {
    statusError.value = 'Pilih status tujuan terlebih dahulu'
    return
  }
  if (selectedNextStatus.value === 'DITOLAK' && !rejectReason.value.trim()) {
    statusError.value = 'Alasan penolakan wajib diisi ketika menolak klaim'
    return
  }
  statusStep.value = 'confirm'
}

async function submitStatusChange() {
  if (!claim.value || !selectedNextStatus.value) return

  isSubmittingStatus.value = true
  statusError.value = null

  try {
    await ClaimService.updateStatus(claim.value.id, {
      status: selectedNextStatus.value,
      rejectedReason: selectedNextStatus.value === 'DITOLAK' ? rejectReason.value.trim() : undefined,
    })
    closeStatusModal()
    toast.success(`Status klaim berhasil diubah menjadi ${selectedNextStatus.value}`)
    await loadClaimData()
  } catch (err: unknown) {
    statusError.value = err instanceof Error ? err.message : 'Gagal memperbarui status klaim'
  } finally {
    isSubmittingStatus.value = false
  }
}

function openEditClaimModal() {
  if (!claim.value) return
  editClaimError.value = null
  editClaimForm.value = {
    claimDate: (claim.value.claimDate ? claim.value.claimDate.split('T')[0] : '') || '',
    description: claim.value.description || '',
  }
  showEditClaimModal.value = true
}

function closeEditClaimModal() {
  showEditClaimModal.value = false
}

async function submitEditClaim() {
  if (!claim.value) return
  isSubmittingEditClaim.value = true
  editClaimError.value = null

  try {
    await ClaimService.update(claim.value.id, {
      claimDate: editClaimForm.value.claimDate || '',
      description: editClaimForm.value.description,
    })
    closeEditClaimModal()
    toast.success('Data pengajuan klaim berhasil diperbarui')
    await loadClaimData()
  } catch (err: unknown) {
    editClaimError.value = err instanceof Error ? err.message : 'Gagal mengubah pengajuan klaim'
  } finally {
    isSubmittingEditClaim.value = false
  }
}

onMounted(() => {
  void loadClaimData()
})
</script>

<template>
  <section class="space-y-6">
    <LoadingSpinner v-if="isLoading" text="Memuat detail klaim..." />

    <div
      v-else-if="error"
      role="alert"
      data-tone="danger"
      class="simbg-alert flex flex-wrap items-center justify-between gap-3"
    >
      <span>{{ error }}</span>
      <RouterLink to="/mbg5/klaim" class="simbg-button" data-variant="secondary">
        Kembali ke Daftar Klaim
      </RouterLink>
    </div>

    <template v-else-if="claim">
      <Mbg5PageHeader
        :title="claim.description || `Pengajuan Klaim ${claim.id}`"
        :subtitle="`Detail pengajuan klaim ${claim.id}.`"
        back-to="/mbg5/klaim"
        back-label="Kembali ke Daftar Klaim"
      >
        <template #badges>
          <span class="simbg-badge font-mono">{{ claim.id }}</span>
          <Mbg5StatusBadge :status="claim.status" kind="claim" />
        </template>

        <template #actions>
          <button
            v-if="canEditClaim"
            type="button"
            class="simbg-button"
            data-variant="secondary"
            @click="openEditClaimModal"
          >
            Ubah Klaim
          </button>
          <button
            v-if="canEditClaim"
            type="button"
            class="simbg-button"
            data-variant="secondary"
            @click="openAddItemModal"
          >
            Tambah Item
          </button>
          <button
            v-if="allowedNextStatuses.length > 0"
            type="button"
            class="simbg-button"
            @click="openReviewStatusModal"
          >
            Proses Status
          </button>
        </template>
      </Mbg5PageHeader>

      <div
        v-if="actionError"
        role="alert"
        data-tone="danger"
        class="simbg-alert flex flex-wrap items-center justify-between gap-3"
      >
        <span>{{ actionError }}</span>
        <button type="button" class="simbg-button" data-variant="ghost" @click="actionError = null">
          Tutup
        </button>
      </div>

      <div class="simbg-card space-y-5 p-5 sm:p-6">
        <dl class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Anggaran</dt>
            <dd class="mt-1 font-mono font-semibold text-simbg-primary">
              <RouterLink v-if="claim.anggaranId" :to="`/mbg5/anggaran/${claim.anggaranId}`" class="hover:underline">
                {{ claim.anggaranId }}
              </RouterLink>
              <span v-else>-</span>
            </dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Tanggal Klaim</dt>
            <dd class="mt-1 font-medium text-simbg-text">{{ formatDate(claim.claimDate) }}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Total Klaim</dt>
            <dd class="mt-1 text-lg font-semibold text-simbg-primary tabular-nums">
              {{ formatRupiah(claim.totalClaim) }}
            </dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Jumlah Penolakan</dt>
            <dd class="mt-1 font-medium text-simbg-text tabular-nums">{{ claim.rejectionCount ?? 0 }} / 3 kali</dd>
          </div>
        </dl>

        <dl class="grid grid-cols-1 gap-4 border-t border-simbg-border pt-4 text-sm sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <dt class="text-xs text-simbg-muted">Diajukan Oleh</dt>
            <dd class="mt-0.5 font-medium text-simbg-text">{{ claim.createdByName || claim.createdBy || '-' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Waktu Pengajuan</dt>
            <dd class="mt-0.5 text-simbg-text">{{ formatDateTime(claim.submittedAt) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Disetujui Oleh</dt>
            <dd class="mt-0.5 font-medium text-simbg-text">{{ claim.approvedBy || '-' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Waktu Disetujui</dt>
            <dd class="mt-0.5 text-simbg-text">{{ formatDateTime(claim.approvedAt) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Referensi PO (MBG 4)</dt>
            <dd class="mt-0.5 font-mono text-xs text-simbg-text">{{ claim.pesananId || '-' }}</dd>
          </div>
        </dl>

        <div
          v-if="normalizedStatus === 'DITOLAK' && claim.rejectedReason"
          role="alert"
          data-tone="danger"
          class="simbg-alert"
        >
          <p><strong>Alasan Penolakan:</strong> {{ claim.rejectedReason }}</p>
          <p v-if="(claim.rejectionCount ?? 0) >= 3" class="mt-1 font-medium">
            Klaim telah ditolak 3 kali dan tidak dapat diajukan kembali. Silakan buat pengajuan klaim baru.
          </p>
        </div>
      </div>

      <div v-if="referencedComponents.length > 0" class="simbg-card p-5 sm:p-6">
        <h2 class="mb-3 text-base font-semibold text-simbg-primary">Ringkasan Alokasi Komponen Terkait</h2>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            v-for="bc in referencedComponents"
            :key="bc.id"
            class="flex items-center justify-between gap-4 rounded-lg bg-simbg-canvas p-3.5 ring ring-simbg-border"
          >
            <div>
              <p class="font-medium text-simbg-text">{{ bc.componentName }}</p>
              <p class="text-xs text-simbg-muted tabular-nums">
                Alokasi {{ formatRupiah(bc.allocatedAmount) }} · Terpakai {{ formatRupiah(bc.usedAmount) }}
              </p>
            </div>
            <div class="text-right">
              <p class="text-xs text-simbg-muted">Sisa</p>
              <p class="font-semibold text-simbg-primary tabular-nums">{{ formatRupiah(getRemainingAmount(bc)) }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="simbg-card">
        <div class="simbg-card-header flex items-center justify-between gap-3">
          <h2 class="text-base font-semibold text-simbg-primary">Rincian Item ({{ claimItems.length }})</h2>
        </div>

        <div class="simbg-table-wrap">
          <table class="simbg-table">
            <thead>
              <tr>
                <th>Deskripsi Item</th>
                <th>Komponen</th>
                <th>Kuantitas</th>
                <th>Harga Satuan</th>
                <th>Subtotal</th>
                <th v-if="canEditClaim" class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="claimItems.length === 0">
                <td :colspan="canEditClaim ? 6 : 5" class="simbg-table-empty">
                  Belum ada item untuk klaim ini.
                </td>
              </tr>
              <tr v-for="item in claimItems" :key="item.id">
                <td class="font-medium text-simbg-text">{{ item.description }}</td>
                <td>{{ item.componentName || item.budgetComponentId }}</td>
                <td class="tabular-nums">{{ item.quantity }} item</td>
                <td class="tabular-nums">{{ formatRupiah(item.unitPrice) }}</td>
                <td class="font-medium text-simbg-text tabular-nums">{{ formatRupiah(item.amount) }}</td>
                <td v-if="canEditClaim" class="text-right">
                  <div class="inline-flex items-center gap-2">
                    <button
                      type="button"
                      class="simbg-button"
                      data-variant="secondary"
                      @click="openEditItemModal(item)"
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      class="simbg-button"
                      data-variant="danger"
                      :disabled="claimItems.length <= 1"
                      :title="claimItems.length <= 1 ? 'Klaim harus memiliki minimal 1 item' : 'Hapus item'"
                      @click="requestDeleteItem(item)"
                    >
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <Mbg5Dialog
      :open="showItemModal"
      :title="editingItemId ? 'Ubah Item Klaim' : 'Tambah Item Klaim'"
      subtitle="Pilih komponen anggaran dan masukkan rincian kuantitas serta harga satuan."
      :busy="isSubmittingItem"
      @close="closeItemModal"
    >
      <form id="claim-item-modal-form" class="space-y-4" @submit.prevent="submitItemForm">
        <fieldset :disabled="isSubmittingItem" class="space-y-4">
          <div v-if="itemError" role="alert" data-tone="danger" class="simbg-alert">
            {{ itemError }}
          </div>

          <label class="simbg-field">
            <span>Komponen Anggaran *</span>
            <select v-model="itemForm.budgetComponentId" required class="simbg-input">
              <option value="" disabled>Pilih komponen anggaran...</option>
              <option v-for="bc in budgetComponents" :key="bc.id" :value="bc.id">
                {{ bc.componentName }} · Sisa {{ formatRupiah(getRemainingAmount(bc)) }} · Maks
                {{ formatRupiah(bc.maxRate) }}/{{ bc.rateBasis }}
              </option>
            </select>
            <span v-if="selectedBudgetComponent" class="simbg-field-message">
              Tarif maksimal {{ formatRupiah(selectedBudgetComponent.maxRate) }} /
              {{ selectedBudgetComponent.rateBasis }} · Sisa alokasi
              {{ formatRupiah(getRemainingAmount(selectedBudgetComponent)) }}
            </span>
          </label>

          <label class="simbg-field">
            <span>Deskripsi Item *</span>
            <input
              v-model="itemForm.description"
              type="text"
              required
              placeholder="Contoh: Beras 25 kg"
              class="simbg-input"
            />
          </label>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label class="simbg-field">
              <span>Kuantitas *</span>
              <input v-model.number="itemForm.quantity" type="number" min="1" required class="simbg-input" />
            </label>
            <label class="simbg-field">
              <span>Harga Satuan (Rp) *</span>
              <input v-model.number="itemForm.unitPrice" type="number" min="1" required class="simbg-input" />
            </label>
          </div>

          <div data-tone="info" class="simbg-alert flex items-center justify-between gap-3 font-medium">
            <span>Subtotal</span>
            <span class="text-base font-semibold text-simbg-primary tabular-nums">
              {{ formatRupiah((itemForm.quantity || 0) * (itemForm.unitPrice || 0)) }}
            </span>
          </div>
        </fieldset>
      </form>

      <template #footer>
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          :disabled="isSubmittingItem"
          @click="closeItemModal"
        >
          Batal
        </button>
        <button
          type="submit"
          form="claim-item-modal-form"
          class="simbg-button"
          :disabled="isSubmittingItem || !isItemFormValid || (Boolean(editingItemId) && !isItemDirty)"
        >
          {{ isSubmittingItem ? 'Menyimpan...' : editingItemId ? 'Simpan Perubahan' : 'Tambah Item' }}
        </button>
      </template>
    </Mbg5Dialog>

    <Mbg5Dialog
      :open="showDeleteItemModal && Boolean(itemToDelete)"
      title="Hapus Item Klaim"
      subtitle="Konfirmasi penghapusan item dari pengajuan klaim."
      size="sm"
      :busy="isDeletingItem"
      @close="closeDeleteItemModal"
    >
      <p class="text-sm text-simbg-text">
        Apakah Anda yakin ingin menghapus item
        <strong>"{{ itemToDelete?.description }}"</strong>
        ({{ formatRupiah(itemToDelete?.amount) }}) dari klaim ini?
      </p>

      <template #footer>
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          :disabled="isDeletingItem"
          @click="closeDeleteItemModal"
        >
          Batal
        </button>
        <button
          type="button"
          class="simbg-button"
          data-variant="danger"
          :disabled="isDeletingItem"
          @click="confirmDeleteItem"
        >
          {{ isDeletingItem ? 'Menghapus...' : 'Ya, Hapus Item' }}
        </button>
      </template>
    </Mbg5Dialog>

    <Mbg5Dialog
      :open="showStatusModal"
      :title="statusStep === 'confirm' ? 'Konfirmasi Perubahan Status' : 'Proses Status Klaim'"
      subtitle="Perbarui status pengajuan klaim sesuai kewenangan role."
      size="sm"
      :busy="isSubmittingStatus"
      @close="closeStatusModal"
    >
      <form
        v-if="statusStep === 'form'"
        id="claim-status-form"
        class="space-y-4"
        @submit.prevent="proceedToStatusConfirm"
      >
        <div v-if="statusError" role="alert" data-tone="danger" class="simbg-alert">
          {{ statusError }}
        </div>

        <div class="simbg-card flex items-center justify-between gap-3 bg-simbg-canvas p-3.5 text-sm">
          <span class="text-simbg-muted">Status saat ini</span>
          <Mbg5StatusBadge :status="claim?.status" kind="claim" />
        </div>

        <label v-if="allowedNextStatuses.length > 0" class="simbg-field">
          <span>Pilih Status Berikutnya *</span>
          <select v-model="selectedNextStatus" required class="simbg-input">
            <option value="" disabled>Pilih status tujuan...</option>
            <option v-for="st in allowedNextStatuses" :key="st.value" :value="st.value">
              {{ st.label }}
            </option>
          </select>
        </label>

        <div v-else data-tone="warning" class="simbg-alert">
          Tidak ada aksi status yang tersedia untuk role atau status klaim ini.
        </div>

        <label v-if="selectedNextStatus === 'DITOLAK'" class="simbg-field">
          <span>Alasan Penolakan *</span>
          <textarea
            v-model="rejectReason"
            required
            rows="3"
            placeholder="Jelaskan alasan penolakan klaim ini..."
            class="simbg-input"
          />
        </label>

        <div v-if="selectedNextStatus === 'DISETUJUI'" data-tone="info" class="simbg-alert">
          <p class="font-medium">Persetujuan tercatat otomatis atas nama:</p>
          <p class="mt-0.5">{{ authStore.user?.nama || authStore.user?.username || '-' }}</p>
        </div>
      </form>

      <div v-else class="space-y-4">
        <div v-if="statusError" role="alert" data-tone="danger" class="simbg-alert">
          {{ statusError }}
        </div>

        <div class="simbg-card space-y-2 bg-simbg-canvas p-4 text-sm">
          <div class="flex justify-between gap-2">
            <span class="text-simbg-muted">ID Klaim</span>
            <span class="font-mono font-semibold text-simbg-primary">{{ claim?.id }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-simbg-muted">Total Klaim</span>
            <span class="font-semibold text-simbg-text tabular-nums">{{ formatRupiah(claim?.totalClaim) }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-simbg-muted">Status Tujuan</span>
            <Mbg5StatusBadge :status="selectedNextStatus" kind="claim" />
          </div>
          <div v-if="selectedNextStatus === 'DITOLAK'" class="border-t border-simbg-border pt-2">
            <span class="block text-xs text-simbg-muted">Alasan Penolakan</span>
            <span class="font-medium text-rose-700">{{ rejectReason }}</span>
          </div>
        </div>
      </div>

      <template #footer>
        <template v-if="statusStep === 'form'">
          <button type="button" class="simbg-button" data-variant="secondary" @click="closeStatusModal">
            Batal
          </button>
          <button
            v-if="allowedNextStatuses.length > 0"
            type="submit"
            form="claim-status-form"
            class="simbg-button"
            :disabled="!selectedNextStatus || (selectedNextStatus === 'DITOLAK' && !rejectReason.trim())"
          >
            Lanjutkan
          </button>
        </template>
        <template v-else>
          <button
            type="button"
            class="simbg-button"
            data-variant="secondary"
            :disabled="isSubmittingStatus"
            @click="statusStep = 'form'"
          >
            Kembali
          </button>
          <button
            type="button"
            class="simbg-button"
            :data-variant="selectedNextStatus === 'DITOLAK' || selectedNextStatus === 'DIBATALKAN' ? 'danger' : undefined"
            :disabled="isSubmittingStatus"
            @click="submitStatusChange"
          >
            {{ isSubmittingStatus ? 'Memproses...' : 'Ya, Konfirmasi' }}
          </button>
        </template>
      </template>
    </Mbg5Dialog>

    <Mbg5Dialog
      :open="showEditClaimModal"
      title="Ubah Pengajuan Klaim"
      subtitle="Perbarui tanggal atau deskripsi klaim yang masih berstatus diajukan."
      :busy="isSubmittingEditClaim"
      @close="closeEditClaimModal"
    >
      <form id="edit-claim-modal-form" class="space-y-4" @submit.prevent="submitEditClaim">
        <fieldset :disabled="isSubmittingEditClaim" class="space-y-4">
          <div v-if="editClaimError" role="alert" data-tone="danger" class="simbg-alert">
            {{ editClaimError }}
          </div>

          <label class="simbg-field">
            <span>Tanggal Klaim *</span>
            <input v-model="editClaimForm.claimDate" type="date" required class="simbg-input" />
          </label>

          <label class="simbg-field">
            <span>Deskripsi</span>
            <textarea
              v-model="editClaimForm.description"
              rows="3"
              placeholder="Deskripsi klaim..."
              class="simbg-input"
            />
          </label>
        </fieldset>
      </form>

      <template #footer>
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          :disabled="isSubmittingEditClaim"
          @click="closeEditClaimModal"
        >
          Batal
        </button>
        <button
          type="submit"
          form="edit-claim-modal-form"
          class="simbg-button"
          :disabled="isSubmittingEditClaim || !editClaimForm.claimDate"
        >
          {{ isSubmittingEditClaim ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
      </template>
    </Mbg5Dialog>
  </section>
</template>

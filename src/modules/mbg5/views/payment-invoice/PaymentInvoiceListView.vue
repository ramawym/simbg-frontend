<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '../../../../shared/AppIcon.vue'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5Dialog from '../../components/Mbg5Dialog.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../../components/Mbg5StatusBadge.vue'
import { useMbg5Auth } from '../../services/access'
import { ClaimService } from '../../services/claim.service'
import { toast } from '../../services/notice'
import { PaymentInvoiceService } from '../../services/payment-invoice.service'
import type { ClaimResponse } from '../../types/claim'
import type { PaymentInvoiceResponse } from '../../types/payment-invoice'
import { formatDate, formatRupiah, normalizeClaimStatus } from '../../utils/format'

const router = useRouter()
const route = useRoute()
const authStore = useMbg5Auth()

const invoiceList = ref<PaymentInvoiceResponse[]>([])
const allClaims = ref<ClaimResponse[]>([])
const isLoading = ref(true)
const isSubmitting = ref(false)
const error = ref<string | null>(null)
const createError = ref<string | null>(null)
const searchQuery = ref('')
const filterStatus = ref('')
const filterPeriode = ref('')

const showCreateModal = ref(false)
const createForm = ref({
  claimId: '',
  invoiceDate: new Date().toISOString().split('T')[0] || '',
  dueDate: '',
})

function setDefaultDates() {
  const today = new Date()
  const due = new Date(today)
  due.setDate(due.getDate() + 14)
  createForm.value.invoiceDate = today.toISOString().split('T')[0] || ''
  createForm.value.dueDate = due.toISOString().split('T')[0] || ''
}

const unpaidCount = computed(
  () => invoiceList.value.filter((i) => (i.status || 'BELUM_DIBAYAR') === 'BELUM_DIBAYAR').length,
)

const partialCount = computed(
  () => invoiceList.value.filter((i) => i.status === 'DIBAYAR_SEBAGIAN').length,
)

const paidCount = computed(() => invoiceList.value.filter((i) => i.status === 'LUNAS').length)

const totalAmount = computed(() =>
  invoiceList.value.reduce((acc, curr) => acc + (curr.totalAmount || 0), 0),
)

const availableClaims = computed(() => {
  const existingClaimIds = new Set<string>()
  for (const inv of invoiceList.value) {
    if (inv.claimId) existingClaimIds.add(inv.claimId)
    if (inv.claimIds) inv.claimIds.forEach((id) => existingClaimIds.add(id))
  }
  return allClaims.value.filter((c) => {
    const isApproved = normalizeClaimStatus(c.status) === 'DISETUJUI' || c.statusCode === 3
    const notInvoiced = !existingClaimIds.has(c.id) && !c.invoiceNumber
    return isApproved && notInvoiced
  })
})

const selectedClaimAmount = computed(() => {
  const found = allClaims.value.find((c) => c.id === createForm.value.claimId)
  return found ? found.totalClaim || 0 : 0
})

function getClaimLabel(item: PaymentInvoiceResponse): string {
  if (item.claimId) return item.claimId
  if (item.claimIds && item.claimIds.length > 0) return item.claimIds.join(', ')
  return '-'
}

const filteredInvoices = computed(() => {
  const q = searchQuery.value.toLowerCase().trim()
  if (!q) return invoiceList.value
  return invoiceList.value.filter((item) => {
    const num = item.invoiceNumber ? item.invoiceNumber.toLowerCase() : ''
    const status = item.status ? item.status.toLowerCase() : ''
    const claim = getClaimLabel(item).toLowerCase()
    return num.includes(q) || status.includes(q) || claim.includes(q)
  })
})

function openCreateModal() {
  if (!authStore.canManageInvoices) return
  createError.value = null
  setDefaultDates()
  createForm.value.claimId = availableClaims.value[0]?.id || ''
  showCreateModal.value = true
}

function closeCreateModal() {
  showCreateModal.value = false
  if (route.query.create) {
    void router.replace({ path: '/mbg5/invoice' })
  }
}

async function submitCreateInvoice() {
  if (!createForm.value.claimId) {
    createError.value = 'Silakan pilih klaim yang disetujui'
    return
  }
  if (!createForm.value.invoiceDate || !createForm.value.dueDate) {
    createError.value = 'Tanggal invoice dan tanggal jatuh tempo wajib diisi'
    return
  }
  if (new Date(createForm.value.dueDate) <= new Date(createForm.value.invoiceDate)) {
    createError.value = 'Tanggal jatuh tempo harus lebih besar dari tanggal invoice'
    return
  }

  isSubmitting.value = true
  createError.value = null

  try {
    const res = await PaymentInvoiceService.create({
      claimId: createForm.value.claimId,
      claimIds: [createForm.value.claimId],
      invoiceDate: new Date(createForm.value.invoiceDate).toISOString(),
      dueDate: new Date(createForm.value.dueDate).toISOString(),
    })
    showCreateModal.value = false
    toast.success(`Invoice ${res.invoiceNumber} berhasil diterbitkan`)
    await router.push(`/mbg5/invoice/${res.invoiceNumber}`)
  } catch (err: unknown) {
    createError.value = err instanceof Error ? err.message : 'Gagal menerbitkan invoice'
  } finally {
    isSubmitting.value = false
  }
}

async function fetchInvoices() {
  isLoading.value = true
  error.value = null
  try {
    invoiceList.value = await PaymentInvoiceService.getAll({
      status: filterStatus.value || undefined,
      periode: filterPeriode.value || undefined,
    })
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat data invoice'
  } finally {
    isLoading.value = false
  }
}

async function resetFilters() {
  filterStatus.value = ''
  filterPeriode.value = ''
  await fetchInvoices()
}

async function loadData() {
  isLoading.value = true
  error.value = null
  try {
    const [invoices, claims] = await Promise.all([
      PaymentInvoiceService.getAll({
        status: filterStatus.value || undefined,
        periode: filterPeriode.value || undefined,
      }),
      authStore.canManageInvoices ? ClaimService.getAll({ status: 'DISETUJUI' }).catch(() => []) : Promise.resolve([]),
    ])
    invoiceList.value = invoices
    allClaims.value = claims
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat data invoice'
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  await loadData()
  if (route.query.create === 'true' && authStore.canManageInvoices) {
    openCreateModal()
  }
})
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Daftar Invoice"
      subtitle="Pantau tagihan pembayaran dan administrasi pencairan bantuan sekolah."
    >
      <template #actions>
        <RouterLink
          v-if="authStore.canViewStatistik"
          to="/mbg5/statistik"
          class="simbg-button"
          data-variant="secondary"
        >
          Lihat Statistik
        </RouterLink>

        <button
          v-if="authStore.canManageInvoices"
          type="button"
          class="simbg-button"
          @click="openCreateModal"
        >
          Terbitkan Invoice
        </button>
      </template>
    </Mbg5PageHeader>

    <div class="flex flex-wrap items-center gap-2">
      <span class="simbg-badge">{{ invoiceList.length }} invoice diterbitkan</span>
      <span class="simbg-badge" data-tone="warning">{{ unpaidCount }} belum dibayar</span>
      <span class="simbg-badge" data-tone="info">{{ partialCount }} dibayar sebagian</span>
      <span class="simbg-badge" data-tone="success">{{ paidCount }} lunas</span>
      <span class="simbg-badge" data-tone="brand">Total {{ formatRupiah(totalAmount) }}</span>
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

    <LoadingSpinner v-if="isLoading" text="Memuat daftar invoice..." />

    <div v-else class="simbg-card">
      <div class="simbg-card-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-simbg-primary">Daftar Tagihan</h2>
          <p class="mt-0.5 text-sm text-simbg-muted">Rincian invoice pembayaran dan tanggal jatuh tempo</p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <select
            v-model="filterStatus"
            aria-label="Filter status invoice"
            class="simbg-input w-auto"
            @change="fetchInvoices"
          >
            <option value="">Semua Status</option>
            <option value="BELUM_DIBAYAR">Belum Dibayar</option>
            <option value="DIBAYAR_SEBAGIAN">Dibayar Sebagian</option>
            <option value="LUNAS">Lunas</option>
            <option value="DIBATALKAN">Dibatalkan</option>
          </select>

          <input
            v-model="filterPeriode"
            type="month"
            aria-label="Filter periode bulan invoice"
            class="simbg-input w-auto"
            @change="fetchInvoices"
          />

          <button
            v-if="filterStatus || filterPeriode"
            type="button"
            class="simbg-button"
            data-variant="secondary"
            @click="resetFilters"
          >
            Reset
          </button>

          <label class="relative block w-full sm:w-56">
            <span class="sr-only">Cari nomor invoice atau klaim</span>
            <AppIcon
              name="i-lucide-search"
              class="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-simbg-muted"
            />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Cari nomor invoice atau klaim..."
              class="simbg-input ps-8"
            />
          </label>
        </div>
      </div>

      <div class="simbg-table-wrap">
        <table class="simbg-table">
          <thead>
            <tr>
              <th>Nomor Invoice</th>
              <th>Tanggal Invoice</th>
              <th>Jatuh Tempo</th>
              <th>Klaim Terkait</th>
              <th>Total Tagihan</th>
              <th>Status</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in filteredInvoices" :key="item.invoiceNumber">
              <td class="font-mono text-xs font-semibold text-simbg-primary">{{ item.invoiceNumber }}</td>
              <td>{{ formatDate(item.invoiceDate) }}</td>
              <td>{{ formatDate(item.dueDate) }}</td>
              <td class="font-mono text-xs">{{ getClaimLabel(item) }}</td>
              <td class="font-medium text-simbg-text tabular-nums">{{ formatRupiah(item.totalAmount) }}</td>
              <td>
                <Mbg5StatusBadge :status="item.status || 'BELUM_DIBAYAR'" kind="invoice" />
              </td>
              <td class="text-right">
                <RouterLink
                  :to="`/mbg5/invoice/${item.invoiceNumber}`"
                  class="simbg-button"
                  data-variant="secondary"
                >
                  Detail
                </RouterLink>
              </td>
            </tr>

            <tr v-if="filteredInvoices.length === 0">
              <td colspan="7" class="simbg-table-empty">
                Belum ada invoice pembayaran yang sesuai kriteria filter atau pencarian.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <Mbg5Dialog
      :open="showCreateModal"
      title="Terbitkan Invoice Baru"
      subtitle="Pilih klaim berstatus disetujui untuk diterbitkan tagihannya."
      :busy="isSubmitting"
      @close="closeCreateModal"
    >
      <form id="create-invoice-form" class="space-y-4" @submit.prevent="submitCreateInvoice">
        <fieldset :disabled="isSubmitting" class="space-y-4">
          <div v-if="createError" role="alert" data-tone="danger" class="simbg-alert">
            {{ createError }}
          </div>

          <label class="simbg-field">
            <span>Klaim yang Disetujui *</span>
            <select v-model="createForm.claimId" required class="simbg-input">
              <option value="" disabled>Pilih klaim yang disetujui...</option>
              <option v-for="cl in availableClaims" :key="cl.id" :value="cl.id">
                {{ cl.id }} · {{ cl.description || 'Pengajuan klaim' }} ({{ formatRupiah(cl.totalClaim) }})
              </option>
            </select>
            <span v-if="availableClaims.length === 0" class="simbg-field-message">
              Tidak ada klaim berstatus Disetujui yang belum diterbitkan invoice.
            </span>
          </label>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label class="simbg-field">
              <span>Tanggal Invoice *</span>
              <input v-model="createForm.invoiceDate" type="date" required class="simbg-input" />
            </label>

            <label class="simbg-field">
              <span>Tanggal Jatuh Tempo *</span>
              <input v-model="createForm.dueDate" type="date" required class="simbg-input" />
            </label>
          </div>

          <div
            data-tone="info"
            class="simbg-alert flex items-center justify-between gap-3 font-medium"
          >
            <span>Total Tagihan</span>
            <span class="text-base font-semibold text-simbg-primary tabular-nums">
              {{ formatRupiah(selectedClaimAmount) }}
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
          form="create-invoice-form"
          class="simbg-button"
          :disabled="isSubmitting || !createForm.claimId || availableClaims.length === 0"
        >
          {{ isSubmitting ? 'Menerbitkan...' : 'Terbitkan Invoice' }}
        </button>
      </template>
    </Mbg5Dialog>
  </section>
</template>

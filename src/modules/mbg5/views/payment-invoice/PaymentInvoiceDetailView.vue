<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5Dialog from '../../components/Mbg5Dialog.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../../components/Mbg5StatusBadge.vue'
import { useMbg5Auth } from '../../services/access'
import { toast } from '../../services/notice'
import { PaymentInvoiceService } from '../../services/payment-invoice.service'
import type { PaymentInvoiceResponse } from '../../types/payment-invoice'
import { formatDate, formatDateTime, formatRupiah } from '../../utils/format'

const route = useRoute()
const authStore = useMbg5Auth()

const invoice = ref<PaymentInvoiceResponse | null>(null)
const isLoading = ref(true)
const error = ref<string | null>(null)

const showPaymentModal = ref(false)
const paymentStep = ref<'form' | 'confirm'>('form')
const isSubmittingPayment = ref(false)
const paymentError = ref<string | null>(null)
const paymentForm = ref({
  nominal: 0,
  paymentDate: new Date().toISOString().split('T')[0] || '',
  referenceNumber: '',
  paymentMethod: 'TRANSFER_BANK',
})

const paymentsList = computed(() => invoice.value?.payments || [])

const totalPaidAmount = computed(() => {
  if (!invoice.value) return 0
  if (invoice.value.totalPaid !== undefined && invoice.value.totalPaid !== null) {
    return invoice.value.totalPaid
  }
  return paymentsList.value.reduce((acc, p) => acc + (p.nominal || 0), 0)
})

const remainingAmount = computed(() => {
  if (!invoice.value) return 0
  if (invoice.value.remainingAmount !== undefined && invoice.value.remainingAmount !== null) {
    return invoice.value.remainingAmount
  }
  return Math.max(0, (invoice.value.totalAmount || 0) - totalPaidAmount.value)
})

const canRecordPayment = computed(() => {
  if (!invoice.value) return false
  const status = (invoice.value.status || 'BELUM_DIBAYAR').toUpperCase()
  return status !== 'LUNAS' && status !== 'DIBATALKAN' && remainingAmount.value > 0
})

const paymentNominalValidationError = computed(() => {
  const n = paymentForm.value.nominal
  if (!n || n <= 0) return 'Nominal harus lebih besar dari Rp0'
  if (n > remainingAmount.value) return `Nominal melebihi sisa tagihan (${formatRupiah(remainingAmount.value)})`
  return null
})

const isPaymentFormValid = computed(() =>
  Boolean(
    !paymentNominalValidationError.value &&
      paymentForm.value.paymentDate &&
      paymentForm.value.referenceNumber.trim(),
  ),
)

function openPaymentModal() {
  paymentError.value = null
  paymentStep.value = 'form'
  paymentForm.value = {
    nominal: remainingAmount.value,
    paymentDate: new Date().toISOString().split('T')[0] || '',
    referenceNumber: '',
    paymentMethod: 'TRANSFER_BANK',
  }
  showPaymentModal.value = true
}

function closePaymentModal() {
  showPaymentModal.value = false
}

function proceedToPaymentConfirm() {
  paymentError.value = null
  if (!isPaymentFormValid.value) {
    paymentError.value =
      paymentNominalValidationError.value || 'Lengkapi semua field pembayaran yang wajib diisi'
    return
  }
  paymentStep.value = 'confirm'
}

async function submitRecordPayment() {
  if (!invoice.value || !isPaymentFormValid.value) return
  isSubmittingPayment.value = true
  paymentError.value = null

  try {
    await PaymentInvoiceService.recordPayment(invoice.value.invoiceNumber, {
      nominal: paymentForm.value.nominal,
      paymentDate: paymentForm.value.paymentDate,
      referenceNumber: paymentForm.value.referenceNumber.trim(),
      paymentMethod: paymentForm.value.paymentMethod,
    })
    closePaymentModal()
    toast.success('Pembayaran invoice berhasil dicatat')
    await loadInvoiceDetail()
  } catch (err: unknown) {
    paymentError.value = err instanceof Error ? err.message : 'Gagal mencatat pembayaran invoice'
  } finally {
    isSubmittingPayment.value = false
  }
}

async function loadInvoiceDetail() {
  isLoading.value = true
  error.value = null
  try {
    invoice.value = await PaymentInvoiceService.getById(route.params.id as string)
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat detail invoice'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  void loadInvoiceDetail()
})
</script>

<template>
  <section class="space-y-6">
    <LoadingSpinner v-if="isLoading" text="Memuat detail invoice..." />

    <div
      v-else-if="error"
      role="alert"
      data-tone="danger"
      class="simbg-alert flex flex-wrap items-center justify-between gap-3"
    >
      <span>{{ error }}</span>
      <RouterLink to="/mbg5/invoice" class="simbg-button" data-variant="secondary">
        Kembali ke Daftar Invoice
      </RouterLink>
    </div>

    <template v-else-if="invoice">
      <Mbg5PageHeader
        :title="`Invoice ${invoice.invoiceNumber}`"
        subtitle="Rincian tagihan, item klaim terkait, dan riwayat pencatatan pembayaran."
        back-to="/mbg5/invoice"
        back-label="Kembali ke Daftar Invoice"
      >
        <template #badges>
          <Mbg5StatusBadge :status="invoice.status || 'BELUM_DIBAYAR'" kind="invoice" />
        </template>

        <template #actions>
          <button
            v-if="authStore.canManageInvoices && canRecordPayment"
            type="button"
            class="simbg-button"
            @click="openPaymentModal"
          >
            Catat Pembayaran
          </button>
        </template>
      </Mbg5PageHeader>

      <div class="simbg-card space-y-5 p-5 sm:p-6">
        <dl class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Tanggal Invoice</dt>
            <dd class="mt-1 font-medium text-simbg-text">{{ formatDate(invoice.invoiceDate) }}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Jatuh Tempo</dt>
            <dd class="mt-1 font-medium text-simbg-text">{{ formatDate(invoice.dueDate) }}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Total Tagihan</dt>
            <dd class="mt-1 text-lg font-semibold text-simbg-primary tabular-nums">
              {{ formatRupiah(invoice.totalAmount) }}
            </dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Klaim Terkait</dt>
            <dd class="mt-1 font-mono font-semibold text-simbg-primary">
              <RouterLink v-if="invoice.claimId" :to="`/mbg5/klaim/${invoice.claimId}`" class="hover:underline">
                {{ invoice.claimId }}
              </RouterLink>
              <span v-else-if="invoice.claimIds && invoice.claimIds.length > 0">
                <RouterLink
                  v-for="(id, idx) in invoice.claimIds"
                  :key="id"
                  :to="`/mbg5/klaim/${id}`"
                  class="mr-1 hover:underline"
                >
                  {{ id }}{{ idx < invoice.claimIds.length - 1 ? ',' : '' }}
                </RouterLink>
              </span>
              <span v-else class="text-simbg-muted">-</span>
            </dd>
          </div>
        </dl>

        <dl class="grid grid-cols-1 gap-4 rounded-lg bg-simbg-canvas p-4 ring ring-simbg-border sm:grid-cols-3">
          <div>
            <dt class="text-xs text-simbg-muted">Total Tagihan</dt>
            <dd class="mt-0.5 text-base font-semibold text-simbg-text tabular-nums">
              {{ formatRupiah(invoice.totalAmount) }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Total Sudah Dibayar</dt>
            <dd class="mt-0.5 text-base font-semibold text-green-800 tabular-nums">
              {{ formatRupiah(totalPaidAmount) }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Sisa Tagihan</dt>
            <dd
              class="mt-0.5 text-base font-semibold tabular-nums"
              :class="remainingAmount > 0 ? 'text-rose-700' : 'text-green-800'"
            >
              {{ formatRupiah(remainingAmount) }}
            </dd>
          </div>
        </dl>

        <dl class="grid grid-cols-1 gap-4 border-t border-simbg-border pt-4 text-sm sm:grid-cols-3">
          <div>
            <dt class="text-xs text-simbg-muted">Tanggal Klaim</dt>
            <dd class="mt-0.5 text-simbg-text">{{ formatDate(invoice.claimDate) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Diterbitkan Pada</dt>
            <dd class="mt-0.5 text-simbg-text">{{ formatDateTime(invoice.createdAt) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Terakhir Diperbarui</dt>
            <dd class="mt-0.5 text-simbg-text">{{ formatDateTime(invoice.updatedAt) }}</dd>
          </div>
        </dl>
      </div>

      <div class="simbg-card">
        <div class="simbg-card-header flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-semibold text-simbg-primary">
              Rincian Item Tagihan ({{ invoice.claimItems?.length || 0 }})
            </h2>
            <p class="mt-0.5 text-sm text-simbg-muted">
              Item barang dan jasa yang ditagihkan berdasarkan pengajuan klaim
            </p>
          </div>

          <RouterLink
            v-if="invoice.claimId"
            :to="`/mbg5/klaim/${invoice.claimId}`"
            class="simbg-button"
            data-variant="secondary"
          >
            Buka Halaman Klaim
          </RouterLink>
        </div>

        <div class="simbg-table-wrap">
          <table class="simbg-table">
            <thead>
              <tr>
                <th>Deskripsi Item</th>
                <th>Komponen</th>
                <th>Kuantitas</th>
                <th>Harga Satuan</th>
                <th class="text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!invoice.claimItems || invoice.claimItems.length === 0">
                <td colspan="5" class="simbg-table-empty">
                  Tidak ada rincian item dalam klaim yang ditagihkan.
                </td>
              </tr>
              <tr v-for="item in invoice.claimItems" :key="item.id">
                <td class="font-medium text-simbg-text">{{ item.description }}</td>
                <td>{{ item.componentName || item.budgetComponentId }}</td>
                <td class="tabular-nums">{{ item.quantity }} item</td>
                <td class="tabular-nums">{{ formatRupiah(item.unitPrice) }}</td>
                <td class="text-right font-medium text-simbg-text tabular-nums">{{ formatRupiah(item.amount) }}</td>
              </tr>
            </tbody>
            <tfoot v-if="invoice.claimItems && invoice.claimItems.length > 0">
              <tr class="border-t-2 border-simbg-border bg-simbg-canvas">
                <td colspan="4" class="px-4 py-3 text-right font-semibold text-simbg-text">
                  Total Keseluruhan Tagihan
                </td>
                <td class="px-4 py-3 text-right font-semibold text-simbg-primary tabular-nums">
                  {{ formatRupiah(invoice.totalAmount) }}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div class="simbg-card">
        <div class="simbg-card-header">
          <h2 class="text-base font-semibold text-simbg-primary">
            Riwayat Pembayaran ({{ paymentsList.length }})
          </h2>
          <p class="mt-0.5 text-sm text-simbg-muted">
            Catatan transaksi pembayaran yang telah diverifikasi pada invoice ini
          </p>
        </div>

        <div class="simbg-table-wrap">
          <table class="simbg-table">
            <thead>
              <tr>
                <th>ID Pembayaran</th>
                <th>Tanggal Bayar</th>
                <th>No. Referensi</th>
                <th>Metode</th>
                <th>Dicatat Oleh</th>
                <th class="text-right">Nominal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="paymentsList.length === 0">
                <td colspan="6" class="simbg-table-empty">
                  Belum ada riwayat pembayaran yang tercatat.
                </td>
              </tr>
              <tr v-for="pay in paymentsList" :key="pay.id">
                <td class="font-mono text-xs font-semibold text-simbg-primary">{{ pay.id }}</td>
                <td>{{ formatDate(pay.paymentDate) }}</td>
                <td class="font-mono text-xs">{{ pay.referenceNumber }}</td>
                <td>{{ pay.paymentMethod || '-' }}</td>
                <td>{{ pay.recordedBy }}</td>
                <td class="text-right font-semibold text-green-800 tabular-nums">
                  {{ formatRupiah(pay.nominal) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <Mbg5Dialog
      :open="showPaymentModal"
      :title="paymentStep === 'confirm' ? 'Konfirmasi Pembayaran Invoice' : 'Catat Transaksi Pembayaran'"
      :subtitle="
        paymentStep === 'confirm'
          ? 'Tinjau detail transaksi sebelum menyimpan pembayaran.'
          : 'Masukkan nominal, tanggal bayar, dan nomor referensi transaksi.'
      "
      size="sm"
      :busy="isSubmittingPayment"
      @close="closePaymentModal"
    >
      <form
        v-if="paymentStep === 'form'"
        id="record-payment-form"
        class="space-y-4"
        @submit.prevent="proceedToPaymentConfirm"
      >
        <div v-if="paymentError" role="alert" data-tone="danger" class="simbg-alert">
          {{ paymentError }}
        </div>

        <div data-tone="info" class="simbg-alert flex items-center justify-between gap-3 font-medium">
          <span>Sisa Tagihan Invoice</span>
          <span class="text-base font-semibold text-simbg-primary tabular-nums">
            {{ formatRupiah(remainingAmount) }}
          </span>
        </div>

        <label class="simbg-field">
          <span>Nominal Pembayaran (Rp) *</span>
          <input
            v-model.number="paymentForm.nominal"
            type="number"
            min="1"
            :max="remainingAmount"
            required
            class="simbg-input"
          />
          <span v-if="paymentNominalValidationError" data-tone="danger" class="simbg-field-message">
            {{ paymentNominalValidationError }}
          </span>
        </label>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label class="simbg-field">
            <span>Tanggal Bayar *</span>
            <input v-model="paymentForm.paymentDate" type="date" required class="simbg-input" />
          </label>

          <label class="simbg-field">
            <span>Metode Pembayaran</span>
            <select v-model="paymentForm.paymentMethod" class="simbg-input">
              <option value="TRANSFER_BANK">Transfer Bank</option>
              <option value="VIRTUAL_ACCOUNT">Virtual Account</option>
              <option value="GIRO">Giro / Cek</option>
              <option value="TUNAI">Tunai</option>
            </select>
          </label>
        </div>

        <label class="simbg-field">
          <span>Nomor Referensi Transaksi *</span>
          <input
            v-model="paymentForm.referenceNumber"
            type="text"
            required
            placeholder="Contoh: TRF-SPPG-20261202-001"
            class="simbg-input"
          />
        </label>
      </form>

      <div v-else class="space-y-4">
        <div v-if="paymentError" role="alert" data-tone="danger" class="simbg-alert">
          {{ paymentError }}
        </div>

        <div class="simbg-card space-y-2 bg-simbg-canvas p-4 text-sm">
          <div class="flex justify-between gap-2">
            <span class="text-simbg-muted">Nomor Invoice</span>
            <span class="font-mono font-semibold text-simbg-primary">{{ invoice?.invoiceNumber }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-simbg-muted">Nominal Pembayaran</span>
            <span class="font-semibold text-green-800 tabular-nums">{{ formatRupiah(paymentForm.nominal) }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-simbg-muted">Sisa Setelah Bayar</span>
            <span class="font-medium text-simbg-text tabular-nums">
              {{ formatRupiah(Math.max(0, remainingAmount - (paymentForm.nominal || 0))) }}
            </span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-simbg-muted">Tanggal Bayar</span>
            <span class="text-simbg-text">{{ formatDate(paymentForm.paymentDate) }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-simbg-muted">No. Referensi</span>
            <span class="font-mono text-xs text-simbg-text">{{ paymentForm.referenceNumber }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-simbg-muted">Metode</span>
            <span class="text-simbg-text">{{ paymentForm.paymentMethod }}</span>
          </div>
        </div>
      </div>

      <template #footer>
        <template v-if="paymentStep === 'form'">
          <button type="button" class="simbg-button" data-variant="secondary" @click="closePaymentModal">
            Batal
          </button>
          <button
            type="submit"
            form="record-payment-form"
            class="simbg-button"
            :disabled="!isPaymentFormValid"
          >
            Tinjau Pembayaran
          </button>
        </template>
        <template v-else>
          <button
            type="button"
            class="simbg-button"
            data-variant="secondary"
            :disabled="isSubmittingPayment"
            @click="paymentStep = 'form'"
          >
            Kembali
          </button>
          <button
            type="button"
            class="simbg-button"
            :disabled="isSubmittingPayment"
            @click="submitRecordPayment"
          >
            {{ isSubmittingPayment ? 'Menyimpan...' : 'Ya, Catat Pembayaran' }}
          </button>
        </template>
      </template>
    </Mbg5Dialog>
  </section>
</template>

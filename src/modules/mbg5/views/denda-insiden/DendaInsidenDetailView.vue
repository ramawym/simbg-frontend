<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5Dialog from '../../components/Mbg5Dialog.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../../components/Mbg5StatusBadge.vue'
import { useMbg5Auth } from '../../services/access'
import { DendaInsidenService } from '../../services/denda-insiden.service'
import { toast } from '../../services/notice'
import type { DendaInsidenResponse } from '../../types/denda-insiden'
import { formatDate, formatRupiah } from '../../utils/format'

const route = useRoute()
const authStore = useMbg5Auth()

const denda = ref<DendaInsidenResponse | null>(null)
const isLoading = ref(true)
const error = ref<string | null>(null)

const showStatusModal = ref(false)
const targetStatus = ref<'DIBAYAR' | 'DIBATALKAN'>('DIBAYAR')
const cancelReason = ref('')
const isSubmittingStatus = ref(false)
const statusError = ref<string | null>(null)

async function loadDetail() {
  isLoading.value = true
  error.value = null
  try {
    denda.value = await DendaInsidenService.getById(route.params.id as string)
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat detail denda insiden'
  } finally {
    isLoading.value = false
  }
}

function openStatusModal(nextStatus: 'DIBAYAR' | 'DIBATALKAN') {
  targetStatus.value = nextStatus
  cancelReason.value = ''
  statusError.value = null
  showStatusModal.value = true
}

function closeStatusModal() {
  showStatusModal.value = false
}

async function submitStatusUpdate() {
  if (!denda.value) return
  if (targetStatus.value === 'DIBATALKAN' && !cancelReason.value.trim()) {
    statusError.value = 'Alasan pembatalan wajib diisi'
    return
  }
  isSubmittingStatus.value = true
  statusError.value = null

  try {
    await DendaInsidenService.updateStatus(denda.value.id, {
      status: targetStatus.value,
      alasanPembatalan: targetStatus.value === 'DIBATALKAN' ? cancelReason.value.trim() : undefined,
    })
    closeStatusModal()
    toast.success(`Status denda berhasil diubah menjadi ${targetStatus.value}`)
    await loadDetail()
  } catch (err: unknown) {
    statusError.value = err instanceof Error ? err.message : 'Gagal memperbarui status denda'
  } finally {
    isSubmittingStatus.value = false
  }
}

onMounted(() => {
  void loadDetail()
})
</script>

<template>
  <section class="space-y-6">
    <LoadingSpinner v-if="isLoading" text="Memuat detail denda insiden..." />

    <div
      v-else-if="error"
      role="alert"
      data-tone="danger"
      class="simbg-alert flex flex-wrap items-center justify-between gap-3"
    >
      <span>{{ error }}</span>
      <RouterLink to="/mbg5/denda-insiden" class="simbg-button" data-variant="secondary">
        Kembali ke Daftar Denda
      </RouterLink>
    </div>

    <template v-else-if="denda">
      <Mbg5PageHeader
        :title="`${denda.jenisDenda} · ${denda.namaSekolah || denda.sekolahId}`"
        :subtitle="`Detail penetapan denda insiden ${denda.id}.`"
        back-to="/mbg5/denda-insiden"
        back-label="Kembali ke Daftar Denda"
      >
        <template #badges>
          <span class="simbg-badge font-mono">{{ denda.id }}</span>
          <Mbg5StatusBadge :status="denda.status" kind="denda" />
        </template>

        <template #actions>
          <template v-if="authStore.canManageDenda && denda.status === 'DITETAPKAN'">
            <button type="button" class="simbg-button" @click="openStatusModal('DIBAYAR')">
              Tandai Dibayar
            </button>
            <button
              type="button"
              class="simbg-button"
              data-variant="danger"
              @click="openStatusModal('DIBATALKAN')"
            >
              Batalkan Denda
            </button>
          </template>
        </template>
      </Mbg5PageHeader>

      <div class="simbg-card space-y-5 p-5 sm:p-6">
        <dl class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Nominal Denda</dt>
            <dd class="mt-1 text-lg font-semibold text-simbg-primary tabular-nums">
              {{ formatRupiah(denda.nominalDenda) }}
            </dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Tanggal Penetapan</dt>
            <dd class="mt-1 font-medium text-simbg-text">{{ formatDate(denda.tanggalPenetapan) }}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">Ditetapkan Oleh</dt>
            <dd class="mt-1 font-medium text-simbg-text">{{ denda.ditetapkanOlehNama || denda.ditetapkanOleh }}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-simbg-muted">ID Sekolah</dt>
            <dd class="mt-1 font-mono text-sm font-medium text-simbg-text">{{ denda.sekolahId }}</dd>
          </div>
        </dl>

        <div class="rounded-lg bg-simbg-canvas p-4 ring ring-simbg-border">
          <p class="text-xs font-medium text-simbg-muted">Alasan Penetapan</p>
          <p class="mt-1 text-sm text-simbg-text">{{ denda.alasanPenetapan }}</p>
        </div>

        <div
          v-if="denda.status === 'DIBATALKAN' && denda.alasanPembatalan"
          role="alert"
          data-tone="danger"
          class="simbg-alert"
        >
          <p class="font-semibold">Alasan Pembatalan</p>
          <p class="mt-0.5">{{ denda.alasanPembatalan }}</p>
        </div>
      </div>

      <div class="simbg-card">
        <div class="simbg-card-header">
          <h2 class="text-base font-semibold text-simbg-primary">Informasi Laporan Insiden Sumber (MBG 2)</h2>
        </div>

        <dl class="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4 sm:p-6">
          <div>
            <dt class="text-xs text-simbg-muted">ID Laporan</dt>
            <dd class="mt-1 font-mono font-medium text-simbg-text">{{ denda.laporanInsidenId }}</dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Jenis / Keparahan</dt>
            <dd class="mt-1 font-medium text-simbg-text">
              {{ denda.jenisInsiden || '-' }} / {{ denda.tingkatKeparahan || '-' }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Tanggal Kejadian</dt>
            <dd class="mt-1 text-simbg-text">{{ formatDate(denda.tanggalKejadian) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-simbg-muted">Status Laporan MBG 2</dt>
            <dd class="mt-1">
              <Mbg5StatusBadge :status="denda.statusInsiden || '-'" kind="insiden" />
            </dd>
          </div>
          <div class="border-t border-simbg-border pt-4 sm:col-span-2 lg:col-span-4">
            <dt class="text-xs text-simbg-muted">Deskripsi Insiden</dt>
            <dd class="mt-1 text-sm text-simbg-text">{{ denda.deskripsiInsiden || '-' }}</dd>
          </div>
        </dl>
      </div>
    </template>

    <Mbg5Dialog
      :open="showStatusModal && Boolean(denda)"
      :title="targetStatus === 'DIBATALKAN' ? 'Batalkan Denda Insiden' : 'Tandai Denda Dibayar'"
      subtitle="Konfirmasi perubahan status denda insiden."
      :busy="isSubmittingStatus"
      @close="closeStatusModal"
    >
      <form v-if="denda" id="denda-status-form" class="space-y-4" @submit.prevent="submitStatusUpdate">
        <fieldset :disabled="isSubmittingStatus" class="space-y-4">
          <div v-if="statusError" role="alert" data-tone="danger" class="simbg-alert">
            {{ statusError }}
          </div>

          <div class="simbg-card space-y-2 bg-simbg-canvas p-4 text-sm">
            <div class="flex justify-between gap-2">
              <span class="text-simbg-muted">ID Denda</span>
              <span class="font-mono font-semibold text-simbg-primary">{{ denda.id }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-simbg-muted">Nominal</span>
              <span class="font-semibold text-simbg-text tabular-nums">{{ formatRupiah(denda.nominalDenda) }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-simbg-muted">Status Baru</span>
              <Mbg5StatusBadge :status="targetStatus" kind="denda" />
            </div>
          </div>

          <label v-if="targetStatus === 'DIBATALKAN'" class="simbg-field">
            <span>Alasan Pembatalan *</span>
            <textarea
              v-model="cancelReason"
              rows="3"
              required
              placeholder="Jelaskan alasan pembatalan denda..."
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
          :disabled="isSubmittingStatus"
          @click="closeStatusModal"
        >
          Batal
        </button>
        <button
          type="submit"
          form="denda-status-form"
          class="simbg-button"
          :data-variant="targetStatus === 'DIBATALKAN' ? 'danger' : undefined"
          :disabled="isSubmittingStatus || (targetStatus === 'DIBATALKAN' && !cancelReason.trim())"
        >
          {{ isSubmittingStatus ? 'Memproses...' : 'Ya, Konfirmasi' }}
        </button>
      </template>
    </Mbg5Dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'
import Mbg5Dialog from '../../components/Mbg5Dialog.vue'
import Mbg5PageHeader from '../../components/Mbg5PageHeader.vue'
import Mbg5StatusBadge from '../../components/Mbg5StatusBadge.vue'
import { useMbg5Auth } from '../../services/access'
import { DendaInsidenService } from '../../services/denda-insiden.service'
import { toast } from '../../services/notice'
import type { DendaInsidenResponse, EligibleInsidenResponse } from '../../types/denda-insiden'
import { formatDate, formatRupiah } from '../../utils/format'

const authStore = useMbg5Auth()

const activeTab = ref<'denda' | 'eligible'>('denda')
const dendaList = ref<DendaInsidenResponse[]>([])
const insidenList = ref<EligibleInsidenResponse[]>([])

const isLoadingDenda = ref(true)
const isLoadingInsiden = ref(true)
const dendaError = ref<string | null>(null)
const insidenError = ref<string | null>(null)

const filterStatus = ref('')
const filterPeriode = ref('')
const filterSekolahId = ref('')

const showCreateModal = ref(false)
const createStep = ref<'form' | 'confirm'>('form')
const selectedInsiden = ref<EligibleInsidenResponse | null>(null)
const isSubmittingCreate = ref(false)
const createError = ref<string | null>(null)
const createForm = ref({
  jenisDenda: 'KETERLAMBATAN_DISTRIBUSI',
  nominalDenda: 100000,
  alasanPenetapan: '',
})

const activeDendaCount = computed(() => dendaList.value.filter((d) => d.status === 'DITETAPKAN').length)
const paidDendaCount = computed(() => dendaList.value.filter((d) => d.status === 'DIBAYAR').length)
const eligibleOnlyCount = computed(() => insidenList.value.filter((i) => !i.sudahAdaDenda).length)

const isCreateFormValid = computed(() =>
  Boolean(
    selectedInsiden.value &&
      !selectedInsiden.value.sudahAdaDenda &&
      createForm.value.jenisDenda &&
      createForm.value.nominalDenda > 0 &&
      createForm.value.alasanPenetapan.trim(),
  ),
)

async function loadDenda() {
  isLoadingDenda.value = true
  dendaError.value = null
  try {
    dendaList.value = await DendaInsidenService.getAll({
      status: filterStatus.value || undefined,
      periode: filterPeriode.value || undefined,
      sekolahId: filterSekolahId.value.trim() || undefined,
    })
  } catch (err: unknown) {
    dendaError.value = err instanceof Error ? err.message : 'Gagal memuat daftar denda insiden'
  } finally {
    isLoadingDenda.value = false
  }
}

async function loadEligibleInsiden() {
  isLoadingInsiden.value = true
  insidenError.value = null
  try {
    insidenList.value = await DendaInsidenService.getEligibleInsiden()
  } catch (err: unknown) {
    insidenError.value =
      err instanceof Error ? err.message : 'Gagal memuat daftar laporan insiden dari layanan MBG 2'
  } finally {
    isLoadingInsiden.value = false
  }
}

async function refreshActiveTab() {
  await Promise.all([loadDenda(), loadEligibleInsiden()])
}

async function resetDendaFilters() {
  filterStatus.value = ''
  filterPeriode.value = ''
  filterSekolahId.value = ''
  await loadDenda()
}

function openCreateDendaModal(insiden: EligibleInsidenResponse) {
  if (insiden.sudahAdaDenda || !authStore.canManageDenda) return
  selectedInsiden.value = insiden
  createStep.value = 'form'
  createError.value = null
  createForm.value = {
    jenisDenda: 'KETERLAMBATAN_DISTRIBUSI',
    nominalDenda: 100000,
    alasanPenetapan: '',
  }
  showCreateModal.value = true
}

function closeCreateDendaModal() {
  showCreateModal.value = false
}

function proceedToCreateConfirm() {
  createError.value = null
  if (!isCreateFormValid.value) {
    createError.value = 'Lengkapi jenis denda, nominal (> 0), dan alasan penetapan.'
    return
  }
  createStep.value = 'confirm'
}

async function submitCreateDenda() {
  if (!selectedInsiden.value || !isCreateFormValid.value) return
  isSubmittingCreate.value = true
  createError.value = null

  try {
    await DendaInsidenService.create({
      laporanInsidenId: selectedInsiden.value.id,
      jenisDenda: createForm.value.jenisDenda,
      nominalDenda: createForm.value.nominalDenda,
      alasanPenetapan: createForm.value.alasanPenetapan.trim(),
    })
    closeCreateDendaModal()
    toast.success('Denda insiden berhasil ditetapkan')
    activeTab.value = 'denda'
    await Promise.all([loadDenda(), loadEligibleInsiden()])
  } catch (err: unknown) {
    createError.value = err instanceof Error ? err.message : 'Gagal menetapkan denda insiden'
  } finally {
    isSubmittingCreate.value = false
  }
}

onMounted(async () => {
  await Promise.all([loadDenda(), loadEligibleInsiden()])
})
</script>

<template>
  <section class="space-y-6">
    <Mbg5PageHeader
      title="Denda Insiden"
      subtitle="Pantau laporan insiden dari layanan MBG 2 dan kelola penetapan denda."
    >
      <template #actions>
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          :disabled="isLoadingDenda || isLoadingInsiden"
          @click="refreshActiveTab"
        >
          Muat Ulang
        </button>
      </template>
    </Mbg5PageHeader>

    <div class="flex flex-wrap items-center gap-2">
      <span class="simbg-badge">{{ dendaList.length }} denda tercatat</span>
      <span class="simbg-badge" data-tone="warning">{{ activeDendaCount }} ditetapkan</span>
      <span class="simbg-badge" data-tone="success">{{ paidDendaCount }} dibayar</span>
      <span class="simbg-badge" data-tone="info">{{ eligibleOnlyCount }} insiden siap ditetapkan</span>
    </div>

    <div role="tablist" aria-label="Kategori denda insiden" class="flex items-center gap-2 border-b border-simbg-border">
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'denda'"
        :class="[
          'cursor-pointer border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
          activeTab === 'denda'
            ? 'border-simbg-primary text-simbg-primary'
            : 'border-transparent text-simbg-muted hover:text-simbg-text',
        ]"
        @click="activeTab = 'denda'"
      >
        Daftar Denda Insiden ({{ dendaList.length }})
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'eligible'"
        :class="[
          'cursor-pointer border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
          activeTab === 'eligible'
            ? 'border-simbg-primary text-simbg-primary'
            : 'border-transparent text-simbg-muted hover:text-simbg-text',
        ]"
        @click="activeTab = 'eligible'"
      >
        Laporan Insiden MBG 2 ({{ insidenList.length }})
      </button>
    </div>

    <div v-if="activeTab === 'denda'" class="simbg-card">
      <div class="simbg-card-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-simbg-primary">Daftar Denda Insiden</h2>
          <p class="mt-0.5 text-sm text-simbg-muted">Rekap penetapan denda berdasarkan laporan insiden MBG 2</p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <select
            v-model="filterStatus"
            aria-label="Filter status denda"
            class="simbg-input w-auto"
            @change="loadDenda"
          >
            <option value="">Semua Status</option>
            <option value="DITETAPKAN">Ditetapkan</option>
            <option value="DIBAYAR">Dibayar</option>
            <option value="DIBATALKAN">Dibatalkan</option>
          </select>

          <input
            v-model="filterPeriode"
            type="month"
            aria-label="Filter periode penetapan"
            class="simbg-input w-auto"
            @change="loadDenda"
          />

          <input
            v-model="filterSekolahId"
            type="text"
            aria-label="Filter ID sekolah"
            placeholder="Filter ID sekolah (mis. SKL0001)"
            class="simbg-input w-48"
            @change="loadDenda"
          />

          <button
            v-if="filterStatus || filterPeriode || filterSekolahId"
            type="button"
            class="simbg-button"
            data-variant="secondary"
            @click="resetDendaFilters"
          >
            Reset
          </button>
        </div>
      </div>

      <div v-if="dendaError" role="alert" data-tone="danger" class="simbg-alert m-4">
        {{ dendaError }}
      </div>

      <LoadingSpinner v-if="isLoadingDenda" text="Memuat daftar denda insiden..." />

      <div v-else class="simbg-table-wrap">
        <table class="simbg-table">
          <thead>
            <tr>
              <th>ID Denda</th>
              <th>ID Laporan</th>
              <th>Sekolah</th>
              <th>Jenis Denda</th>
              <th>Nominal</th>
              <th>Tanggal Penetapan</th>
              <th>Status</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in dendaList" :key="item.id">
              <td class="font-mono text-xs font-semibold text-simbg-primary">{{ item.id }}</td>
              <td class="font-mono text-xs">{{ item.laporanInsidenId }}</td>
              <td>
                <div class="font-medium text-simbg-text">{{ item.namaSekolah || item.sekolahId }}</div>
                <div class="text-xs text-simbg-muted">{{ item.sekolahId }}</div>
              </td>
              <td>{{ item.jenisDenda }}</td>
              <td class="font-medium text-simbg-text tabular-nums">{{ formatRupiah(item.nominalDenda) }}</td>
              <td>{{ formatDate(item.tanggalPenetapan) }}</td>
              <td>
                <Mbg5StatusBadge :status="item.status" kind="denda" />
              </td>
              <td class="text-right">
                <RouterLink :to="`/mbg5/denda-insiden/${item.id}`" class="simbg-button" data-variant="secondary">
                  Detail
                </RouterLink>
              </td>
            </tr>

            <tr v-if="dendaList.length === 0">
              <td colspan="8" class="simbg-table-empty">
                Belum ada penetapan denda yang sesuai dengan filter.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-else class="simbg-card">
      <div class="simbg-card-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-simbg-primary">Daftar Laporan Insiden MBG 2</h2>
          <p class="mt-0.5 text-sm text-simbg-muted">Sumber data langsung dari endpoint internal layanan SIMBG 2</p>
        </div>
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          :disabled="isLoadingInsiden"
          @click="loadEligibleInsiden"
        >
          Muat Ulang Insiden
        </button>
      </div>

      <div v-if="insidenError" role="alert" data-tone="danger" class="simbg-alert m-4">
        {{ insidenError }}
      </div>

      <LoadingSpinner v-if="isLoadingInsiden" text="Mengambil laporan insiden dari layanan MBG 2..." />

      <div v-else class="simbg-table-wrap">
        <table class="simbg-table">
          <thead>
            <tr>
              <th>ID Laporan</th>
              <th>Sekolah</th>
              <th>Kategori</th>
              <th>Tanggal</th>
              <th>Deskripsi</th>
              <th>Status Insiden</th>
              <th>Status Denda</th>
              <th v-if="authStore.canManageDenda" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ins in insidenList" :key="ins.id">
              <td class="font-mono text-xs font-semibold text-simbg-primary">{{ ins.id }}</td>
              <td>
                <div class="font-medium text-simbg-text">{{ ins.namaSekolah || ins.sekolahId }}</div>
                <div class="text-xs text-simbg-muted">{{ ins.sekolahId }}</div>
              </td>
              <td>
                <div>{{ ins.jenis || '-' }}</div>
                <div v-if="ins.tingkatKeparahan" class="text-xs text-simbg-muted">
                  Keparahan: {{ ins.tingkatKeparahan }}
                </div>
              </td>
              <td>{{ formatDate(ins.tanggalKejadian) }}</td>
              <td class="max-w-xs whitespace-normal">{{ ins.deskripsi || '-' }}</td>
              <td>
                <Mbg5StatusBadge :status="ins.status || '-'" kind="insiden" />
              </td>
              <td>
                <RouterLink
                  v-if="ins.sudahAdaDenda && ins.dendaId"
                  :to="`/mbg5/denda-insiden/${ins.dendaId}`"
                  class="simbg-badge hover:underline"
                  data-tone="success"
                >
                  Sudah Ada ({{ ins.dendaId }})
                </RouterLink>
                <span v-else class="simbg-badge" data-tone="warning">Belum Denda</span>
              </td>
              <td v-if="authStore.canManageDenda" class="text-right">
                <button
                  type="button"
                  class="simbg-button"
                  :disabled="ins.sudahAdaDenda"
                  :title="ins.sudahAdaDenda ? 'Laporan ini sudah memiliki denda' : 'Tetapkan denda insiden'"
                  @click="openCreateDendaModal(ins)"
                >
                  {{ ins.sudahAdaDenda ? 'Sudah Denda' : 'Tetapkan Denda' }}
                </button>
              </td>
            </tr>

            <tr v-if="insidenList.length === 0">
              <td :colspan="authStore.canManageDenda ? 8 : 7" class="simbg-table-empty">
                Tidak ada laporan insiden yang tersedia.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <Mbg5Dialog
      :open="showCreateModal && Boolean(selectedInsiden)"
      :title="createStep === 'confirm' ? 'Konfirmasi Penetapan Denda' : 'Penetapan Denda Insiden'"
      :subtitle="
        createStep === 'confirm'
          ? 'Pastikan rincian penetapan denda berikut sudah benar.'
          : 'Tetapkan sanksi denda berdasarkan laporan insiden dari MBG 2.'
      "
      :busy="isSubmittingCreate"
      @close="closeCreateDendaModal"
    >
      <template v-if="selectedInsiden">
        <form
          v-if="createStep === 'form'"
          id="create-denda-form"
          class="space-y-4"
          @submit.prevent="proceedToCreateConfirm"
        >
          <div v-if="createError" role="alert" data-tone="danger" class="simbg-alert">
            {{ createError }}
          </div>

          <div class="simbg-card space-y-1.5 bg-simbg-canvas p-4 text-sm">
            <div class="flex justify-between gap-2">
              <span class="text-simbg-muted">Laporan Sumber (MBG 2)</span>
              <span class="font-mono font-semibold text-simbg-primary">{{ selectedInsiden.id }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-simbg-muted">Sekolah</span>
              <span class="font-medium text-simbg-text">
                {{ selectedInsiden.namaSekolah || selectedInsiden.sekolahId }}
              </span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-simbg-muted">Kategori / Keparahan</span>
              <span class="text-simbg-text">
                {{ selectedInsiden.jenis || '-' }} ({{ selectedInsiden.tingkatKeparahan || '-' }})
              </span>
            </div>
            <p v-if="selectedInsiden.deskripsi" class="border-t border-simbg-border pt-2 text-xs text-simbg-muted">
              {{ selectedInsiden.deskripsi }}
            </p>
          </div>

          <label class="simbg-field">
            <span>Jenis Denda *</span>
            <select v-model="createForm.jenisDenda" required class="simbg-input">
              <option value="KETERLAMBATAN_DISTRIBUSI">Keterlambatan Distribusi</option>
              <option value="KETIDAKSESUAIAN_MUTU">Ketidaksesuaian Mutu Pangan</option>
              <option value="KEKURANGAN_PORSI">Kekurangan Kuantitas Porsi</option>
              <option value="PELANGGARAN_KEBERSIHAN">Pelanggaran Kebersihan &amp; Keamanan</option>
              <option value="LAINNYA">Pelanggaran Lainnya</option>
            </select>
          </label>

          <label class="simbg-field">
            <span>Nominal Denda (Rp) *</span>
            <input v-model.number="createForm.nominalDenda" type="number" min="1" required class="simbg-input" />
          </label>

          <label class="simbg-field">
            <span>Alasan Penetapan *</span>
            <textarea
              v-model="createForm.alasanPenetapan"
              rows="3"
              required
              placeholder="Jelaskan dasar penetapan denda berdasarkan laporan insiden..."
              class="simbg-input"
            />
          </label>
        </form>

        <div v-else class="space-y-4">
          <div v-if="createError" role="alert" data-tone="danger" class="simbg-alert">
            {{ createError }}
          </div>

          <div data-tone="info" class="simbg-alert space-y-2 text-sm">
            <div class="flex justify-between gap-2">
              <span>Laporan Insiden</span>
              <span class="font-mono font-semibold text-simbg-primary">{{ selectedInsiden.id }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span>Sekolah</span>
              <span class="font-medium text-simbg-text">
                {{ selectedInsiden.namaSekolah || selectedInsiden.sekolahId }}
              </span>
            </div>
            <div class="flex justify-between gap-2">
              <span>Jenis Denda</span>
              <span class="font-medium text-simbg-text">{{ createForm.jenisDenda }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span>Nominal Denda</span>
              <span class="font-semibold text-simbg-primary tabular-nums">
                {{ formatRupiah(createForm.nominalDenda) }}
              </span>
            </div>
            <div class="border-t border-sky-200 pt-2">
              <span class="block text-xs">Alasan Penetapan</span>
              <span class="font-medium text-simbg-text">{{ createForm.alasanPenetapan }}</span>
            </div>
          </div>
        </div>
      </template>

      <template #footer>
        <template v-if="createStep === 'form'">
          <button
            type="button"
            class="simbg-button"
            data-variant="secondary"
            @click="closeCreateDendaModal"
          >
            Batal
          </button>
          <button
            type="submit"
            form="create-denda-form"
            class="simbg-button"
            :disabled="!isCreateFormValid"
          >
            Lanjutkan
          </button>
        </template>
        <template v-else>
          <button
            type="button"
            class="simbg-button"
            data-variant="secondary"
            :disabled="isSubmittingCreate"
            @click="createStep = 'form'"
          >
            Kembali
          </button>
          <button
            type="button"
            class="simbg-button"
            :disabled="isSubmittingCreate"
            @click="submitCreateDenda"
          >
            {{ isSubmittingCreate ? 'Menetapkan...' : 'Ya, Tetapkan Denda' }}
          </button>
        </template>
      </template>
    </Mbg5Dialog>
  </section>
</template>

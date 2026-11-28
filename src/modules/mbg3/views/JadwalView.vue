<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { jadwalService, referensiService, sekolahService, pengirimanService, type SalinJadwal } from '../services/api'
import TabelDataTables from '../components/TabelDataTables.vue'
import PageHeader from '../components/PageHeader.vue'
import StatusBadge from '../components/StatusBadge.vue'
import FeedbackToast from '../components/FeedbackToast.vue'
import { akunSesi, rolesAlokasi, rolesLaporan } from '../services/session'
import { useAutoDismiss } from '../composables/useAutoDismiss'
const route = useRoute(),
  router = useRouter(),
  rows = ref<any[]>([]),
  dapur = ref<any[]>([]),
  schools = ref<any[]>([]),
  detail = ref<any>(),
  loading = ref(false),
  error = ref(''),
  success = ref(''),
  form = ref<any>({}),
  q = ref(''),
  statusFilter = ref(''),
  kitchenFilter = ref(''),
  dateFrom = ref(''),
  dateTo = ref(''),
  modal = ref('')
useAutoDismiss(error, success)
const formPage = computed(() => route.path.endsWith('/create') || route.path.endsWith('/update')),
  detailPage = computed(() => Boolean(route.params.id) && !formPage.value),
  backTo = computed(() =>
    detailPage.value
      ? '/mbg3/jadwal'
      : formPage.value
        ? route.params.id
          ? `/mbg3/jadwal/${route.params.id}`
          : '/mbg3/jadwal'
        : undefined,
  ),
  list = computed(() =>
    rows.value.filter(
      (x) =>
        [x.id, x.namaDapur].some((value) => String(value ?? '').toLowerCase().includes(q.value.trim().toLowerCase())) &&
        (!statusFilter.value || x.status === statusFilter.value) &&
        (!kitchenFilter.value || (x.dapurId || x.dapur?.id) === kitchenFilter.value) &&
        (!dateFrom.value || String(x.tanggalDistribusi) >= dateFrom.value) &&
        (!dateTo.value || String(x.tanggalDistribusi) <= dateTo.value),
    ).sort((a, b) => String(b.tanggalDistribusi).localeCompare(String(a.tanggalDistribusi))),
  )
const visibleRowIds = computed(() => list.value.map(row => row.id))
const allocations = computed<any[]>(
  () => detail.value?.pengiriman || detail.value?.alokasi || detail.value?.daftarPengiriman || [],
)
const alokasiPerSekolah = computed(() => new Map<string, any>(
  allocations.value.filter((item) => item.status !== 'Dibatalkan')
    .map((item) => [item.sekolahId || item.sekolah?.id, item]),
))
const schoolsForSchedule = computed(() => schools.value.filter(
  (s) => !s.dapurId || s.dapurId === detail.value?.dapurId,
))
function alasanSekolah(s: { dapurId?: string; status?: string; kebutuhanPorsiHarian?: number }) {
  if (s.status !== 'Aktif') return 'Sekolah nonaktif'
  if (!s.dapurId) return 'Belum ditugaskan ke dapur'
  if (!(Number(s.kebutuhanPorsiHarian) > 0)) return 'Kebutuhan porsi belum diisi'
  return ''
}
async function load() {
  loading.value = true
  try {
    dapur.value = await referensiService.dapur().catch(() => [])
    if (detailPage.value || route.path.endsWith('/update')) {
      const [j, s] = await Promise.all([
        jadwalService.detail(String(route.params.id)),
        sekolahService.list().catch(() => []),
      ])
      detail.value = j
      schools.value = s
      if (detailPage.value && typeof window.history.state?.jadwalFeedback === 'string') {
        success.value = window.history.state.jadwalFeedback
        window.history.replaceState({ ...window.history.state, jadwalFeedback: null }, '')
      }
      if (route.path.endsWith('/update')) form.value = { ...j }
    } else rows.value = (await jadwalService.list()) || []
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat jadwal.'
  } finally {
    loading.value = false
  }
}
const menyalin = ref(false)
const tanggalSalinan = ref('')
const hasilSalin = ref<SalinJadwal>()
const errorSalin = ref('')
const hariIniWib = computed(() => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10))
watch(() => route.fullPath, () => {
  menyalin.value = false
  hasilSalin.value = undefined
  tanggalSalinan.value = ''
  errorSalin.value = ''
  void load()
}, { immediate: true })

function bukaFormSalin() {
  menyalin.value = true
  hasilSalin.value = undefined
  errorSalin.value = ''
}

async function salinJadwal() {
  if (!tanggalSalinan.value || loading.value) return
  loading.value = true
  errorSalin.value = ''
  try {
    hasilSalin.value = await jadwalService.salin(String(route.params.id), tanggalSalinan.value)
    menyalin.value = false
  } catch (e) {
    errorSalin.value = e instanceof Error ? e.message : 'Gagal menyalin jadwal.'
  } finally {
    loading.value = false
  }
}
async function save() {
  try {
    loading.value = true
    const wasEditing = formPage.value && Boolean(route.params.id)
    if (wasEditing)
      await jadwalService.update({
        id: route.params.id,
        totalPorsiTersedia: Number(form.value.totalPorsiTersedia),
      })
    else await jadwalService.create(form.value)
    success.value = wasEditing ? 'Jadwal berhasil diperbarui.' : 'Jadwal berhasil dibuat.'
    router.push(route.params.id ? `/mbg3/jadwal/${route.params.id}` : '/mbg3/jadwal')
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menyimpan jadwal.'
  } finally {
    loading.value = false
  }
}
async function act(kind: string) {
  try {
    loading.value = true
    error.value = ''
    if (kind === 'final') {
      await jadwalService.finalisasi(String(route.params.id))
      success.value = 'Jadwal berhasil difinalisasi.'
    } else {
      const hasil = await jadwalService.generateAlokasi(String(route.params.id))
      const jumlah = hasil.pengiriman.length
      success.value = jumlah ? `${jumlah} alokasi otomatis berhasil dibuat.` : 'Semua sekolah sudah dialokasikan.'
    }
    modal.value = ''
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Aksi jadwal gagal.'
  } finally {
    loading.value = false
  }
}
async function toggleAllocation(s: any, event: Event) {
  const checkbox = event.target as HTMLInputElement
  const checked = checkbox.checked
  try {
    loading.value = true
    if (checked)
      await pengirimanService.create({
        jadwalId: detail.value.id,
        sekolahId: s.id,
        jumlahPorsiDikirim: s.kebutuhanPorsiHarian,
      })
    else {
      const a = alokasiPerSekolah.value.get(s.id)
      if (a) await pengirimanService.batalkan(a.id)
    }
    await load()
    success.value = checked ? 'Alokasi berhasil ditambahkan.' : 'Alokasi berhasil dibatalkan.'
  } catch (e) {
    checkbox.checked = !checked
    error.value = e instanceof Error ? e.message : 'Perubahan alokasi gagal.'
  } finally {
    loading.value = false
  }
}
async function savePortion(alokasi: { id: string; jumlahPorsiDikirim: number }, event: Event) {
  const input = event.target as HTMLInputElement
  if (input.valueAsNumber === alokasi.jumlahPorsiDikirim) return
  try {
    loading.value = true
    error.value = ''
    await pengirimanService.update({ id: alokasi.id, jumlahPorsiDikirim: input.valueAsNumber })
    await load()
    success.value = 'Jumlah porsi berhasil diperbarui.'
  } catch (e) {
    input.value = String(alokasi.jumlahPorsiDikirim)
    error.value = e instanceof Error ? e.message : 'Jumlah porsi gagal diperbarui.'
  } finally {
    loading.value = false
  }
}
const petugas = computed(() => akunSesi.value?.role === 'PETUGAS_SPPG')
const kepala = computed(() => akunSesi.value?.role === 'KEPALA_SPPG')
const dapatAlokasi = computed(() => rolesAlokasi.some(role => role === akunSesi.value?.role))
const dapatLihatLaporan = computed(() => rolesLaporan.some(role => role === akunSesi.value?.role))
</script>
<template>
  <PageHeader
    :title="detailPage ? 'Detail Jadwal' : 'Jadwal Distribusi'"
    subtitle="Rencanakan dan kelola alokasi distribusi dari dapur."
    :back-to="backTo"
    :action-label="petugas && !detailPage && !formPage ? 'Tambah Jadwal' : ''"
    @action="router.push('/mbg3/jadwal/create')"
  />
  <FeedbackToast :success="success" @dismiss-success="success = ''" />
  <p v-if="error" class="simbg-alert mb-4" data-tone="danger" role="alert">{{ error }}</p>
  <div v-if="loading" class="simbg-card p-8 text-center text-sm text-simbg-muted" role="status">
    Memuat jadwal…
  </div>
  <form
    v-else-if="formPage"
    class="simbg-card grid max-w-3xl gap-4 p-4 sm:grid-cols-2 sm:p-6"
    @submit.prevent="save"
  >
    <label class="simbg-field">
      Dapur
      <select class="simbg-input" v-model="form.dapurId" :disabled="Boolean(route.params.id)" required>
        <option value="">Pilih dapur</option>
        <option
          v-for="d in dapur.filter((item) => item.status === 'Aktif' || item.id === form.dapurId)"
          :key="d.id"
          :value="d.id"
        >
          {{ d.namaDapur }} · {{ d.id }} · {{ d.kapasitasProduksiHarian }} porsi/hari
        </option>
      </select>
    </label>
    <label class="simbg-field">
      Tanggal distribusi
      <input
        class="simbg-input"
        v-model="form.tanggalDistribusi"
        type="date"
        :disabled="Boolean(route.params.id)"
        required
      />
    </label>
    <label class="simbg-field">
      Total porsi tersedia
      <input
        class="simbg-input"
        v-model.number="form.totalPorsiTersedia"
        :disabled="!form.dapurId"
        type="number"
        min="1"
        required
      />
    </label>
    <div class="flex gap-2 sm:col-span-2">
      <button class="simbg-button">Simpan</button>
      <button
        type="button"
        class="simbg-button"
        data-variant="secondary"
        @click="router.push('/mbg3/jadwal')"
      >
        Batal
      </button>
    </div>
  </form>
  <section v-else-if="detailPage" class="simbg-card p-4 sm:p-6">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold text-simbg-primary">
        {{ detail?.id }} · {{ detail?.tanggalDistribusi }}
      </h2>
      <StatusBadge :status="detail?.status" />
    </div>
    <dl class="mt-5 grid gap-3 sm:grid-cols-3">
      <div class="rounded-lg bg-simbg-canvas p-3">
        <dt class="text-xs text-simbg-muted">Dapur</dt>
        <dd class="mt-1 font-medium">
          {{ detail?.namaDapur || detail?.dapur?.namaDapur || detail?.dapurId }}
        </dd>
      </div>
      <div class="rounded-lg bg-simbg-canvas p-3">
        <dt class="text-xs text-simbg-muted">Tanggal distribusi</dt>
        <dd class="mt-1 font-medium">{{ detail?.tanggalDistribusi }}</dd>
      </div>
      <div class="rounded-lg bg-simbg-canvas p-3">
        <dt class="text-xs text-simbg-muted">Status</dt>
        <dd class="mt-1"><StatusBadge :status="detail?.status" /></dd>
      </div>
      <div class="rounded-lg bg-simbg-canvas p-3">
        <dt class="text-xs text-simbg-muted">Porsi tersedia</dt>
        <dd class="mt-1 font-medium">{{ detail?.totalPorsiTersedia }}</dd>
      </div>
      <div class="rounded-lg bg-simbg-canvas p-3">
        <dt class="text-xs text-simbg-muted">Porsi dialokasikan</dt>
        <dd class="mt-1 font-medium">{{ detail?.totalPorsiDialokasikan || 0 }}</dd>
      </div>
      <div class="rounded-lg bg-simbg-canvas p-3">
        <dt class="text-xs text-simbg-muted">Sisa porsi</dt>
        <dd class="mt-1 font-medium">
          {{ Number(detail?.totalPorsiTersedia || 0) - Number(detail?.totalPorsiDialokasikan || 0) }}
        </dd>
      </div>
    </dl>
    <progress
      v-if="detail?.totalPorsiTersedia"
      class="mt-4 w-full accent-simbg-primary"
      :max="detail.totalPorsiTersedia"
      :value="detail.sisaPorsi ?? detail.totalPorsiTersedia - detail.totalPorsiDialokasikan"
      aria-label="Sisa porsi"
    />
    <p v-if="detail?.alasanPembatalan" class="simbg-alert mt-4" data-tone="danger">
      Alasan pembatalan: {{ detail.alasanPembatalan }}
    </p>
    <section class="mt-6">
      <h3 class="mb-3 font-semibold">Kelola alokasi</h3>
      <div class="simbg-card simbg-table-wrap">
        <table class="simbg-table">
          <thead>
            <tr>
              <th v-if="dapatAlokasi && detail?.status === 'Draf'">Alokasi</th>
              <th>Sekolah</th>
              <th>Kebutuhan porsi</th>
              <th>Porsi dikirim</th>
              <th>Status</th>
              <th>Menu siklus</th>
              <th>Tautan</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in detail?.status === 'Draf' ? schoolsForSchedule : allocations" :key="row.id">
              <td v-if="dapatAlokasi && detail?.status === 'Draf'">
                <input
                  type="checkbox"
                  class="accent-simbg-primary"
                  :checked="alokasiPerSekolah.has(row.id)"
                  :disabled="loading || !!alasanSekolah(row) || (!petugas && alokasiPerSekolah.has(row.id))"
                  @change="toggleAllocation(row, $event)"
                />
              </td>
              <td class="font-medium text-simbg-text">
                {{
                  detail?.status === 'Draf'
                    ? row.namaSekolah
                    : row.namaSekolah || row.sekolah?.namaSekolah || row.sekolahId
                }}
                <p v-if="detail?.status === 'Draf' && alasanSekolah(row)" class="text-xs text-simbg-muted">
                  {{ alasanSekolah(row) }}
                </p>
              </td>
              <td>
                {{
                  detail?.status === 'Draf'
                    ? row.kebutuhanPorsiHarian
                    : row.kebutuhanPorsi || row.sekolah?.kebutuhanPorsiHarian
                }}
              </td>
              <td>
                <input
                  v-if="petugas && detail?.status === 'Draf' && alokasiPerSekolah.has(row.id)"
                  :value="alokasiPerSekolah.get(row.id).jumlahPorsiDikirim"
                  type="number"
                  :min="alokasiPerSekolah.get(row.id).kebutuhanPorsi"
                  :disabled="loading || !!alasanSekolah(row)"
                  :aria-label="'Jumlah porsi ' + row.namaSekolah"
                  class="simbg-input w-24"
                  @change="savePortion(alokasiPerSekolah.get(row.id), $event)"
                />
                <template v-else>
                  {{ row.jumlahPorsiDikirim ?? alokasiPerSekolah.get(row.id)?.jumlahPorsiDikirim ?? '—' }}
                </template>
              </td>
              <td>
                <StatusBadge
                  :status="detail?.status === 'Draf' ? alokasiPerSekolah.get(row.id)?.status : row.status"
                />
              </td>
              <td>
                {{
                  detail?.status === 'Draf'
                    ? (alokasiPerSekolah.get(row.id)?.menuSiklusId ?? '—')
                    : (row.menuSiklusId ?? '—')
                }}
              </td>
              <td>
                <RouterLink
                  v-if="detail?.status !== 'Draf'"
                  class="text-simbg-primary"
                  :to="`/mbg3/pengiriman/${row.id}`"
                >
                  Detail {{ row.id }}
                </RouterLink>
                <RouterLink
                  v-else-if="alokasiPerSekolah.has(row.id)"
                  class="simbg-button" data-variant="secondary"
                  :to="`/mbg3/pengiriman/${alokasiPerSekolah.get(row.id).id}`"
                >
                  Detail
                </RouterLink>
              </td>
            </tr>
            <tr v-if="(detail?.status === 'Draf' ? schoolsForSchedule : allocations).length === 0">
              <td :colspan="dapatAlokasi && detail?.status === 'Draf' ? 7 : 6" class="simbg-table-empty">
                Belum ada alokasi pengiriman.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <div class="mt-5 flex flex-wrap gap-2">
      <RouterLink
        v-if="dapatAlokasi && detail?.status === 'Draf'"
        :to="{ path: '/mbg3/pengiriman/create', query: { jadwalId: detail.id } }"
        class="simbg-button"
        data-variant="secondary"
      >
        Tambah Alokasi
      </RouterLink>
      <RouterLink
        v-if="petugas && detail?.status === 'Draf'"
        :to="'/mbg3/jadwal/' + detail.id + '/update'"
        class="simbg-button"
        data-variant="secondary"
      >
        Ubah Jadwal
      </RouterLink>
      <button v-if="kepala && detail?.status === 'Draf'" class="simbg-button" @click="modal = 'final'">
        Finalisasi
      </button>
      <button
        v-if="dapatAlokasi && detail?.status === 'Draf'"
        class="simbg-button"
        data-variant="secondary"
        @click="modal = 'generate'"
      >
        Generate alokasi
      </button>
      <button
        v-if="kepala && ['Draf', 'Final'].includes(detail?.status)"
        class="simbg-button"
        data-variant="danger"
        @click="router.push('/mbg3/jadwal/' + detail.id + '/batalkan')"
      >
        Batalkan jadwal
      </button>
      <button
        v-if="dapatAlokasi && detail && !menyalin"
        type="button"
        class="simbg-button"
        data-variant="secondary"
        @click="bukaFormSalin"
      >
        Salin Jadwal
      </button>
      <RouterLink
        v-if="dapatLihatLaporan && detail?.status === 'Selesai'"
        :to="'/mbg3/jadwal/' + detail.id + '/berita-acara'"
        class="simbg-button"
        data-variant="secondary"
      >
        Berita Acara
      </RouterLink>
    </div>
    <form v-if="menyalin" class="simbg-card mt-4 grid max-w-lg gap-3 p-4" @submit.prevent="salinJadwal">
      <label class="simbg-field">
        Tanggal distribusi untuk jadwal baru
        <input class="simbg-input" v-model="tanggalSalinan" type="date" :min="hariIniWib" required />
      </label>
      <p v-if="errorSalin" role="alert" class="simbg-field-message" data-tone="danger">{{ errorSalin }}</p>
      <div class="flex gap-2">
        <button type="submit" class="simbg-button" :disabled="loading">
          {{ loading ? 'Menyalin…' : 'Buat Salinan' }}
        </button>
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          :disabled="loading"
          @click="menyalin = false"
        >
          Batal
        </button>
      </div>
    </form>
    <section v-if="hasilSalin" class="simbg-alert mt-4" data-tone="success" aria-live="polite">
      <p>
        Jadwal {{ hasilSalin.jadwalId }} berhasil dibuat dengan {{ hasilSalin.pengiriman.length }} alokasi.
      </p>
      <p v-if="hasilSalin.dilewati.length" class="mt-2 font-medium">Sekolah yang dilewati</p>
      <ul v-if="hasilSalin.dilewati.length" class="mb-2 list-disc pl-5">
        <li v-for="item in hasilSalin.dilewati" :key="item.sekolahId">
          {{ item.sekolahId }} — {{ item.alasan }}
        </li>
      </ul>
      <RouterLink :to="'/mbg3/jadwal/' + hasilSalin.jadwalId" class="font-semibold text-simbg-primary">
        Buka jadwal baru
      </RouterLink>
    </section>
  </section>
  <section v-else class="simbg-card">
    <div class="simbg-card-header grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <input
        v-model="q"
        type="search"
        aria-label="Cari ID atau dapur"
        class="simbg-input"
        placeholder="Cari (ID / Dapur)"
      />
      <select v-model="statusFilter" aria-label="Status jadwal" class="simbg-input">
        <option value="">Semua status</option>
        <option v-for="s in ['Draf', 'Final', 'Selesai', 'Dibatalkan']" :key="s">
          {{ s }}
        </option>
      </select>
      <select v-model="kitchenFilter" aria-label="Dapur" class="simbg-input">
        <option value="">Semua dapur</option>
        <option v-for="d in dapur" :key="d.id" :value="d.id">{{ d.namaDapur }}</option>
      </select>
      <label class="simbg-field">
        Tanggal mulai
        <input class="simbg-input" v-model="dateFrom" type="date" />
      </label>
      <label class="simbg-field">
        Tanggal akhir
        <input class="simbg-input" v-model="dateTo" type="date" />
      </label>
    </div>
    <div>
      <TabelDataTables
        v-slot="{ enhanced }"
        :rows="rows"
        :visible-ids="visibleRowIds"
        empty-text="Belum ada jadwal distribusi."
      >
        <table class="simbg-table">
          <thead>
            <tr>
              <th
                v-for="h in [
                  'No.',
                  'ID',
                  'Tanggal distribusi',
                  'Dapur',
                  'Porsi tersedia',
                  'Dialokasikan',
                  'Sisa porsi',
                  'Sekolah teralokasi',
                  'Status',
                  'Aksi',
                ]"
                :key="h"
              >
                {{ h }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, index) in enhanced ? rows : list" :key="r.id" :data-row-id="r.id">
              <td>{{ index + 1 }}</td>
              <td class="font-semibold text-simbg-text">{{ r.id }}</td>
              <td>{{ r.tanggalDistribusi }}</td>
              <td>{{ r.namaDapur || r.dapur?.namaDapur || r.dapurId }}</td>
              <td>{{ r.totalPorsiTersedia }}</td>
              <td>{{ r.totalPorsiDialokasikan }}</td>
              <td>{{ r.sisaPorsi ?? r.totalPorsiTersedia - r.totalPorsiDialokasikan }}</td>
              <td>{{ r.jumlahSekolahTeralokasi ?? 0 }}</td>
              <td><StatusBadge :status="r.status" /></td>
              <td>
                <RouterLink
                  class="simbg-button" data-variant="secondary"
                  :to="`/mbg3/jadwal/${r.id}`"
                  :data-detail="`/mbg3/jadwal/${r.id}`"
                >
                  Detail
                </RouterLink>
              </td>
            </tr>
            <tr v-if="!list.length">
              <td colspan="10" class="simbg-table-empty">Belum ada jadwal distribusi.</td>
            </tr>
          </tbody>
        </table>
      </TabelDataTables>
    </div>
  </section>
  <div
    v-if="modal"
    class="simbg-scroll fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-simbg-primary/50 p-4"
    data-scroll-theme="dark"
  >
    <div
      class="simbg-card w-full max-w-lg p-4 shadow-lg sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="konfirmasi-jadwal"
    >
      <h2 id="konfirmasi-jadwal" class="text-lg font-semibold text-simbg-primary">
        {{ modal === 'final' ? 'Finalisasi jadwal?' : 'Generate alokasi otomatis?' }}
      </h2>
      <p class="mt-3 text-sm" v-if="modal === 'final'">
        Setelah difinalisasi, jadwal dan alokasi akan terkunci.
      </p>
      <p class="mt-3 text-sm" v-else>
        Alokasi dibuat untuk sekolah aktif yang belum mendapat alokasi. Backend akan memvalidasi ketersediaan
        porsi.
      </p>
      <div class="mt-5 flex flex-wrap justify-end gap-2 border-t border-simbg-border pt-4">
        <button class="simbg-button" data-variant="secondary" @click="modal = ''">Batal</button>
        <button class="simbg-button" :disabled="loading" @click="act(modal)">
          {{ modal === 'final' ? 'Ya, Finalisasi' : 'Generate Alokasi' }}
        </button>
      </div>
    </div>
  </div>
</template>

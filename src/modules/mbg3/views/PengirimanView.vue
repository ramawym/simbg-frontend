<script setup lang="ts">
import { formatWaktu } from '../formatWaktu'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { jadwalService, pengirimanService, sekolahService, referensiService } from '../services/api'
import TabelDataTables from '../components/TabelDataTables.vue'
import PageHeader from '../components/PageHeader.vue'
import StatusBadge from '../components/StatusBadge.vue'
import FeedbackToast from '../components/FeedbackToast.vue'
import { useAutoDismiss } from '../composables/useAutoDismiss'
import { unduhSuratJalan } from '../services/suratJalan'
import { akunSesi, rolesAlokasi, rolesLaporan } from '../services/session'
const role = computed(() => akunSesi.value?.role)
const operator = computed(() => role.value === 'OPERATOR_SEKOLAH')
const petugas = computed(() => role.value === 'PETUGAS_SPPG')
const dapatAlokasi = computed(() => rolesAlokasi.some(allowed => allowed === role.value))
const lihatStatistik = computed(() => rolesLaporan.some((allowed) => allowed === role.value))
const tab = ref<'menunggu' | 'riwayat'>('menunggu')
function menunggu(item: { status: string }) {
  return ['Dijadwalkan', 'Dalam Perjalanan'].includes(item.status)
}
const route = useRoute(),
  router = useRouter(),
  rows = ref<any[]>([]),
  schedules = ref<any[]>([]),
  schools = ref<any[]>([]),
  detail = ref<any>(),
  loading = ref(false),
  error = ref(''),
  success = ref(''),
  q = ref(''),
  statusFilter = ref(''),
  dapurFilter = ref(''),
  form = ref<any>({}),
  now = ref(Date.now()),
  cancelOpen = ref(false)
const queueFailed = ref(false)
const suratJalanTersedia = computed(() => {
  const p = detail.value
  return (petugas.value || role.value === 'KEPALA_SPPG') && p?.id && p.kodeKonfirmasi &&
    p.waktuBerangkat && !['Dijadwalkan', 'Dibatalkan'].includes(p.status)
})
useAutoDismiss(error, success)
const queue = computed(() => route.path.endsWith('/antrian-konfirmasi')),
  formPage = computed(() => route.path.endsWith('/create') || route.path.endsWith('/update')),
  detailPage = computed(() => Boolean(route.params.id) && !formPage.value),
  backTo = computed(() =>
    queue.value
      ? '/mbg3/pengiriman'
      : detailPage.value
        ? '/mbg3/pengiriman'
        : formPage.value
          ? route.params.id
            ? `/mbg3/pengiriman/${route.params.id}`
            : '/mbg3/pengiriman'
          : undefined,
  ),
  filtered = computed(() =>
    rows.value.filter((item) =>
      (!operator.value || menunggu(item) === (tab.value === 'menunggu'))
      && (!statusFilter.value || item.status === statusFilter.value)
      && (!dapurFilter.value || item.dapurId === dapurFilter.value)
      && [item.id, item.namaSekolah].some(value => String(value ?? '').toLowerCase().includes(q.value.trim().toLowerCase())),
    ).sort((a, b) => String(b.tanggalDistribusi).localeCompare(String(a.tanggalDistribusi))),
  )
const visibleRowIds = computed(() => filtered.value.map(row => row.id))
const dapurPilihan = computed(() => new Map<string, string>(
  rows.value.filter(item => item.dapurId).map(item => [item.dapurId, item.namaDapur || item.dapurId]),
))
const jumlahDalamPerjalanan = computed(() => rows.value.filter(item => item.status === 'Dalam Perjalanan').length)
const editing = computed(() => route.path.endsWith('/update'))
const jadwalDariDetail = computed(() => typeof route.query.jadwalId === 'string' ? route.query.jadwalId : '')
const eligibleSchools = computed(() => {
  const jadwal = schedules.value.find((item) => item.id === form.value.jadwalId)
  return jadwal ? schools.value.filter(
    (s) => s.dapurId === jadwal.dapurId && Number(s.kebutuhanPorsiHarian) > 0,
  ) : []
})
function pilihJadwal() {
  form.value.sekolahId = ''
  form.value.jumlahPorsiDikirim = undefined
}
function pilihSekolah() {
  form.value.jumlahPorsiDikirim = eligibleSchools.value.find(s => s.id === form.value.sekolahId)?.kebutuhanPorsiHarian
}
const parentStatus = computed(
  () => detail.value?.statusJadwal || detail.value?.jadwalStatus || detail.value?.jadwal?.status,
)
const canCancel = computed(
  () => petugas.value && detail.value?.status === 'Dijadwalkan' && parentStatus.value === 'Draf',
)
const canDispatch = computed(
  () => petugas.value && detail.value?.status === 'Dijadwalkan' && parentStatus.value === 'Final',
)
async function load() {
  loading.value = true
  error.value = ''
  queueFailed.value = false
  try {
    if (operator.value) {
      if (detailPage.value) detail.value = await pengirimanService.detail(String(route.params.id))
      else rows.value = await pengirimanService.list()
    } else if (queue.value) {
      rows.value = (await pengirimanService.antrian()) || []
    } else if (detailPage.value || route.path.endsWith('/update')) {
      const [p, j, ss, ds, ks] = await Promise.all([
        pengirimanService.detail(String(route.params.id)),
        jadwalService.list(),
        sekolahService.list(),
        referensiService.dapur(),
        referensiService.kurir(),
      ])
      const schedule = j.find((x: any) => x.id === p.jadwalId),
        school = ss.find((x: any) => x.id === p.sekolahId),
        kitchen = ds.find((x: any) => x.id === (schedule?.dapurId || school?.dapurId)),
        courier = ks.find((x: any) => x.id === p.kurirId)
      detail.value = {
        ...p,
        namaSekolah: p.namaSekolah || school?.namaSekolah,
        namaDapur: p.namaDapur || kitchen?.namaDapur,
        namaKurir: p.namaKurir || courier?.nama,
        sekolah: school,
        dapur: kitchen,
        kurir: courier,
        jadwal: schedule,
        statusJadwal: p.statusJadwal || schedule?.status,
        tanggalDistribusi: p.tanggalDistribusi || schedule?.tanggalDistribusi,
      }
      if (detailPage.value && typeof window.history.state?.pengirimanFeedback === 'string') {
        success.value = window.history.state.pengirimanFeedback
        window.history.replaceState({ ...window.history.state, pengirimanFeedback: null }, '')
      }
      if (route.path.endsWith('/update')) {
        form.value = { ...detail.value }
        schedules.value = j
      }
    } else if (route.path.endsWith('/create')) {
      const [j, s] = await Promise.all([jadwalService.list(), sekolahService.list()])
      schedules.value = (j || []).filter((x: any) => x.status === 'Draf')
      schools.value = (s || []).filter((x: any) => x.status === 'Aktif')
      form.value = { jadwalId: jadwalDariDetail.value, sekolahId: '' }
      if (jadwalDariDetail.value && !schedules.value.some(item => item.id === jadwalDariDetail.value)) {
        error.value = 'Jadwal draf tidak tersedia.'
      }
    } else {
      rows.value = await pengirimanService.list()
    }
  } catch (e) {
    queueFailed.value = queue.value
    error.value = e instanceof Error ? e.message : 'Gagal memuat pengiriman.'
  } finally {
    loading.value = false
  }
}
watch(() => route.fullPath, load, { immediate: true })
let timer: number | undefined
onMounted(() => {
  timer = window.setInterval(() => (now.value = Date.now()), 1000)
})
onBeforeUnmount(() => window.clearInterval(timer))
async function save() {
  try {
    loading.value = true
    const wasEditing = formPage.value && Boolean(route.params.id)
    if (wasEditing)
      await pengirimanService.update({
        id: route.params.id,
        jumlahPorsiDikirim: Number(form.value.jumlahPorsiDikirim),
      })
    else await pengirimanService.create(form.value)
    success.value = wasEditing ? 'Jumlah alokasi berhasil diperbarui.' : 'Alokasi pengiriman berhasil dibuat.'
    router.push(route.params.id ? `/mbg3/pengiriman/${route.params.id}` : '/mbg3/pengiriman')
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menyimpan alokasi.'
  } finally {
    loading.value = false
  }
}
function deadline(row: any) {
  const time = Date.parse(row.batasWaktuTiba)
  return Number.isFinite(time) ? time : Infinity
}
const queueRows = computed(() => [...rows.value].sort((a, b) => deadline(a) - deadline(b)))
const millisecondsLeft = (row: any) => deadline(row) - now.value
function remainingLabel(row: any) {
  const left = millisecondsLeft(row)
  if (!Number.isFinite(left)) return '—'
  if (left < 0) return 'Lewat batas tiba. Konfirmasi akan tercatat Kedaluwarsa.'
  return Math.ceil(left / 60000) + ' menit'
}
function queueRowClass(row: any) {
  const left = millisecondsLeft(row)
  if (left < 0) return 'bg-rose-50'
  if (left < 30 * 60000) return 'bg-amber-50'
  return ''
}
async function cancelAllocation() {
  try {
    loading.value = true
    await pengirimanService.batalkan(String(route.params.id))
    cancelOpen.value = false
    await load()
    success.value = 'Alokasi pengiriman berhasil dibatalkan.'
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Pembatalan alokasi gagal.'
  } finally {
    loading.value = false
  }
}
function downloadLetter() {
  if (!suratJalanTersedia.value) return
  const p = detail.value
  try {
    unduhSuratJalan(p.id, [
      ['ID pengiriman', p.id],
      ['Tanggal distribusi', p.tanggalDistribusi || p.jadwal?.tanggalDistribusi],
      ['Dapur', p.namaDapur || p.dapur?.namaDapur || p.dapurId],
      ['Sekolah tujuan', p.namaSekolah || p.sekolah?.namaSekolah || p.sekolahId],
      ['Alamat sekolah', p.alamatSekolah || p.sekolah?.alamat],
      ['Nama kontak', p.namaKontak || p.sekolah?.namaKontak],
      ['Telepon kontak', p.teleponKontak || p.sekolah?.teleponKontak],
      ['Kurir', p.namaKurir || p.kurir?.nama],
      ['Plat nomor', p.platNomor || p.kurir?.platNomor],
      ['Jumlah porsi', p.jumlahPorsiDikirim],
      ['Waktu berangkat', p.waktuBerangkat],
      ['Batas tiba', p.batasWaktuTiba],
      ['Kode konfirmasi', p.kodeKonfirmasi],
    ])
  } catch {
    error.value = 'Surat Jalan gagal diunduh.'
  }
}
</script>
<template>
  <PageHeader
    :title="
      queue
        ? 'Antrian Menunggu Konfirmasi'
        : detailPage
          ? 'Detail Pengiriman'
          : formPage
            ? 'Alokasi Pengiriman'
            : operator
              ? 'Pengiriman Saya'
              : 'Daftar Pengiriman'
    "
    subtitle="Pantau alokasi, perjalanan, dan konfirmasi penerimaan."
    :back-to="backTo"
    :action-label="dapatAlokasi && !queue && !detailPage && !formPage ? 'Tambah Alokasi' : ''"
    @action="router.push('/mbg3/pengiriman/create')"
  />
  <FeedbackToast :success="success" @dismiss-success="success = ''" />
  <div v-if="error" class="simbg-alert mb-4" data-tone="danger" role="alert">{{ error }}</div>
  <div v-if="loading" class="simbg-card p-8 text-center text-sm text-simbg-muted" role="status">
    Memuat pengiriman…
  </div>
  <form
    v-else-if="formPage"
    class="simbg-card grid max-w-3xl gap-4 p-4 sm:grid-cols-2 sm:p-6"
    @submit.prevent="save"
  >
    <label class="simbg-field">
      Jadwal
      <input class="simbg-input" v-if="editing" :value="detail?.jadwalId" disabled />
      <select
        class="simbg-input"
        v-else
        v-model="form.jadwalId"
        :disabled="!!jadwalDariDetail"
        required
        @change="pilihJadwal"
      >
        <option value="">Pilih jadwal draf</option>
        <option v-for="j in schedules" :key="j.id" :value="j.id">
          {{ j.id }} · {{ j.namaDapur || j.dapurId }} · {{ j.tanggalDistribusi }} · sisa
          {{ j.sisaPorsi ?? j.totalPorsiTersedia - j.totalPorsiDialokasikan }} porsi
        </option>
      </select>
    </label>
    <label class="simbg-field">
      Sekolah
      <input class="simbg-input" v-if="editing" :value="detail?.namaSekolah || detail?.sekolahId" disabled />
      <select
        class="simbg-input"
        v-else
        v-model="form.sekolahId"
        :disabled="!form.jadwalId"
        required
        @change="pilihSekolah"
      >
        <option value="">Pilih sekolah aktif</option>
        <option v-for="s in eligibleSchools" :key="s.id" :value="s.id">
          {{ s.namaSekolah }} · kebutuhan {{ s.kebutuhanPorsiHarian }}
        </option>
      </select>
    </label>
    <label class="simbg-field">
      Jumlah porsi dikirim
      <input class="simbg-input" v-model.number="form.jumlahPorsiDikirim" type="number" min="1" required />
    </label>
    <div class="flex gap-2 sm:col-span-2">
      <button class="simbg-button" :disabled="loading || !form.jadwalId">Simpan alokasi</button>
      <button
        type="button"
        class="simbg-button"
        data-variant="secondary"
        @click="
          router.push(jadwalDariDetail ? `/mbg3/jadwal/${jadwalDariDetail}` : backTo || '/mbg3/pengiriman')
        "
      >
        Batal
      </button>
    </div>
  </form>
  <section v-else-if="detailPage" class="simbg-card p-4 sm:p-6">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold text-simbg-primary">{{ detail?.id }}</h2>
      <StatusBadge :status="detail?.status" />
    </div>
    <div class="mt-5 grid gap-4 lg:grid-cols-3">
      <section class="space-y-1 rounded-lg bg-simbg-canvas p-4 text-sm">
        <h3 class="mb-3 font-semibold">Alokasi</h3>
        <p>Jadwal: {{ detail?.jadwalId || detail?.jadwal?.id }}</p>
        <p>Tanggal: {{ detail?.tanggalDistribusi || detail?.jadwal?.tanggalDistribusi }}</p>
        <p>Dapur: {{ detail?.namaDapur || detail?.dapur?.namaDapur || detail?.dapurId }}</p>
        <p>Sekolah: {{ detail?.namaSekolah || detail?.sekolah?.namaSekolah || detail?.sekolahId }}</p>
        <p>Kebutuhan: {{ detail?.kebutuhanPorsi }}</p>
        <p>Jumlah dikirim: {{ detail?.jumlahPorsiDikirim }}</p>
        <p v-if="detail?.menuSiklusId">Menu siklus: {{ detail.menuSiklusId }}</p>
        <p v-if="detail?.sekolahNonaktif" class="mt-2 font-medium text-amber-800">Sekolah nonaktif</p>
      </section>
      <section class="space-y-1 rounded-lg bg-simbg-canvas p-4 text-sm">
        <h3 class="mb-3 font-semibold">Keberangkatan</h3>
        <p>Kurir: {{ detail?.namaKurir || detail?.kurir?.nama || '—' }}</p>
        <p>Waktu berangkat: {{ detail?.waktuBerangkat || '—' }}</p>
        <p>Batas waktu tiba: {{ detail?.batasWaktuTiba || '—' }}</p>
        <p v-if="suratJalanTersedia">
          Kode konfirmasi:
          <code class="font-bold tracking-widest">{{ detail?.kodeKonfirmasi || '—' }}</code>
        </p>
      </section>
      <section class="space-y-1 rounded-lg bg-simbg-canvas p-4 text-sm">
        <h3 class="mb-3 font-semibold">Penerimaan</h3>
        <p>Waktu diterima: {{ detail?.waktuDiterima || '—' }}</p>
        <p>
          Lama perjalanan:
          {{ detail?.lamaPerjalananMenit != null ? detail.lamaPerjalananMenit + ' menit' : '—' }}
        </p>
        <p>Jumlah diterima: {{ detail?.jumlahPorsiDiterima ?? '—' }}</p>
        <p>Porsi terbuang: {{ detail?.porsiTerbuang ?? '—' }}</p>
        <p>Kondisi: {{ detail?.kondisiPenerimaan || '—' }}</p>
        <p>Penerima: {{ detail?.namaPenerimaSekolah || '—' }}</p>
        <p>Catatan: {{ detail?.catatanPenerimaan || '—' }}</p>
      </section>
    </div>
    <section class="mt-6">
      <h3 class="mb-3 font-semibold">Riwayat status</h3>
      <ol class="border-l-2 border-simbg-border pl-5">
        <li
          v-for="(h, i) in [
            ...(detail?.riwayatStatusPengiriman || detail?.riwayatStatus || detail?.riwayat || []),
          ].sort((a, b) => String(a.tanggalPerubahan).localeCompare(String(b.tanggalPerubahan)))"
          :key="h.id || i"
          class="relative mb-4"
        >
          <span class="absolute -left-[25px] top-1 h-3 w-3 rounded-full bg-simbg-primary"></span>
          <p class="text-xs text-simbg-muted">{{ h.tanggalPerubahan }}</p>
          <p class="text-sm font-semibold">
            {{ h.statusBaru }}
            <span v-if="h.statusSebelumnya" class="font-normal text-simbg-muted">
              (dari {{ h.statusSebelumnya }})
            </span>
          </p>
          <p v-if="h.namaPelaku || h.dilakukanOleh" class="text-sm text-simbg-muted">
            {{ h.namaPelaku || h.dilakukanOleh }}
            <span v-if="h.namaPelaku && h.dilakukanOleh && h.namaPelaku !== h.dilakukanOleh">
              ({{ h.dilakukanOleh }})
            </span>
          </p>
          <p v-if="h.keterangan" class="text-sm text-simbg-muted">{{ h.keterangan }}</p>
        </li>
        <li
          v-if="!(detail?.riwayatStatusPengiriman || detail?.riwayatStatus || detail?.riwayat || []).length"
          class="text-sm text-simbg-muted"
        >
          Belum ada riwayat.
        </li>
      </ol>
    </section>
    <div class="mt-5 flex flex-wrap gap-2">
      <RouterLink
        v-if="operator && detail?.status === 'Dalam Perjalanan'"
        :to="{ path: '/mbg3/konfirmasi', query: { id: detail.id } }"
        class="simbg-button"
      >
        Konfirmasi Penerimaan
      </RouterLink>
      <RouterLink
        v-if="canCancel"
        :to="'/mbg3/pengiriman/' + detail.id + '/update'"
        class="simbg-button"
        data-variant="secondary"
      >
        Ubah Alokasi
      </RouterLink>
      <RouterLink v-if="canDispatch" :to="`/mbg3/pengiriman/${detail.id}/berangkat`" class="simbg-button">
        Berangkatkan
      </RouterLink>
      <RouterLink
        v-if="petugas && detail?.status === 'Dalam Perjalanan'"
        :to="`/mbg3/pengiriman/${detail.id}/gagal`"
        class="simbg-button"
        data-variant="danger"
      >
        Tandai Gagal
      </RouterLink>
      <button v-if="canCancel" class="simbg-button" data-variant="danger" @click="cancelOpen = true">
        Batalkan Alokasi
      </button>
      <button v-if="suratJalanTersedia" class="simbg-button" data-variant="secondary" @click="downloadLetter">
        Unduh Surat Jalan
      </button>
    </div>
    <RouterLink to="/mbg3/pengiriman" class="simbg-button mt-5" data-variant="secondary">Kembali</RouterLink>
  </section>
  <section v-else-if="queue" class="simbg-card">
    <div v-if="loading" class="p-12 text-center text-simbg-muted" role="status">Memuat antrian…</div>
    <div v-else-if="queueFailed" class="p-12 text-center text-rose-700">
      Antrian tidak dapat dimuat.
      <button class="underline" @click="load">Coba lagi</button>
    </div>
    <div v-else-if="!queueRows.length" class="p-12 text-center text-simbg-muted">
      Semua pengiriman sudah dikonfirmasi.
    </div>
    <div v-else class="simbg-table-wrap">
      <table class="simbg-table">
        <thead>
          <tr>
            <th
              v-for="h in [
                'No.',
                'ID',
                'Sekolah',
                'Dapur',
                'Kurir',
                'Waktu berangkat',
                'Batas tiba',
                'Sisa waktu',
                'Aksi',
              ]"
              :key="h"
            >
              {{ h }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, index) in queueRows" :key="r.id" :class="queueRowClass(r)">
            <td>{{ index + 1 }}</td>
            <td class="font-semibold text-simbg-text">{{ r.id }}</td>
            <td>
              {{ r.namaSekolah || r.sekolah?.namaSekolah || r.sekolah || r.sekolahId }}
            </td>
            <td>{{ r.namaDapur || r.dapur?.namaDapur || r.dapur || '—' }}</td>
            <td>{{ r.namaKurir || r.kurir?.nama || r.kurir || '—' }}</td>
            <td class="tabular-nums">{{ formatWaktu(r.waktuBerangkat) }}</td>
            <td class="tabular-nums">{{ formatWaktu(r.batasWaktuTiba) }}</td>
            <td>{{ remainingLabel(r) }}</td>
            <td class="space-y-1">
              <RouterLink class="simbg-button" data-variant="secondary" :to="'/mbg3/pengiriman/' + r.id">
                Detail
              </RouterLink>
              <RouterLink
                v-if="petugas && millisecondsLeft(r) < 0"
                class="block whitespace-nowrap font-semibold text-rose-700"
                :to="'/mbg3/pengiriman/' + r.id + '/gagal'"
              >
                Tandai Gagal
              </RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
  <section v-else class="simbg-card">
    <div class="simbg-card-header grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <input
        v-model="q"
        type="search"
        aria-label="Cari ID atau nama sekolah"
        class="simbg-input"
        placeholder="Cari ID atau nama sekolah"
      />
      <select v-if="!operator" v-model="statusFilter" aria-label="Status pengiriman" class="simbg-input">
        <option value="">Semua status</option>
        <option
          v-for="status in [
            'Dijadwalkan',
            'Dalam Perjalanan',
            'Diterima',
            'Diterima Sebagian',
            'Ditolak',
            'Gagal',
            'Kedaluwarsa',
            'Dibatalkan',
          ]"
          :key="status"
        >
          {{ status }}
        </option>
      </select>
      <select v-if="!operator" v-model="dapurFilter" aria-label="Dapur" class="simbg-input">
        <option value="">Semua dapur</option>
        <option v-for="[id, nama] in dapurPilihan" :key="id" :value="id">{{ nama }}</option>
      </select>
      <div v-if="!operator" class="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3">
        <RouterLink to="/mbg3/pengiriman/antrian-konfirmasi" class="simbg-button" data-variant="secondary">
          Antrian Konfirmasi
          <span class="simbg-badge" data-tone="info">{{ jumlahDalamPerjalanan }}</span>
        </RouterLink>
        <RouterLink
          v-if="lihatStatistik"
          to="/mbg3/pengiriman/statistik"
          class="simbg-button"
          data-variant="secondary"
        >
          Statistik
        </RouterLink>
      </div>
    </div>
    <div>
      <div v-if="operator" class="simbg-card-header flex gap-2" role="group" aria-label="Status pengiriman">
        <button
          type="button"
          class="simbg-button"
          :data-variant="tab === 'menunggu' ? undefined : 'secondary'"
          :aria-pressed="tab === 'menunggu'"
          @click="tab = 'menunggu'"
        >
          Menunggu
        </button>
        <button
          type="button"
          class="simbg-button"
          :data-variant="tab === 'riwayat' ? undefined : 'secondary'"
          :aria-pressed="tab === 'riwayat'"
          @click="tab = 'riwayat'"
        >
          Riwayat
        </button>
      </div>
      <TabelDataTables
        v-slot="{ enhanced }"
        :rows="rows"
        :visible-ids="visibleRowIds"
        :revision="operator ? Math.floor(now / 60000) : 0"
        empty-text="Belum ada data pengiriman."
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
                  'Sekolah',
                  'Porsi dikirim',
                  'Porsi diterima',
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
            <tr v-for="(r, index) in enhanced ? rows : filtered" :key="r.id" :data-row-id="r.id">
              <td>{{ index + 1 }}</td>
              <td class="font-semibold text-simbg-text">{{ r.id }}</td>
              <td>{{ r.tanggalDistribusi }}</td>
              <td>{{ r.namaDapur || r.dapurId }}</td>
              <td>
                {{ r.namaSekolah || r.sekolah?.namaSekolah || r.sekolah || r.sekolahId }}
              </td>
              <td>{{ r.jumlahPorsiDikirim }}</td>
              <td>
                {{
                  ['Diterima', 'Diterima Sebagian', 'Ditolak', 'Kedaluwarsa', 'Gagal'].includes(r.status)
                    ? (r.jumlahPorsiDiterima ?? '')
                    : ''
                }}
              </td>
              <td><StatusBadge :status="r.status" /></td>
              <td>
                <RouterLink
                  class="simbg-button" data-variant="secondary"
                  :to="`/mbg3/pengiriman/${r.id}`"
                  :data-detail="`/mbg3/pengiriman/${r.id}`"
                >
                  Detail
                </RouterLink>
                <p v-if="operator && r.status === 'Dalam Perjalanan'" class="mt-1 text-xs text-simbg-muted">
                  {{ remainingLabel(r) }}
                </p>
              </td>
            </tr>
            <tr v-if="!filtered.length">
              <td colspan="9" class="simbg-table-empty">Belum ada data pengiriman.</td>
            </tr>
          </tbody>
        </table>
      </TabelDataTables>
    </div>
  </section>
  <div
    v-if="cancelOpen"
    class="simbg-scroll fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-simbg-primary/50 p-4"
    data-scroll-theme="dark"
  >
    <div
      class="simbg-card w-full max-w-lg p-4 shadow-lg sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="batalkan-alokasi"
    >
      <h2 id="batalkan-alokasi" class="text-lg font-semibold text-simbg-primary">Batalkan alokasi?</h2>
      <p class="mt-3 text-sm">
        {{ detail?.jumlahPorsiDikirim }} porsi akan dikembalikan ke sisa jadwal
        {{ detail?.jadwalId || detail?.jadwal?.id }}.
      </p>
      <div class="mt-5 flex flex-wrap justify-end gap-2 border-t border-simbg-border pt-4">
        <button class="simbg-button" data-variant="secondary" @click="cancelOpen = false">Batal</button>
        <button class="simbg-button" data-variant="danger" :disabled="loading" @click="cancelAllocation">
          Ya, Batalkan Alokasi
        </button>
      </div>
    </div>
  </div>
</template>

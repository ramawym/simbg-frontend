<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { referensiService, sekolahService, type PenugasanSekolah } from '../services/api'
import PageHeader from '../components/PageHeader.vue'
import StatusBadge from '../components/StatusBadge.vue'
import FeedbackToast from '../components/FeedbackToast.vue'
import { akunSesi, rolesLaporan } from '../services/session'
import { useAutoDismiss } from '../composables/useAutoDismiss'
const route = useRoute(),
  router = useRouter(),
  records = ref<any[]>([]),
  kitchens = ref<any[]>([]),
  detail = ref<any>(),
  loading = ref(false),
  error = ref(''),
  success = ref(''),
  query = ref(''),
  status = ref(''),
  jenjangFilter = ref(''),
  dapurFilter = ref(''),
  terakhirSinkronAt = ref(''),
  penugasan = ref<PenugasanSekolah | ''>('')
let permintaanDaftar = 0
const operator = computed(() => akunSesi.value?.role === 'OPERATOR_SEKOLAH')
const admin = computed(() => akunSesi.value?.role === 'ADMIN')
const bisaUbah = computed(() => rolesLaporan.some((role) => role === akunSesi.value?.role))
useAutoDismiss(error, success)
const editing = computed(() => Boolean(route.params.id) && route.path.endsWith('/update')),
  viewing = computed(() => Boolean(route.params.id) && !editing.value)
const backTo = computed(() => viewing.value ? '/mbg3/sekolah' : editing.value ? '/mbg3/sekolah/' + route.params.id : undefined)
const form = ref<any>({})
const penerimaAktif = computed<number | null>(() =>
  detail.value?.penerimaAktifTersedia ? detail.value.penerimaAktifMbg2 ?? null : null,
)
const kekuranganForm = computed(() => {
  const porsi = form.value.kebutuhanPorsiHarian
  if (penerimaAktif.value === null || typeof porsi !== 'number') return 0
  return Math.max(0, penerimaAktif.value - porsi)
})
const fieldLabels: Record<string, string> = {
  id: 'ID Sekolah',
  npsn: 'NPSN',
  namaSekolah: 'Nama sekolah',
  jenjang: 'Jenjang',
  alamat: 'Alamat',
  dapurId: 'Dapur',
  kebutuhanPorsiHarian: 'Kebutuhan porsi harian',
  namaKontak: 'Nama kontak',
  teleponKontak: 'Telepon kontak',
  createdAt: 'Dibuat',
  updatedAt: 'Diperbarui',
}
function displayField(key: string) {
  const value = detail.value?.[key]
  if (key === 'dapurId')
    return detail.value?.namaDapur || detail.value?.dapur?.namaDapur || value || '—'
  if (['createdAt', 'updatedAt'].includes(key) && value) {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString('id-ID')
  }
  return value ?? '—'
}
const list = computed(() =>
  records.value.filter(
    (x) =>
      JSON.stringify(x).toLowerCase().includes(query.value.toLowerCase()) &&
      (!status.value || x.status === status.value) &&
      (!jenjangFilter.value || x.jenjang === jenjangFilter.value) &&
      (!dapurFilter.value || x.dapurId === dapurFilter.value),
  ),
)
async function load() {
  loading.value = true
  error.value = ''
  try {
    kitchens.value = operator.value ? [] : await referensiService.dapur()
    if (viewing.value || editing.value) {
      detail.value = await sekolahService.detail(String(route.params.id))
      if (editing.value)
        form.value = { ...detail.value, dapurId: detail.value.dapurId || detail.value.dapur?.id }
    } else await muatDaftar()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat data sekolah.'
  } finally {
    loading.value = false
  }
}
watch(() => route.fullPath, load, { immediate: true })

async function muatDaftar() {
  const permintaan = ++permintaanDaftar
  error.value = ''
  try {
    const data = await sekolahService.list(penugasan.value || undefined)
    if (permintaan === permintaanDaftar) records.value = data
  } catch (e) {
    if (permintaan === permintaanDaftar) {
      records.value = []
      error.value = e instanceof Error ? e.message : 'Gagal memuat daftar sekolah.'
    }
  }
}

watch(penugasan, () => {
  if (!route.params.id) void muatDaftar()
})

function gunakanRekap() {
  if (penerimaAktif.value !== null && penerimaAktif.value > 0) {
    form.value.kebutuhanPorsiHarian = penerimaAktif.value
  }
}
async function save() {
  try {
    loading.value = true
    const { dapurId, kebutuhanPorsiHarian, namaKontak, teleponKontak } = form.value
    await sekolahService.update({ id: route.params.id, dapurId, kebutuhanPorsiHarian, namaKontak, teleponKontak })
    success.value = 'Konfigurasi distribusi berhasil diperbarui.'
    await router.push('/mbg3/sekolah/' + route.params.id)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menyimpan sekolah.'
  } finally {
    loading.value = false
  }
}
async function sinkron() {
  loading.value = true
  error.value = ''
  try {
    const hasil = await sekolahService.sinkron()
    terakhirSinkronAt.value = hasil.waktuSinkron
    await load()
    success.value = hasil.jumlahDitambahkan + ' sekolah ditambah, ' + hasil.jumlahDiperbarui + ' sekolah diperbarui.'
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Sinkronisasi sekolah gagal.'
  } finally {
    loading.value = false
  }
}
</script>
<template>
  <PageHeader
    :title="
      viewing ? detail?.namaSekolah || 'Detail Sekolah' : editing ? 'Konfigurasi Sekolah' : 'Daftar Sekolah'
    "
    subtitle="Kelola sekolah mitra penerima distribusi porsi."
    :back-to="backTo"
    :action-label="admin && !editing && !viewing ? 'Sinkron dari MBG2' : ''"
    @action="sinkron"
  />
  <p v-if="terakhirSinkronAt && !editing && !viewing" class="mb-3 text-sm text-simbg-muted">
    Terakhir disinkronkan {{ new Date(terakhirSinkronAt).toLocaleString('id-ID') }}
  </p>
  <FeedbackToast :success="success" @dismiss-success="success = ''" />
  <div v-if="error" class="simbg-alert mb-4" data-tone="danger" role="alert">
    {{ error }}
  </div>
  <div v-if="loading" class="simbg-card p-8 text-center text-sm text-simbg-muted" role="status">
    Memuat data…
  </div>
  <section v-else-if="editing" class="simbg-card p-4 sm:p-6">
    <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="save">
      <label class="simbg-field">
        Dapur
        <select class="simbg-input" v-model="form.dapurId" required>
          <option value="">Pilih dapur</option>
          <option v-for="d in kitchens" :key="d.id" :value="d.id">
            {{ d.namaDapur }} · {{ d.id }} · {{ d.kapasitasProduksiHarian }} porsi/hari
          </option>
        </select>
      </label>
      <dl class="grid gap-3 rounded-lg bg-simbg-canvas p-4 sm:col-span-2 sm:grid-cols-2">
        <div v-for="key in ['npsn', 'namaSekolah', 'jenjang', 'alamat']" :key="key">
          <dt class="text-xs text-simbg-muted">{{ fieldLabels[key] }}</dt>
          <dd class="font-medium">{{ displayField(key) }}</dd>
        </div>
      </dl>
      <label class="simbg-field">
        Kebutuhan porsi harian
        <input
          class="simbg-input"
          v-model.number="form.kebutuhanPorsiHarian"
          type="number"
          min="1"
          required
        />
      </label>
      <div class="rounded-lg bg-simbg-canvas p-3 text-sm sm:col-span-2" aria-live="polite">
        <p v-if="penerimaAktif === null">
          Rekap penerima aktif dari MBG2 tidak tersedia. Isi kebutuhan porsi secara manual.
        </p>
        <template v-else>
          <p>
            Penerima aktif menurut MBG2
            <strong>{{ penerimaAktif }}</strong>
          </p>
          <p v-if="kekuranganForm > 0" class="mt-1 font-medium text-amber-800">
            Kebutuhan harian kurang {{ kekuranganForm }} porsi dari jumlah penerima aktif.
          </p>
          <button
            v-if="penerimaAktif > 0"
            type="button"
            class="simbg-button mt-2"
            data-variant="secondary"
            @click="gunakanRekap"
          >
            Gunakan sebagai kebutuhan porsi
          </button>
        </template>
      </div>
      <label class="simbg-field">
        Nama kontak
        <input class="simbg-input" v-model="form.namaKontak" required />
      </label>
      <label class="simbg-field">
        Telepon kontak
        <input class="simbg-input" v-model="form.teleponKontak" required />
      </label>
      <div class="flex gap-3 sm:col-span-2">
        <button class="simbg-button" :disabled="loading">Simpan</button>
        <button
          type="button"
          class="simbg-button"
          data-variant="secondary"
          @click="router.push('/mbg3/sekolah/' + route.params.id)"
        >
          Batal
        </button>
      </div>
    </form>
  </section>
  <section v-else-if="viewing" class="simbg-card p-4 sm:p-6">
    <div class="flex flex-wrap justify-between gap-3">
      <StatusBadge :status="detail?.status" />
      <div v-if="bisaUbah && detail?.status === 'Aktif'" class="flex gap-2">
        <button
          class="simbg-button"
          data-variant="secondary"
          @click="router.push(`/mbg3/sekolah/${detail.id}/update`)"
        >
          Ubah Sekolah
        </button>
      </div>
    </div>
    <div v-if="!operator" class="mt-3 text-sm">
      <p v-if="penerimaAktif === null">Rekap penerima aktif dari MBG2 tidak tersedia.</p>
      <template v-else>
        <p>
          Penerima aktif menurut MBG2
          <strong>{{ penerimaAktif }}</strong>
        </p>
        <p v-if="detail?.peringatan" class="mt-1 font-medium text-amber-800">
          Kebutuhan harian kurang {{ Math.abs(detail.selisihKebutuhan) }} porsi dari jumlah penerima aktif.
        </p>
      </template>
    </div>
    <dl class="mt-5 grid gap-4 sm:grid-cols-2">
      <div
        v-for="k in [
          'id',
          'npsn',
          'namaSekolah',
          'jenjang',
          'alamat',
          'dapurId',
          'kebutuhanPorsiHarian',
          'namaKontak',
          'teleponKontak',
          'createdAt',
          'updatedAt',
        ]"
        :key="k"
        class="rounded-lg bg-simbg-canvas p-3"
      >
        <dt class="text-xs text-simbg-muted">{{ fieldLabels[k] || k }}</dt>
        <dd class="mt-1 font-medium">{{ displayField(k) }}</dd>
      </div>
    </dl>
    <section class="mt-7">
      <h2 class="mb-3 font-semibold">Riwayat pengiriman</h2>
      <div class="simbg-card simbg-table-wrap">
        <table class="simbg-table">
          <thead>
            <tr>
              <th>Tanggal distribusi</th>
              <th>Jumlah dikirim</th>
              <th>Jumlah diterima</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(item, i) in detail?.riwayatPengiriman || detail?.pengiriman || []"
              :key="item.id || i"
            >
              <td>
                {{ item.tanggalDistribusi || item.jadwal?.tanggalDistribusi || '—' }}
              </td>
              <td>{{ item.jumlahPorsiDikirim ?? '—' }}</td>
              <td>{{ item.jumlahPorsiDiterima ?? '—' }}</td>
              <td><StatusBadge :status="item.status" /></td>
            </tr>
            <tr v-if="!(detail?.riwayatPengiriman || detail?.pengiriman || []).length">
              <td colspan="4" class="simbg-table-empty">Belum ada pengiriman.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <RouterLink to="/mbg3/sekolah" class="simbg-button mt-4" data-variant="secondary">Kembali</RouterLink>
  </section>
  <section v-else class="simbg-card">
    <div class="simbg-card-header grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <input
        v-model="query"
        type="search"
        aria-label="Cari nama sekolah atau NPSN"
        class="simbg-input"
        placeholder="Cari nama sekolah atau NPSN"
      />
      <select v-model="status" aria-label="Status sekolah" class="simbg-input">
        <option value="">Semua status</option>
        <option>Aktif</option>
        <option>Nonaktif</option>
      </select>
      <select v-model="jenjangFilter" aria-label="Jenjang" class="simbg-input">
        <option value="">Semua jenjang</option>
        <option>SD</option>
        <option>SMP</option>
        <option>SMA/SMK</option>
      </select>
      <select v-if="!operator" v-model="dapurFilter" aria-label="Dapur" class="simbg-input">
        <option value="">Semua dapur</option>
        <option v-for="d in kitchens" :key="d.id" :value="d.id">{{ d.namaDapur }}</option>
      </select>
      <select v-model="penugasan" aria-label="Penugasan sekolah" class="simbg-input">
        <option value="">Semua penugasan</option>
        <option value="SUDAH_DITUGASKAN">Sudah ditugaskan</option>
        <option value="BELUM_DITUGASKAN">Belum ditugaskan</option>
      </select>
    </div>
    <div class="simbg-table-wrap">
      <table class="simbg-table">
        <thead>
          <tr>
            <th
              v-for="h in [
                'ID',
                'NPSN',
                'Nama sekolah',
                'Jenjang',
                'Dapur',
                'Kebutuhan porsi',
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
          <tr v-for="r in list" :key="r.id">
            <td class="font-semibold text-simbg-text">{{ r.id }}</td>
            <td>{{ r.npsn }}</td>
            <td class="font-medium text-simbg-text">{{ r.namaSekolah }}</td>
            <td>{{ r.jenjang }}</td>
            <td>{{ r.namaDapur || r.dapurId || 'Belum ditugaskan' }}</td>
            <td>{{ r.kebutuhanPorsiHarian }}</td>
            <td><StatusBadge :status="r.status" /></td>
            <td>
              <RouterLink class="font-semibold text-simbg-primary" :to="`/mbg3/sekolah/${r.id}`">
                Detail
              </RouterLink>
            </td>
          </tr>
          <tr v-if="!list.length">
            <td colspan="8" class="simbg-table-empty">Belum ada data sekolah.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

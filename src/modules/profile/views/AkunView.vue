<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AppIcon from '../../../shared/AppIcon.vue'
import { ApiError } from '../../../shared/apiClient'
import { labelRole, type DialogAkun } from '../akun'
import AkunDialog from '../components/AkunDialog.vue'
import ProfileToast from '../components/ProfileToast.vue'
import { daftarAkun, detailAkun, type AkunTerdaftar } from '../services/profile'

const route = useRoute()
const idAkun = computed(() => typeof route.params.id === 'string' ? route.params.id : undefined)
const akun = ref<AkunTerdaftar[]>([])
const detail = ref<AkunTerdaftar>()
const cari = ref('')
const filterRole = ref('')
const dialog = ref<DialogAkun>()
const loading = ref(true)
const error = ref('')
const tidakDitemukan = ref(false)
const feedback = ref('')
let permintaan = 0

const daftar = computed(() => akun.value.filter(({ status }) => status === 'AKTIF'))

const tanggal = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta',
})

function formatTanggal(waktu: string) {
  const value = new Date(waktu)
  return Number.isNaN(value.getTime()) ? waktu : `${tanggal.format(value)} WIB`
}

function bisaKelola(item: AkunTerdaftar) {
  return item.role !== 'ADMIN' && item.status === 'AKTIF'
}

async function muat() {
  const revisi = ++permintaan
  const id = idAkun.value
  loading.value = true
  error.value = ''
  tidakDitemukan.value = false
  detail.value = undefined
  try {
    if (id) {
      const data = await detailAkun(id)
      if (revisi === permintaan) detail.value = data
    } else {
      const data = await daftarAkun(filterRole.value, cari.value)
      if (revisi === permintaan) akun.value = data
    }
  } catch (cause) {
    if (revisi !== permintaan) return
    tidakDitemukan.value = cause instanceof ApiError && cause.status === 404
    error.value = cause instanceof Error ? cause.message : 'Data akun gagal dimuat.'
  } finally {
    if (revisi === permintaan) loading.value = false
  }
}

watch([idAkun, cari, filterRole], ([id], sebelumnya, bersihkan) => {
  if (!sebelumnya?.length || id !== sebelumnya[0]) {
    dialog.value = undefined
    feedback.value = ''
    void muat()
    return
  }
  if (id) return
  ++permintaan
  loading.value = true
  error.value = ''
  const timer = window.setTimeout(muat, 250)
  bersihkan(() => window.clearTimeout(timer))
}, { immediate: true })

function simpan(item: AkunTerdaftar) {
  feedback.value = dialog.value?.jenis === 'tambah' ? 'Akun berhasil dibuat.' : 'Akun berhasil diubah.'
  dialog.value = undefined
  if (detail.value?.id === item.id) detail.value = item
  else if (!idAkun.value) void muat()
}

function nonaktif(id: string) {
  dialog.value = undefined
  feedback.value = 'Akun berhasil dinonaktifkan.'
  akun.value = akun.value.filter((item) => item.id !== id)
  if (detail.value?.id === id) void muat()
}
</script>

<template>
  <section class="space-y-6">
    <header class="flex flex-wrap items-end justify-between gap-4 border-b border-simbg-border pb-4">
      <div>
        <RouterLink v-if="idAkun" :to="{ name: 'profile-akun' }" class="simbg-button mb-3" data-variant="secondary">
          <AppIcon name="i-lucide-arrow-right" class="size-4 rotate-180" /> Kelola Akun
        </RouterLink>
        <h1 class="text-simbg-primary">{{ idAkun ? 'Detail Akun' : 'Kelola Akun' }}</h1>
      </div>
      <button v-if="!idAkun" type="button" class="simbg-button" :disabled="loading || !!error" @click="dialog = { jenis: 'tambah' }">
        Tambah Akun
      </button>
      <div v-else-if="detail && bisaKelola(detail)" class="flex flex-wrap gap-2">
        <button type="button" class="simbg-button" data-variant="secondary" @click="dialog = { jenis: 'ubah', akun: detail }">Ubah Akun</button>
        <button type="button" class="simbg-button" data-variant="danger" @click="dialog = { jenis: 'nonaktif', akun: detail }">Nonaktifkan</button>
      </div>
    </header>

    <p v-if="idAkun && loading" class="simbg-card p-8 text-center text-sm text-simbg-muted" role="status">Memuat data akun…</p>
    <div v-else-if="idAkun && error" class="simbg-alert flex flex-wrap items-center justify-between gap-3" data-tone="danger" role="alert">
      <p>{{ error }}</p>
      <button v-if="!tidakDitemukan" type="button" class="simbg-button" data-variant="secondary" @click="muat">Coba Lagi</button>
    </div>
    <section v-else-if="detail" class="simbg-card max-w-3xl" aria-labelledby="nama-akun">
      <div class="simbg-card-header flex flex-wrap items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-3">
          <span class="grid size-11 shrink-0 place-items-center rounded-lg bg-bgn-sky/50 text-simbg-primary">
            <AppIcon name="i-lucide-circle-user-round" class="size-6" />
          </span>
          <div class="min-w-0 wrap-anywhere">
            <h2 id="nama-akun" class="text-lg font-semibold text-simbg-primary">{{ detail.nama }}</h2>
            <p class="text-sm text-simbg-muted">{{ detail.username }}</p>
          </div>
        </div>
        <span class="simbg-badge" :data-tone="detail.status === 'AKTIF' ? 'success' : undefined">
          {{ detail.status === 'AKTIF' ? 'Aktif' : 'Nonaktif' }}
        </span>
      </div>
      <dl class="grid gap-4 p-4 sm:grid-cols-2 sm:px-6">
        <div><dt class="text-sm text-simbg-muted">ID Akun</dt><dd class="mt-1 font-medium">{{ detail.id }}</dd></div>
        <div><dt class="text-sm text-simbg-muted">Role</dt><dd class="mt-1 font-medium">{{ detail.roleLabel }}</dd></div>
        <div v-if="detail.email"><dt class="text-sm text-simbg-muted">Email</dt><dd class="mt-1 font-medium wrap-anywhere">{{ detail.email }}</dd></div>
        <div v-if="detail.telepon"><dt class="text-sm text-simbg-muted">Telepon</dt><dd class="mt-1 font-medium wrap-anywhere">{{ detail.telepon }}</dd></div>
        <div v-if="detail.dapurId"><dt class="text-sm text-simbg-muted">ID Dapur</dt><dd class="mt-1 font-medium">{{ detail.dapurId }}</dd></div>
        <div v-if="detail.createdAt"><dt class="text-sm text-simbg-muted">Dibuat</dt><dd class="mt-1 font-medium">{{ formatTanggal(detail.createdAt) }}</dd></div>
        <div v-if="detail.updatedAt"><dt class="text-sm text-simbg-muted">Terakhir Diubah</dt><dd class="mt-1 font-medium">{{ formatTanggal(detail.updatedAt) }}</dd></div>
      </dl>
    </section>

    <section v-else-if="!idAkun" class="simbg-card" aria-label="Daftar akun aktif">
      <div class="simbg-card-header grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,24rem)_minmax(10rem,14rem)]">
        <label class="simbg-field">Cari Akun
          <span class="relative">
            <AppIcon name="i-lucide-search" class="pointer-events-none absolute inset-s-2.5 top-1/2 size-4 -translate-y-1/2 text-simbg-muted" />
            <input v-model="cari" class="simbg-input ps-8" type="search" placeholder="Username atau nama" />
          </span>
        </label>
        <label class="simbg-field">Role
          <select v-model="filterRole" class="simbg-input">
            <option value="">Semua role</option>
            <option v-for="(label, role) in labelRole" :key="role" :value="role">{{ label }}</option>
          </select>
        </label>
      </div>
      <p v-if="loading" class="p-8 text-center text-sm text-simbg-muted" role="status">Memuat daftar akun…</p>
      <div v-else-if="error" class="p-4 sm:px-6">
        <div class="simbg-alert flex flex-wrap items-center justify-between gap-3" data-tone="danger" role="alert">
          <p>{{ error }}</p>
          <button type="button" class="simbg-button" data-variant="secondary" @click="muat">Coba Lagi</button>
        </div>
      </div>
      <div v-else class="simbg-table-wrap">
        <table class="simbg-table" aria-label="Daftar akun aktif">
          <thead>
            <tr>
              <th scope="col">Nama</th><th scope="col">Username</th><th scope="col">Role</th><th scope="col">ID Dapur</th><th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in daftar" :key="item.id">
              <td class="font-medium text-simbg-text">{{ item.nama }}</td>
              <td>{{ item.username }}</td>
              <td><span class="simbg-badge" :data-tone="item.role === 'ADMIN' ? 'brand' : 'info'">{{ item.roleLabel }}</span></td>
              <td>{{ item.dapurId || '—' }}</td>
              <td>
                <div class="flex gap-2">
                  <RouterLink :to="{ name: 'profile-detail-akun', params: { id: item.id } }" class="simbg-button" data-variant="secondary">Detail</RouterLink>
                  <template v-if="bisaKelola(item)">
                    <button type="button" class="simbg-button" data-variant="secondary" @click="dialog = { jenis: 'ubah', akun: item }">Ubah</button>
                    <button type="button" class="simbg-button" data-variant="danger" @click="dialog = { jenis: 'nonaktif', akun: item }">Nonaktifkan</button>
                  </template>
                </div>
              </td>
            </tr>
            <tr v-if="!daftar.length">
              <td colspan="5" class="simbg-table-empty">{{ cari.trim() || filterRole ? 'Tidak ada akun yang cocok.' : 'Belum ada akun aktif.' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="!loading && !error" class="border-t border-simbg-border px-4 py-3 text-sm text-simbg-muted" aria-live="polite">{{ daftar.length }} akun</div>
    </section>

    <AkunDialog v-if="dialog" :aksi="dialog" @tutup="dialog = undefined" @simpan="simpan" @nonaktif="nonaktif" />
    <ProfileToast :pesan="feedback" tone="success" @tutup="feedback = ''" />
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppIcon from '../../../shared/AppIcon.vue'
import { akunSesi } from '../../../shared/session'
import ProfileToast from '../components/ProfileToast.vue'
import { muatProfil, ubahNama, ubahPassword } from '../services/profile'

const nama = ref(akunSesi.value?.nama || '')
const lama = ref('')
const baru = ref('')
const ulang = ref('')
const errorPassword = ref('')
const feedback = ref('')
const tone = ref<'success' | 'danger'>('success')
const errorMuat = ref('')
const memuat = ref(true)
const menyimpanNama = ref(false)
const menyimpanPassword = ref(false)

async function muat() {
  memuat.value = true
  errorMuat.value = ''
  try {
    nama.value = (await muatProfil()).nama
  } catch (cause) {
    errorMuat.value = cause instanceof Error ? cause.message : 'Profil tidak dapat dimuat.'
  } finally {
    memuat.value = false
  }
}

onMounted(muat)

async function simpanNama() {
  if (memuat.value || menyimpanNama.value) return
  feedback.value = ''
  if (!nama.value.trim()) {
    tone.value = 'danger'
    feedback.value = 'Nama wajib diisi.'
    return
  }
  menyimpanNama.value = true
  try {
    nama.value = (await ubahNama(nama.value.trim())).nama
    tone.value = 'success'
    feedback.value = 'Nama berhasil diubah.'
  } catch (cause) {
    tone.value = 'danger'
    feedback.value = cause instanceof Error ? cause.message : 'Nama gagal diubah.'
  } finally {
    menyimpanNama.value = false
  }
}

async function simpanPassword() {
  if (menyimpanPassword.value) return
  errorPassword.value = ''
  feedback.value = ''
  if (baru.value.length < 6) {
    errorPassword.value = 'Password baru minimal 6 karakter.'
    return
  }
  if (baru.value !== ulang.value) {
    errorPassword.value = 'Konfirmasi password harus sama dengan password baru.'
    return
  }
  menyimpanPassword.value = true
  try {
    await ubahPassword(lama.value, baru.value)
    lama.value = baru.value = ulang.value = ''
    tone.value = 'success'
    feedback.value = 'Password berhasil diubah.'
  } catch (cause) {
    errorPassword.value = cause instanceof Error ? cause.message : 'Password gagal diubah.'
  } finally {
    menyimpanPassword.value = false
  }
}
</script>

<template>
  <section class="space-y-6">
    <h1 class="border-b border-simbg-border pb-4 text-simbg-primary">Profil</h1>
    <div class="simbg-card flex border-s-4 border-bgn-gold flex-wrap items-center justify-between gap-4 p-4 sm:p-6" :aria-busy="memuat">
      <div class="flex min-w-0 items-center gap-3">
        <span class="grid size-12 shrink-0 place-items-center rounded-xl bg-bgn-sky/50 text-simbg-primary">
          <AppIcon name="i-lucide-circle-user-round" class="size-7" />
        </span>
        <div class="min-w-0 wrap-anywhere">
          <p class="text-lg font-semibold text-simbg-primary">{{ akunSesi?.nama }}</p>
          <p class="text-sm text-simbg-muted">{{ akunSesi?.username }}</p>
        </div>
      </div>
      <span v-if="akunSesi" class="simbg-badge" data-tone="info">{{ akunSesi.roleLabel }}</span>
    </div>
    <div v-if="errorMuat" class="simbg-alert flex flex-wrap items-center justify-between gap-3" data-tone="danger" role="alert">
      <span>{{ errorMuat }}</span>
      <button type="button" class="simbg-button" data-variant="secondary" :disabled="menyimpanNama" @click="muat">Coba Lagi</button>
    </div>
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <form class="simbg-card" @submit.prevent="simpanNama">
        <h2 class="simbg-card-header font-semibold text-simbg-primary">Ubah Nama</h2>
        <fieldset class="space-y-4 p-4 sm:px-6" :disabled="memuat || menyimpanNama">
          <label class="simbg-field">Nama<input v-model.trim="nama" class="simbg-input" autocomplete="name" maxlength="255" required /></label>
          <button class="simbg-button" type="submit">{{ menyimpanNama ? 'Menyimpan…' : 'Simpan Nama' }}</button>
        </fieldset>
      </form>
      <form class="simbg-card" @submit.prevent="simpanPassword">
        <h2 class="simbg-card-header font-semibold text-simbg-primary">Ubah Password</h2>
        <fieldset class="space-y-4 p-4 sm:px-6" :disabled="menyimpanPassword">
          <p v-if="errorPassword" role="alert" class="simbg-alert" data-tone="danger">{{ errorPassword }}</p>
          <label class="simbg-field">Password Lama<input v-model="lama" class="simbg-input" type="password" autocomplete="current-password" required /></label>
          <label class="simbg-field">Password Baru
            <input v-model="baru" class="simbg-input" type="password" minlength="6" autocomplete="new-password" required />
            <span class="simbg-field-message">Minimal 6 karakter.</span>
          </label>
          <label class="simbg-field">Konfirmasi Password<input v-model="ulang" class="simbg-input" type="password" minlength="6" autocomplete="new-password" required /></label>
          <button class="simbg-button" type="submit">{{ menyimpanPassword ? 'Menyimpan…' : 'Simpan Password' }}</button>
        </fieldset>
      </form>
    </div>
    <ProfileToast :pesan="feedback" :tone="tone" @tutup="feedback = ''" />
  </section>
</template>

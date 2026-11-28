<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { butuhDapur, labelRole, pilihanRole, type DialogAkun } from '../akun'
import { nonaktifkanAkun, tambahAkun, ubahAkun, type AkunTerdaftar } from '../services/profile'

const props = defineProps<{ aksi: DialogAkun }>()
const emit = defineEmits<{
  tutup: []
  simpan: [akun: AkunTerdaftar]
  nonaktif: [id: string]
}>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const akun = props.aksi.jenis === 'tambah' ? undefined : props.aksi.akun
const nama = ref(akun?.nama ?? '')
const username = ref('')
const password = ref('')
const role = ref<AkunTerdaftar['role'] | ''>(akun?.role ?? '')
const dapurId = ref('')
const email = ref('')
const telepon = ref('')
const error = ref('')
const sibuk = ref(false)
const perluDapur = computed(() => props.aksi.jenis === 'tambah' && butuhDapur(role.value))
const judul = { tambah: 'Tambah Akun', ubah: 'Ubah Akun', nonaktif: 'Nonaktifkan Akun' }[props.aksi.jenis]

onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())

function tutup() {
  if (!sibuk.value) emit('tutup')
}

async function simpan() {
  if (sibuk.value) return
  error.value = ''
  const aksi = props.aksi
  sibuk.value = true
  try {
    if (aksi.jenis === 'nonaktif') {
      await nonaktifkanAkun(aksi.akun.id)
      emit('nonaktif', aksi.akun.id)
      return
    }

    const pilihan = role.value
    if (!nama.value || !pilihan) {
      error.value = 'Nama dan role wajib diisi.'
      return
    }

    if (aksi.jenis === 'ubah') {
      emit('simpan', await ubahAkun(aksi.akun.id, { nama: nama.value, role: pilihan }))
      return
    }

    if (!username.value || password.value.length < 6 || (perluDapur.value && !dapurId.value)) {
      error.value = 'Isi username, password minimal 6 karakter, dan ID dapur jika diwajibkan.'
      return
    }

    emit('simpan', await tambahAkun({
      nama: nama.value,
      role: pilihan,
      username: username.value,
      password: password.value,
      ...(perluDapur.value ? { dapurId: dapurId.value } : {}),
      ...(email.value ? { email: email.value } : {}),
      ...(telepon.value ? { telepon: telepon.value } : {}),
    }))
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Permintaan tidak dapat diselesaikan.'
  } finally {
    sibuk.value = false
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="judul-dialog-akun"
    class="simbg-card simbg-scroll fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] overflow-y-auto text-simbg-text shadow-xl backdrop:bg-bgn-navy/50"
    @cancel.prevent="tutup"
  >
    <h2 id="judul-dialog-akun" class="simbg-card-header text-lg font-semibold text-simbg-primary">{{ judul }}</h2>
    <form class="space-y-4 p-4 sm:px-6" @submit.prevent="simpan">
      <p v-if="error" class="simbg-alert" data-tone="danger" role="alert">{{ error }}</p>
      <p v-if="aksi.jenis === 'nonaktif'" class="text-sm text-simbg-muted">
        <strong class="text-simbg-text">{{ aksi.akun.nama }}</strong> ({{ aksi.akun.username }}) tidak bisa masuk lagi setelah akunnya dinonaktifkan.
      </p>
      <fieldset v-else :disabled="sibuk" class="min-w-0 space-y-4">
        <label class="simbg-field">Nama
          <input v-model.trim="nama" class="simbg-input" autocomplete="off" maxlength="255" required autofocus />
        </label>
        <template v-if="aksi.jenis === 'tambah'">
          <label class="simbg-field">Username
            <input v-model.trim="username" class="simbg-input" autocomplete="off" maxlength="255" required />
          </label>
          <label class="simbg-field">Password
            <input v-model="password" class="simbg-input" type="password" autocomplete="new-password" minlength="6" required />
            <span class="simbg-field-message">Minimal 6 karakter.</span>
          </label>
        </template>
        <label class="simbg-field">Role
          <select v-model="role" class="simbg-input" required>
            <option value="" disabled>Pilih role</option>
            <option v-if="akun?.role === 'SISTEM'" value="SISTEM">{{ labelRole.SISTEM }}</option>
            <option
              v-for="opsi in pilihanRole"
              :key="opsi"
              :value="opsi"
              :disabled="aksi.jenis === 'ubah' && !akun?.dapurId && butuhDapur(opsi)"
            >{{ labelRole[opsi] }}</option>
          </select>
          <span v-if="aksi.jenis === 'ubah' && !akun?.dapurId" class="simbg-field-message">
            Role operasional dapur hanya tersedia untuk akun yang memiliki ID dapur.
          </span>
        </label>
        <label v-if="perluDapur" class="simbg-field">ID Dapur
          <input v-model.trim="dapurId" class="simbg-input" placeholder="Contoh DPR0001" maxlength="255" required />
        </label>
        <div v-if="aksi.jenis === 'tambah'" class="grid gap-4 sm:grid-cols-2">
          <label class="simbg-field">Email (opsional)
            <input v-model.trim="email" class="simbg-input" type="email" maxlength="255" />
          </label>
          <label class="simbg-field">Telepon (opsional)
            <input v-model.trim="telepon" class="simbg-input" type="tel" maxlength="255" />
          </label>
        </div>
      </fieldset>
      <div class="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" class="simbg-button" data-variant="secondary" :disabled="sibuk" @click="tutup">Batal</button>
        <button type="submit" class="simbg-button" :data-variant="aksi.jenis === 'nonaktif' ? 'danger' : undefined" :disabled="sibuk">
          {{ sibuk ? 'Memproses…' : aksi.jenis === 'nonaktif' ? 'Nonaktifkan' : 'Simpan Akun' }}
        </button>
      </div>
    </form>
  </dialog>
</template>

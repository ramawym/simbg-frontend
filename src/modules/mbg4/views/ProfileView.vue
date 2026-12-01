<template>
  <MainLayout breadcrumb="Profil Saya">
    <section class="page-heading"><div><h1 class="page-title">Profil Saya</h1><p class="page-description">Perbarui nama tampilan dan keamanan akun Anda.</p></div></section>
    <div v-if="error" class="alert-message">{{ error }}</div>
    <div v-if="success" class="success-message">{{ success }}</div>
    <div class="profile-grid">
      <section class="content-card form-card">
        <div class="card-heading"><h2 class="card-title">Informasi akun</h2><p class="card-subtitle">Username dan role dikelola administrator.</p></div>
        <form @submit.prevent="saveProfile"><div class="form-grid">
          <div class="form-field"><label class="field-label">Username</label><input class="field-control" :value="user?.username" disabled /></div>
          <div class="form-field"><label class="field-label">Role</label><input class="field-control" :value="user?.roleLabel" disabled /></div>
          <div class="form-field form-field-full"><label class="field-label">Nama</label><input v-model.trim="nama" class="field-control" required /></div>
        </div><div class="form-actions"><button class="button button-primary" :disabled="savingProfile">{{ savingProfile ? 'Menyimpan…' : 'Simpan Profil' }}</button></div></form>
      </section>
      <section class="content-card form-card">
        <div class="card-heading"><h2 class="card-title">Ubah password</h2><p class="card-subtitle">Gunakan minimal enam karakter dan password yang berbeda.</p></div>
        <form @submit.prevent="savePassword"><div class="form-grid">
          <div class="form-field form-field-full"><label class="field-label">Password lama</label><input v-model="passwordLama" class="field-control" type="password" required /></div>
          <div class="form-field form-field-full"><label class="field-label">Password baru</label><input v-model="passwordBaru" class="field-control" type="password" minlength="6" required /></div>
        </div><div class="form-actions"><button class="button button-primary" :disabled="savingPassword">{{ savingPassword ? 'Memperbarui…' : 'Ubah Password' }}</button></div></form>
      </section>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import MainLayout from '../layouts/MainLayout.vue'
import { authService, profilService, type AuthUser } from '../services/simbgService'
import { apiError } from '../services/api'

const user = ref<AuthUser | null>(authService.currentUser())
const nama = ref(user.value?.nama || '')
const passwordLama = ref(''); const passwordBaru = ref('')
const savingProfile = ref(false); const savingPassword = ref(false); const error = ref(''); const success = ref('')
const clearMessage = () => { error.value = ''; success.value = '' }
const saveProfile = async () => { clearMessage(); savingProfile.value = true; try {
  const updated = await profilService.updateNama<any>(nama.value)
  user.value = { ...user.value!, ...updated }; authService.updateCurrentUser(user.value!); success.value = 'Profil berhasil diperbarui.'
} catch (err) { error.value = apiError(err) } finally { savingProfile.value = false } }
const savePassword = async () => { clearMessage(); savingPassword.value = true; try {
  await profilService.updatePassword(passwordLama.value, passwordBaru.value); passwordLama.value = ''; passwordBaru.value = ''; success.value = 'Password berhasil diperbarui.'
} catch (err) { error.value = apiError(err) } finally { savingPassword.value = false } }
</script>

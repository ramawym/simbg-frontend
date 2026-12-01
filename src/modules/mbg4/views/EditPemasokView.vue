<template>
  <MainLayout breadcrumb="Ubah Pemasok">
    <section class="page-heading"><div><h1 class="page-title">Ubah Pemasok</h1><p class="page-description">Perbarui informasi pemasok tanpa menghapus histori pengadaan.</p></div></section>
    <div v-if="error" class="alert-message">{{ error }}</div>
    <section class="content-card form-card">
      <form @submit.prevent="submit">
        <div class="form-grid">
          <div class="form-field"><label class="field-label">Nama Pemasok *</label><input v-model="form.nama" class="field-control" required /></div>
          <div class="form-field"><label class="field-label">Telepon *</label><input v-model="form.telepon" class="field-control" required /></div>
          <div class="form-field form-field-full"><label class="field-label">Alamat *</label><textarea v-model="form.alamat" class="field-control" rows="3" required></textarea></div>
          <div class="form-field form-field-full"><label class="field-label">Email (opsional)</label><input v-model="form.email" class="field-control" type="email" /></div>
        </div>
        <div class="form-actions"><button type="button" class="button button-secondary" @click="router.back()">Batal</button><button class="button button-primary" :disabled="loading">{{ loading ? 'Menyimpan...' : 'Simpan Perubahan' }}</button></div>
      </form>
    </section>
  </MainLayout>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'
import { apiError } from '../services/api'
import { pemasokService } from '../services/simbgService'

const route = useRoute()
const router = useRouter()
const form = reactive({ nama: '', alamat: '', telepon: '', email: '' })
const loading = ref(false)
const error = ref('')

onMounted(async () => {
  try { Object.assign(form, await pemasokService.detail(route.params.id)) } catch (err) { error.value = apiError(err) }
})

const submit = async () => {
  loading.value = true
  try { await pemasokService.update(route.params.id, form); router.push(`/mbg4/pemasok/${route.params.id}`) } catch (err) { error.value = apiError(err) } finally { loading.value = false }
}
</script>

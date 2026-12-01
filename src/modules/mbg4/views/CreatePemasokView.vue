<template>
  <MainLayout breadcrumb="Tambah Pemasok">
    <section class="page-heading">
      <div>
        <h1 class="page-title">Tambah Pemasok</h1>
        <p class="page-description">Isi informasi kontak pemasok yang akan digunakan pada pesanan pembelian.</p>
      </div>
    </section>

    <section class="content-card form-card">
      <form @submit.prevent="handleSubmit">
        <div class="form-grid">
          <div class="form-field">
            <label class="field-label" for="nama-pemasok">Nama Pemasok <span class="required-mark">*</span></label>
            <input id="nama-pemasok" v-model="form.nama" class="field-control" type="text" required />
          </div>

          <div class="form-field">
            <label class="field-label" for="telepon-pemasok">Telepon <span class="required-mark">*</span></label>
            <input id="telepon-pemasok" v-model="form.telepon" class="field-control" type="text" required />
          </div>

          <div class="form-field form-field-full">
            <label class="field-label" for="alamat-pemasok">Alamat <span class="required-mark">*</span></label>
            <textarea id="alamat-pemasok" v-model="form.alamat" class="field-control" rows="3" required></textarea>
          </div>

          <div class="form-field form-field-full">
            <label class="field-label" for="email-pemasok">Email <span class="required-mark">*</span></label>
            <input
              id="email-pemasok"
              v-model="form.email"
              class="field-control"
              type="email"
              required
              placeholder="nama@contoh.id"
            />
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="button button-secondary" @click="handleCancel">Batal</button>
          <button type="submit" class="button button-primary" :disabled="loading">
            {{ loading ? 'Menyimpan...' : 'Simpan Pemasok' }}
          </button>
        </div>
      </form>
    </section>
  </MainLayout>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'
import { apiError } from '../services/api'
import { pemasokService } from '../services/simbgService'

const router = useRouter()
const loading = ref(false)
const form = ref({
  nama: '',
  telepon: '',
  alamat: '',
  email: ''
})

const handleSubmit = async () => {
  loading.value = true
  try {
    const created = await pemasokService.create({
      nama: form.value.nama,
      telepon: form.value.telepon,
      alamat: form.value.alamat,
      email: form.value.email
    })
    window.alert('Pemasok berhasil ditambahkan!')
    router.push(`/mbg4/pemasok/${created.id}`)
  } catch (error) {
    window.alert(apiError(error))
  } finally {
    loading.value = false
  }
}

const handleCancel = () => router.push('/mbg4/pemasok')
</script>

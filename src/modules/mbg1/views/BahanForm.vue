<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, errorMessage, kategori, satuan, useNotice } from '../services/api'
import type { Bahan } from '../types'
import DapurSelect from '../components/DapurSelect.vue'
import { akunSesi } from '../../../shared/session'
const route = useRoute(),
  router = useRouter(),
  notice = useNotice()
const id = route.params.id as string | undefined
const dapurId = ref('')
const chooseKitchen = computed(() => !id && akunSesi.value?.role === 'ADMIN')
const missingKitchen = computed(() => chooseKitchen.value && !dapurId.value)
const form = reactive({
  nama: '',
  kategori: '',
  satuan: '',
  hargaPerSatuan: 0,
  kaloriPerSatuan: 0,
  proteinPerSatuan: 0,
  lemakPerSatuan: 0,
  karbohidratPerSatuan: 0,
})
const error = ref(''),
  loading = ref(!!id),
  saving = ref(false),
  locked = ref(false)
// The API exposes one validation message, without field metadata.
// Route only its known field errors; other failures remain at form level.
const validationFields: Record<string, string> = {
  'Nama bahan wajib diisi': 'nama',
  'Nama bahan sudah digunakan': 'nama',
  'Kategori bahan tidak valid': 'kategori',
  'Satuan bahan tidak valid': 'satuan',
  'Harga per satuan harus lebih dari 0': 'hargaPerSatuan',
  'Nilai gizi tidak boleh negatif dan minimal salah satu harus lebih dari 0': 'gizi',
}
const errorField = computed(() => validationFields[error.value])
const nutrients = [
  { key: 'kaloriPerSatuan', label: 'Kalori (kkal)' },
  { key: 'proteinPerSatuan', label: 'Protein (g)' },
  { key: 'lemakPerSatuan', label: 'Lemak (g)' },
  { key: 'karbohidratPerSatuan', label: 'Karbohidrat (g)' },
] as const
onMounted(async () => {
  if (!id) return
  try {
    const data = await api<Bahan>(`/bahan-baku/${id}`)
    for (const key of Object.keys(form) as (keyof typeof form)[])
      Object.assign(form, { [key]: data[key] })
    locked.value = data.status === 'Nonaktif'
  } catch (e) {
    error.value = errorMessage(e)
    locked.value = true
  } finally {
    loading.value = false
  }
})
async function save() {
  if (missingKitchen.value) return
  error.value = ''
  saving.value = true
  try {
    const data = await api<Bahan>(`/bahan-baku/${id ? 'update' : 'create'}`, id ? 'PUT' : 'POST', {
      ...form,
      id,
      dapurId: chooseKitchen.value ? dapurId.value : undefined,
    })
    notice.success(id ? 'Bahan berhasil diperbarui.' : 'Bahan berhasil ditambahkan.')
    await router.push(`/mbg1/bahan-baku/${data.id}`)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <RouterLink class="back-link" :to="id ? `/mbg1/bahan-baku/${id}` : '/mbg1/bahan-baku'"
    >← Kembali ke {{ id ? 'detail' : 'daftar' }} bahan</RouterLink
  >
  <div class="page-heading">
    <div>
      <p class="eyebrow">MASTER DATA / BAHAN BAKU</p>
      <h1>{{ id ? 'Ubah bahan baku' : 'Tambah bahan baru' }}</h1>
      <p>Isi harga dan kandungan gizi untuk satu satuan bahan.</p>
    </div>
  </div>
  <p v-if="loading" role="status">Memuat bahan…</p>
  <form v-else class="simbg-card form-panel" @submit.prevent="save">
    <div v-if="error && !errorField" class="simbg-alert error" data-tone="danger" role="alert">
      {{ error }}
    </div>
    <p v-if="locked" class="simbg-alert info" data-tone="info">Bahan ini tidak dapat diubah.</p>
    <fieldset :disabled="saving || locked">
      <h2>Informasi bahan</h2>
      <div class="form-grid">
        <DapurSelect v-if="chooseKitchen" v-model="dapurId" />
        <div class="span-two">
          <label class="simbg-field"
            >Nama bahan<input
              class="simbg-input"
              v-model="form.nama"
              :aria-invalid="errorField === 'nama' || undefined"
              :aria-describedby="errorField === 'nama' ? 'nama-error' : undefined"
              required
              maxlength="255"
              placeholder="Contoh: Beras"
          /></label>
          <p
            v-if="errorField === 'nama'"
            id="nama-error"
            class="simbg-field-message"
            data-tone="danger"
            role="alert"
          >
            {{ error }}
          </p>
        </div>
        <div>
          <label class="simbg-field"
            >Kategori<select
              class="simbg-input"
              v-model="form.kategori"
              required
              :aria-invalid="errorField === 'kategori' || undefined"
              :aria-describedby="errorField === 'kategori' ? 'kategori-error' : undefined"
            >
              <option disabled value="">Pilih kategori</option>
              <option v-for="k in kategori" :key="k">{{ k }}</option>
            </select></label
          >
          <p
            v-if="errorField === 'kategori'"
            id="kategori-error"
            class="simbg-field-message"
            data-tone="danger"
            role="alert"
          >
            {{ error }}
          </p>
        </div>
        <div>
          <label class="simbg-field"
            >Satuan<select
              class="simbg-input"
              v-model="form.satuan"
              required
              :aria-invalid="errorField === 'satuan' || undefined"
              :aria-describedby="errorField === 'satuan' ? 'satuan-error' : undefined"
            >
              <option disabled value="">Pilih satuan</option>
              <option v-for="s in satuan" :key="s">{{ s }}</option>
            </select></label
          >
          <p
            v-if="errorField === 'satuan'"
            id="satuan-error"
            class="simbg-field-message"
            data-tone="danger"
            role="alert"
          >
            {{ error }}
          </p>
        </div>
        <div class="span-two">
          <label class="simbg-field"
            >Harga per satuan (Rp)<input
              class="simbg-input"
              v-model.number="form.hargaPerSatuan"
              :aria-invalid="errorField === 'hargaPerSatuan' || undefined"
              :aria-describedby="errorField === 'hargaPerSatuan' ? 'harga-error' : undefined"
              type="number"
              step="any"
              min="0"
              required
          /></label>
          <p
            v-if="errorField === 'hargaPerSatuan'"
            id="harga-error"
            class="simbg-field-message"
            data-tone="danger"
            role="alert"
          >
            {{ error }}
          </p>
        </div>
      </div>
      <div
        role="group"
        aria-labelledby="gizi-heading"
        :aria-invalid="errorField === 'gizi' || undefined"
        :aria-describedby="errorField === 'gizi' ? 'gizi-error' : undefined"
      >
        <h2 id="gizi-heading" class="form-section">Kandungan gizi per satuan</h2>
        <p class="muted">
          Gunakan satuan yang sama dengan harga. Minimal satu nilai gizi harus lebih dari 0.
        </p>
        <div class="form-grid">
          <label class="simbg-field" v-for="n in nutrients" :key="n.key"
            >{{ n.label
            }}<input
              class="simbg-input"
              v-model.number="form[n.key]"
              type="number"
              step="any"
              min="0"
              required
          /></label>
        </div>
        <p
          v-if="errorField === 'gizi'"
          id="gizi-error"
          class="simbg-field-message"
          data-tone="danger"
          role="alert"
        >
          {{ error }}
        </p>
      </div>
    </fieldset>
    <div class="form-actions">
      <RouterLink
        class="simbg-button"
        data-variant="secondary"
        :to="id ? `/mbg1/bahan-baku/${id}` : '/mbg1/bahan-baku'"
        >Batal</RouterLink
      ><button
        v-if="!locked"
        class="simbg-button"
        type="submit"
        :disabled="saving || missingKitchen"
      >
        {{ saving ? 'Menyimpan…' : 'Simpan bahan' }}
      </button>
    </div>
  </form>
</template>

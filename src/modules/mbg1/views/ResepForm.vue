<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, errorMessage, useNotice } from '../services/api'
import type { Bahan, BarisBahan, Kelompok, Resep } from '../types'
import TargetGizi from '../components/TargetGizi.vue'
import IngredientEditor from '../components/IngredientEditor.vue'
import NutritionSummary from '../components/NutritionSummary.vue'
import DapurSelect from '../components/DapurSelect.vue'
import { akunSesi } from '../../../shared/session'
const props = defineProps<{ mode?: 'general' | 'ingredients' }>()
const route = useRoute(),
  router = useRouter(),
  notice = useNotice()
const id = route.params.id as string | undefined
const dapurId = ref('')
const chooseKitchen = computed(() => !id && akunSesi.value?.role === 'ADMIN')
const missingKitchen = computed(() => chooseKitchen.value && !dapurId.value)
const step = ref(props.mode === 'ingredients' ? 2 : 1)
const groups = ref<Kelompok[]>([]),
  bahan = ref<Bahan[]>([]),
  rows = ref<BarisBahan[]>([])
const loading = ref(true),
  saving = ref(false),
  locked = ref(false),
  error = ref('')
const form = reactive({
  kelompokSasaranId: '',
  namaMenu: '',
  waktuMakan: 'Makan Siang',
  targetPorsi: 100,
  deskripsi: '',
})
const group = computed(() => groups.value.find((k) => k.id === form.kelompokSasaranId))
const kitchenIngredients = computed(() => {
  const kitchen = id || chooseKitchen.value ? dapurId.value : akunSesi.value?.dapurId
  return bahan.value.filter((item) => item.dapurId === kitchen)
})
watch(dapurId, () => {
  if (!id) rows.value = []
})
const preview = computed(() => {
  const result = {
    kaloriPerPorsi: 0,
    proteinPerPorsi: 0,
    lemakPerPorsi: 0,
    karbohidratPerPorsi: 0,
    biayaPerPorsi: 0,
  }
  const porsi = Number(form.targetPorsi) > 0 ? Number(form.targetPorsi) : 1
  for (const row of rows.value) {
    const b = kitchenIngredients.value.find((item) => item.id === row.bahanId)
    if (!b) continue
    result.kaloriPerPorsi += (row.jumlah * b.kaloriPerSatuan) / porsi
    result.proteinPerPorsi += (row.jumlah * b.proteinPerSatuan) / porsi
    result.lemakPerPorsi += (row.jumlah * b.lemakPerSatuan) / porsi
    result.karbohidratPerPorsi += (row.jumlah * b.karbohidratPerSatuan) / porsi
    result.biayaPerPorsi += (row.jumlah * b.hargaPerSatuan) / porsi
  }
  return result
})
onMounted(async () => {
  try {
    ;[groups.value, bahan.value] = await Promise.all([
      api<Kelompok[]>('/kelompok'),
      api<Bahan[]>('/bahan-baku'),
    ])
    if (id) {
      const data = await api<Resep>(`/resep/${id}`)
      dapurId.value = data.dapurId ?? ''
      Object.assign(form, {
        kelompokSasaranId: data.kelompokSasaranId,
        namaMenu: data.namaMenu,
        waktuMakan: data.waktuMakan,
        targetPorsi: data.targetPorsi,
        deskripsi: data.deskripsi,
      })
      rows.value = data.listOfResepBahan
      locked.value = !data.dapatDiubah
    }
  } catch (e) {
    error.value = errorMessage(e)
    locked.value = true
  } finally {
    loading.value = false
  }
})
async function next() {
  error.value = ''
  saving.value = true
  try {
    await api<void>('/resep/validate', 'POST', form)
    step.value = 2
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
async function save() {
  error.value = ''
  saving.value = true
  try {
    let body: unknown = {
      ...form,
      id,
      dapurId: chooseKitchen.value ? dapurId.value : undefined,
      listOfResepBahan: rows.value.map((row) => ({
        bahanId: row.bahanId,
        jumlah: row.jumlah,
      })),
    }
    if (props.mode === 'ingredients')
      body = {
        id,
        listOfResepBahan: rows.value.map((row) => ({
          bahanId: row.bahanId,
          jumlah: row.jumlah,
        })),
      }
    const endpoint = id ? (props.mode === 'ingredients' ? 'update-bahan' : 'update') : 'create'
    const data = await api<Resep>(`/resep/${endpoint}`, id ? 'PUT' : 'POST', body)
    notice.success(id ? 'Resep berhasil diperbarui.' : 'Resep berhasil dibuat dan dikalkulasi.')
    await router.push(`/mbg1/resep/${data.id}`)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
function submit() {
  if (missingKitchen.value) return
  if (!id && step.value === 1) return next()
  return save()
}
function previous() {
  step.value = 1
  error.value = ''
}
</script>
<template>
  <RouterLink class="back-link" :to="id ? `/mbg1/resep/${id}` : '/mbg1/resep'"
    >← Kembali ke {{ id ? 'detail' : 'daftar' }} resep</RouterLink
  >
  <div class="page-heading">
    <div>
      <p class="eyebrow">PERENCANAAN / RESEP</p>
      <h1>
        {{ !id ? 'Susun resep baru' : mode === 'ingredients' ? 'Ubah bahan resep' : 'Ubah resep' }}
      </h1>
      <p>Kalkulasi gizi dan kelayakan ditentukan otomatis saat resep disimpan.</p>
    </div>
  </div>
  <div v-if="!id" class="steps">
    <span :class="{ active: step === 1 }"><b>1</b> Data umum resep</span
    ><span class="step-line"></span
    ><span :class="{ active: step === 2 }"><b>2</b> Daftar bahan</span>
  </div>
  <p v-if="loading" role="status">Memuat data resep…</p>
  <form v-else class="simbg-card form-panel wide" @submit.prevent="submit">
    <div v-if="error" class="simbg-alert error" data-tone="danger" role="alert">{{ error }}</div>
    <p v-if="locked" class="simbg-alert info" data-tone="info">
      Resep ini sudah dikunci dan tidak dapat diubah.
    </p>
    <fieldset :disabled="saving || locked">
      <template v-if="step === 1"
        ><h2>Data umum resep</h2>
        <div class="form-grid">
          <DapurSelect v-if="chooseKitchen" v-model="dapurId" />
          <label class="simbg-field span-two"
            >Kelompok sasaran<select
              class="simbg-input"
              v-model="form.kelompokSasaranId"
              :disabled="!!id"
              required
            >
              <option disabled value="">Pilih kelompok sasaran</option>
              <option v-for="g in groups" :key="g.id" :value="g.id">
                {{ g.kode }} · {{ g.nama }}
              </option>
            </select></label
          >
          <div v-if="group" class="span-two">
            <TargetGizi :kelompok="group" />
          </div>
          <label class="simbg-field span-two"
            >Nama menu<input
              class="simbg-input"
              v-model="form.namaMenu"
              required
              maxlength="255"
              placeholder="Contoh: Nasi Ayam Wortel"
          /></label>
          <div>
            <span class="field-label">Waktu makan</span>
            <div class="radio-group">
              <label class="simbg-field"
                ><input v-model="form.waktuMakan" type="radio" value="Sarapan" />Sarapan</label
              ><label class="simbg-field"
                ><input v-model="form.waktuMakan" type="radio" value="Makan Siang" />Makan
                Siang</label
              >
            </div>
          </div>
          <label class="simbg-field"
            >Target porsi<input
              class="simbg-input"
              v-model.number="form.targetPorsi"
              type="number"
              min="1"
              max="1000"
              step="1"
              required /></label
          ><label class="simbg-field span-two"
            >Deskripsi / prosedur pengolahan<textarea
              class="simbg-input"
              v-model="form.deskripsi"
              required
              maxlength="4000"
              rows="4"
              placeholder="Jelaskan menu dan prosedur pengolahannya…"
            ></textarea>
          </label></div></template
      ><template v-else
        ><h2>Daftar bahan · {{ form.namaMenu }}</h2>
        <p class="muted">
          Takaran adalah jumlah untuk {{ form.targetPorsi }} porsi, dalam satuan masing-masing
          bahan.
        </p>
        <IngredientEditor v-model="rows" :bahan="kitchenIngredients" :disabled="saving || locked" />
        <h2 class="form-section">Pratinjau per porsi</h2>
        <NutritionSummary :resep="preview" />
        <p class="muted">
          Pratinjau diperbarui saat takaran berubah. Hasil akhir dihitung dan disimpan oleh server.
        </p></template
      >
    </fieldset>
    <div class="form-actions">
      <RouterLink
        class="simbg-button"
        data-variant="secondary"
        :to="id ? `/mbg1/resep/${id}` : '/mbg1/resep'"
        >Batal</RouterLink
      ><button
        v-if="!id && step === 2"
        class="simbg-button"
        data-variant="secondary"
        type="button"
        :disabled="saving"
        @click="previous"
      >
        Previous</button
      ><button
        v-if="!locked"
        class="simbg-button"
        type="submit"
        :disabled="saving || missingKitchen"
      >
        {{ saving ? 'Memproses…' : !id && step === 1 ? 'Berikutnya' : 'Simpan resep' }}
      </button>
    </div>
  </form>
</template>

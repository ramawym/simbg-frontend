<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { Kelompok, Resep, Menu, SekolahTujuan } from '../types'
import { api, errorMessage, rupiah, today, useNotice } from '../services/api'
import NutritionSummary from '../components/NutritionSummary.vue'
import DapurSelect from '../components/DapurSelect.vue'
import { akunSesi } from '../../../shared/session'
const router = useRouter(),
  notice = useNotice()
const dapurId = ref('')
const chooseKitchen = computed(() => akunSesi.value?.role === 'ADMIN')
const kitchenId = computed(() => (chooseKitchen.value ? dapurId.value : akunSesi.value?.dapurId))
const groups = ref<Kelompok[]>([]),
  recipes = ref<Resep[]>([])
const loading = ref(true),
  saving = ref(false),
  error = ref('')
const schools = ref<SekolahTujuan[]>([])
const schoolId = ref('')
const loadingSchools = ref(false)
let targetEdits = 0
const form = reactive({
  kelompokSasaranId: '',
  resepId: '',
  tanggal: today(),
  targetPenerima: 100,
})
let manualTarget = form.targetPenerima
function recordManualTarget() {
  manualTarget = form.targetPenerima
  targetEdits++
}
const available = computed(() =>
  recipes.value.filter(
    (r) =>
      r.status === 'Layak' &&
      r.dapurId === kitchenId.value &&
      r.kelompokSasaranId === form.kelompokSasaranId,
  ),
)
const selected = computed(() => available.value.find((r) => r.id === form.resepId))
watch(
  () => form.kelompokSasaranId,
  () => (form.resepId = ''),
)
watch(
  kitchenId,
  async (kitchen, _previous, onCleanup) => {
    form.resepId = ''
    schoolId.value = ''
    schools.value = []
    loadingSchools.value = !!kitchen
    if (!kitchen) return

    let current = true
    onCleanup(() => (current = false))
    try {
      const query = chooseKitchen.value ? `?${new URLSearchParams({ dapurId: kitchen })}` : ''
      const result = await api<SekolahTujuan[]>(`/menu/sekolah${query}`)
      if (current) schools.value = result
    } catch (e) {
      if (current) notice.error(errorMessage(e))
    } finally {
      if (current) loadingSchools.value = false
    }
  },
  { immediate: true },
)
watch(schoolId, async (id, _previous, onCleanup) => {
  form.targetPenerima = manualTarget
  if (!id) return

  const editsWhenSelected = targetEdits
  let current = true
  onCleanup(() => (current = false))
  try {
    const result = await api<{ jumlahPenerimaAktif: number }>(
      `/menu/sekolah/${encodeURIComponent(id)}/rekap-penerima`,
    )
    if (current && targetEdits === editsWhenSelected) {
      form.targetPenerima = result.jumlahPenerimaAktif
    }
  } catch (e) {
    if (current) notice.error(errorMessage(e))
  }
})
onMounted(async () => {
  try {
    ;[groups.value, recipes.value] = await Promise.all([
      api<Kelompok[]>('/kelompok'),
      api<Resep[]>('/resep'),
    ])
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
})
async function save() {
  saving.value = true
  error.value = ''
  try {
    const result = await api<Menu>('/menu/create', 'POST', {
      ...form,
      dapurId: chooseKitchen.value ? kitchenId.value : undefined,
      sekolahId: schoolId.value || null,
    })
    notice.success('Menu siklus berhasil dibuat sebagai Draft.')
    await router.push(`/mbg1/menu-siklus/${result.id}`)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <RouterLink class="back-link" to="/mbg1/menu-siklus">← Kembali ke daftar menu</RouterLink>
  <div class="page-heading">
    <div>
      <p class="eyebrow">PERENCANAAN / MENU SIKLUS</p>
      <h1>Tambah menu baru</h1>
      <p>Jadwalkan satu resep layak untuk satu kelompok pada tanggal tertentu.</p>
    </div>
  </div>
  <p v-if="loading" role="status">Memuat data…</p>
  <form v-else class="simbg-card form-panel wide" @submit.prevent="save">
    <div v-if="error" class="simbg-alert error" data-tone="danger" role="alert">{{ error }}</div>
    <fieldset :disabled="saving">
      <div class="form-grid">
        <DapurSelect v-if="chooseKitchen" v-model="dapurId" />
        <label class="simbg-field span-two"
          >Kelompok sasaran<select class="simbg-input" v-model="form.kelompokSasaranId" required>
            <option disabled value="">Pilih kelompok sasaran</option>
            <option v-for="g in groups" :key="g.id" :value="g.id">
              {{ g.kode }} · {{ g.nama }}
            </option>
          </select></label
        ><label class="simbg-field span-two"
          >Resep<select
            class="simbg-input"
            v-model="form.resepId"
            required
            :disabled="!form.kelompokSasaranId || !kitchenId"
          >
            <option disabled value="">Pilih resep layak</option>
            <option v-for="r in available" :key="r.id" :value="r.id">
              {{ r.namaMenu }} · {{ r.waktuMakan }}
            </option>
          </select></label
        >
        <p v-if="kitchenId && form.kelompokSasaranId && !available.length" class="info span-two">
          Belum ada resep Layak untuk kelompok ini.
          <RouterLink to="/mbg1/resep/create">Susun resep baru</RouterLink>.
        </p>
        <label class="simbg-field span-two">
          Sekolah Tujuan
          <select class="simbg-input" v-model="schoolId" :disabled="!schools.length">
            <option value="">
              {{ loadingSchools ? 'Memuat sekolah…' : 'Tanpa sekolah tujuan' }}
            </option>
            <option v-for="school in schools" :key="school.id" :value="school.id">
              {{ school.namaSekolah }}
            </option>
          </select>
        </label>
        <label class="simbg-field"
          >Tanggal pelaksanaan<input
            class="simbg-input"
            v-model="form.tanggal"
            type="date"
            :min="today()"
            required /></label
        ><label class="simbg-field"
          >Target penerima<input
            class="simbg-input"
            v-model.number="form.targetPenerima"
            @input="recordManualTarget"
            type="number"
            min="1"
            max="1000"
            step="1"
            required
        /></label>
      </div>
      <template v-if="selected"
        ><h2 class="form-section">Ringkasan resep</h2>
        <NutritionSummary :resep="selected" />
        <div class="total-panel">
          <span>Total biaya hari tersebut</span
          ><strong>{{ rupiah(selected.biayaPerPorsi * (form.targetPenerima || 0)) }}</strong>
        </div></template
      >
      <p class="simbg-alert info" data-tone="info">
        Resep yang sama tidak boleh dipakai dalam lima hari ke belakang. Menu baru berstatus Draft
        dan perlu diajukan untuk ditinjau.
      </p>
    </fieldset>
    <div class="form-actions">
      <RouterLink class="simbg-button" data-variant="secondary" to="/mbg1/menu-siklus"
        >Batal</RouterLink
      ><button class="simbg-button" type="submit" :disabled="saving || !selected">
        {{ saving ? 'Menyimpan…' : 'Simpan menu' }}
      </button>
    </div>
  </form>
</template>

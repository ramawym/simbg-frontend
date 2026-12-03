<template>
  <MainLayout breadcrumb="Catat Pemakaian">
    <section class="page-heading">
      <div>
        <h1 class="page-title">Catat Pemakaian Bahan</h1>
        <p class="page-description">Pilih menu siklus yang sudah disetujui untuk diproduksi.</p>
      </div>
    </section>

    <div v-if="error" class="alert-message">{{ error }}</div>

    <section class="content-card form-card">
      <form @submit.prevent="save">
        <div class="form-group">
          <label class="field-label" for="tanggal">Tanggal Produksi <span class="required">*</span></label>
          <input
            id="tanggal"
            v-model="form.tanggal"
            class="field-control"
            type="date"
            :min="today"
            required
            @change="onTanggalOrDapurChange"
          />
        </div>

        <div v-if="isAdmin" class="form-group">
          <label class="field-label" for="dapur">Dapur <span class="required">*</span></label>
          <select
            id="dapur"
            v-model="form.dapurId"
            class="field-control"
            required
            @change="onTanggalOrDapurChange"
          >
            <option value="">Pilih dapur…</option>
            <option v-for="d in dapurList" :key="d.id" :value="d.id">{{ d.nama }}</option>
          </select>
        </div>

        <div v-if="sekolahOptions.length > 0" class="form-group">
          <label class="field-label" for="sekolah">Sekolah</label>
          <select
            id="sekolah"
            v-model="selectedSekolahId"
            class="field-control"
            @change="onSekolahChange"
          >
            <option value="">Semua Sekolah</option>
            <option v-for="s in sekolahOptions" :key="s.sekolahId" :value="s.sekolahId">
              {{ s.namaSekolah }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label class="field-label" for="menu">Menu Tersedia <span class="required">*</span></label>
          <div v-if="menuLoading" class="loading-inline">⏳ Memuat menu tersedia…</div>
          <select
            v-else
            id="menu"
            v-model="form.menuSiklusId"
            class="field-control"
            required
            @change="onMenuChange"
          >
            <option value="">Pilih menu…</option>
            <option v-for="m in filteredMenus" :key="m.menuSiklusId" :value="m.menuSiklusId">
              {{ m.namaMenu }} — {{ m.namaSekolah || m.sekolahId }}
            </option>
          </select>
          <p v-if="!menuLoading && form.tanggal && form.dapurId && menus.length === 0 && !error" class="field-hint">
            Tidak ada menu siklus berstatus DISETUJUI untuk dapur dan tanggal ini.
          </p>
        </div>

        <div v-if="selectedMenu" class="menu-info-card">
          <div class="menu-info-row">
            <span class="menu-info-label">Sekolah</span>
            <span>{{ selectedMenu.namaSekolah }}</span>
          </div>
          <div class="menu-info-row">
            <span class="menu-info-label">Target Penerima</span>
            <span><strong>{{ selectedMenu.targetPenerima }}</strong> porsi</span>
          </div>
        </div>

        <div class="form-group">
          <label class="field-label" for="porsi">Jumlah Porsi <span class="required">*</span></label>
          <input
            id="porsi"
            v-model.number="form.jumlahPorsi"
            class="field-control"
            type="number"
            min="1"
            required
          />
          <p v-if="selectedMenu" class="field-hint">
            Target penerima: {{ selectedMenu.targetPenerima }} porsi. Anda dapat mengubah jumlah sesuai kebutuhan.
          </p>
        </div>

        <div class="form-actions">
          <router-link to="/mbg4/pemakaian-bahan" class="button button-secondary">Batal</router-link>
          <button class="button button-primary" :disabled="saving || !form.menuSiklusId">
            {{ saving ? 'Menyimpan…' : 'Simpan Draft' }}
          </button>
        </div>
      </form>
    </section>
  </MainLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'
import { apiError } from '../services/api'
import { authService, dapurService, pemakaianService } from '../services/simbgService'

const router = useRouter()
const user = authService.currentUser()
const isAdmin = user?.role === 'ADMIN'
const today = new Date().toLocaleDateString('en-CA')

const form = reactive({
  tanggal: today,
  dapurId: isAdmin ? '' : (user?.dapurId ?? ''),
  menuSiklusId: '',
  jumlahPorsi: 0,
})

const menus = ref<any[]>([])
const selectedSekolahId = ref('')
const dapurList = ref<any[]>([])
const error = ref('')
const menuLoading = ref(false)
const saving = ref(false)

const sekolahOptions = computed(() => {
  const map = new Map<string, string>()
  for (const m of menus.value) {
    if (m.sekolahId) map.set(m.sekolahId, m.namaSekolah || m.sekolahId)
  }
  return Array.from(map.entries()).map(([sekolahId, namaSekolah]) => ({ sekolahId, namaSekolah }))
})
const filteredMenus = computed(() =>
  selectedSekolahId.value ? menus.value.filter(m => m.sekolahId === selectedSekolahId.value) : menus.value
)
const selectedMenu = computed(() => menus.value.find(m => m.menuSiklusId === form.menuSiklusId))

const onSekolahChange = () => {
  if (form.menuSiklusId && !filteredMenus.value.some(m => m.menuSiklusId === form.menuSiklusId)) {
    form.menuSiklusId = ''
    form.jumlahPorsi = 0
  }
}

const onTanggalOrDapurChange = async () => {
  selectedSekolahId.value = ''
  form.menuSiklusId = ''
  form.jumlahPorsi = 0
  if (!form.tanggal || !form.dapurId) return
  menuLoading.value = true
  error.value = ''
  try {
    menus.value = await pemakaianService.menuTersedia({ tanggal: form.tanggal, dapurId: form.dapurId })
  } catch (err) {
    menus.value = []
    error.value = apiError(err)
  } finally {
    menuLoading.value = false
  }
}

const onMenuChange = () => {
  if (selectedMenu.value) {
    form.jumlahPorsi = selectedMenu.value.targetPenerima ?? 0
  }
}

const save = async () => {
  saving.value = true
  error.value = ''
  try {
    const result: any = await pemakaianService.create({
      menuSiklusId: form.menuSiklusId,
      jumlahPorsi: form.jumlahPorsi,
      tanggalProduksi: form.tanggal,
      dapurId: isAdmin ? form.dapurId : undefined,
    })
    await router.replace(`/mbg4/pemakaian-bahan/${result.id}`)
  } catch (err) {
    error.value = apiError(err)
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  if (isAdmin) {
    dapurList.value = await dapurService.list({ status: 'AKTIF' }).catch(() => [])
  }
  if (form.dapurId) await onTanggalOrDapurChange()
})
</script>

<style scoped>
.form-card { max-width: 680px; padding: 32px; }
.form-card form { display: flex; flex-direction: column; gap: 20px; }
.form-group { display: flex; flex-direction: column; gap: 6px; }
.required { color: #c0392b; }
.field-hint { margin: 2px 0 0; color: #7d899b; font-size: 12px; }
.loading-inline { padding: 10px 0; color: #7d899b; font-size: 14px; }
.menu-info-card {
  padding: 14px 18px;
  background: #f4f7fc;
  border-radius: 10px;
  border: 1px solid #e3eaf5;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.menu-info-row { display: flex; justify-content: space-between; font-size: 13px; color: #43516a; }
.menu-info-label { color: #7d899b; }
.form-actions { display: flex; justify-content: flex-end; gap: 12px; padding-top: 8px; }
</style>

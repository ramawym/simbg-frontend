<script setup lang="ts">
import { formatWaktu } from '../formatWaktu'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { dapurService, type DapurDistribusi } from '../services/api'

const route = useRoute()
const router = useRouter()
const list = ref<DapurDistribusi[]>([])
const detail = ref<DapurDistribusi>()
const canManage = ref(false)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const actionError = ref('')
const success = ref('')
const confirming = ref(false)
const createMode = computed(() => route.path === '/mbg3/dapur/create')
const editMode = computed(() => route.path.endsWith('/update'))
const formPage = computed(() => createMode.value || editMode.value)
const detailPath = computed(() => route.params.id ? '/mbg3/dapur/' + route.params.id : '/mbg3/dapur')
const blank = () => ({
  namaDapur: '', alamat: '', wilayah: '', kapasitasProduksiHarian: 101, namaPenanggungJawab: '', telepon: '',
})
const form = ref(blank())
let revision = 0

watch(
  () => route.path,
  async () => {
    const request = ++revision
    loading.value = true
    confirming.value = false
    error.value = ''
    actionError.value = ''
    success.value = ''
    detail.value = undefined
    form.value = blank()
    try {
      const izin = dapurService.canManage().catch(() => false)
      if (route.params.id) {
        const [data, kelola] = await Promise.all([dapurService.detail(String(route.params.id)), izin])
        if (request !== revision) return
        detail.value = data
        canManage.value = kelola
        const { namaDapur, alamat, wilayah, kapasitasProduksiHarian, namaPenanggungJawab, telepon } = data
        form.value = { namaDapur, alamat, wilayah, kapasitasProduksiHarian, namaPenanggungJawab, telepon }
      } else {
        const [data, kelola] = await Promise.all([createMode.value ? Promise.resolve([]) : dapurService.list(), izin])
        if (request !== revision) return
        list.value = data
        canManage.value = kelola
      }
    } catch (e) {
      if (request === revision) error.value = e instanceof Error ? e.message : 'Data dapur gagal dimuat.'
    } finally {
      if (request === revision) loading.value = false
    }
  },
  { immediate: true },
)

async function save() {
  if (!canManage.value || saving.value) return
  saving.value = true
  actionError.value = ''
  try {
    const result = createMode.value
      ? await dapurService.create(form.value)
      : await dapurService.update({ id: route.params.id, ...form.value })
    await router.push('/mbg3/dapur/' + result.id)
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Dapur gagal disimpan.'
  } finally {
    saving.value = false
  }
}

function confirmDeactivate() {
  actionError.value = ''
  success.value = ''
  confirming.value = true
}

async function deactivate() {
  if (!canManage.value || !detail.value || saving.value) return
  saving.value = true
  actionError.value = ''
  try {
    detail.value = await dapurService.deactivate(detail.value.id)
    confirming.value = false
    success.value = 'Dapur berhasil dinonaktifkan.'
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Dapur gagal dinonaktifkan.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="space-y-4">
    <PageHeader
      :title="
        createMode
          ? 'Tambah Dapur'
          : editMode
            ? 'Ubah Dapur'
            : route.params.id
              ? 'Detail Dapur'
              : 'Daftar Dapur'
      "
      :back-to="formPage ? detailPath : route.params.id ? '/mbg3/dapur' : undefined"
    >
      <template #action>
        <RouterLink
          v-if="canManage && !formPage && !route.params.id && !error && !loading"
          to="/mbg3/dapur/create"
          class="simbg-button"
        >
          Tambah Dapur
        </RouterLink>
      </template>
    </PageHeader>
    <p v-if="error" role="alert" class="simbg-alert" data-tone="danger">{{ error }}</p>
    <p v-if="success" role="status" class="simbg-alert" data-tone="success">{{ success }}</p>
    <p v-if="loading" role="status" class="simbg-card p-8 text-center text-sm text-simbg-muted">
      Memuat dapur…
    </p>
    <template v-else-if="formPage">
      <form
        v-if="canManage && (createMode || detail)"
        class="simbg-card grid max-w-2xl gap-4 p-4 sm:p-6"
        @submit.prevent="save"
      >
        <p v-if="actionError" role="alert" class="simbg-alert" data-tone="danger">{{ actionError }}</p>
        <label class="simbg-field">
          Nama dapur
          <input v-model="form.namaDapur" required class="simbg-input" />
        </label>
        <label class="simbg-field">
          Alamat
          <textarea v-model="form.alamat" required class="simbg-input" />
        </label>
        <label class="simbg-field">
          Wilayah
          <input v-model="form.wilayah" required class="simbg-input" />
        </label>
        <label class="simbg-field">
          Kapasitas produksi harian
          <input
            v-model.number="form.kapasitasProduksiHarian"
            type="number"
            min="101"
            step="1"
            required
            class="simbg-input"
          />
        </label>
        <label class="simbg-field">
          Penanggung jawab
          <input v-model="form.namaPenanggungJawab" required class="simbg-input" />
        </label>
        <label class="simbg-field">
          Telepon
          <input v-model="form.telepon" type="tel" required class="simbg-input" />
        </label>
        <div class="flex items-center gap-3">
          <button class="simbg-button" :disabled="saving">Simpan</button>
          <RouterLink :to="detailPath" class="simbg-button" data-variant="secondary">Batal</RouterLink>
        </div>
      </form>
      <p v-else-if="!error" role="alert" class="simbg-alert" data-tone="warning">
        Aksi ini belum tersedia untuk sesi ini.
      </p>
    </template>
    <template v-else-if="detail">
      <dl class="simbg-card grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
        <div>
          <dt class="font-semibold">ID</dt>
          <dd>{{ detail.id }}</dd>
        </div>
        <div>
          <dt class="font-semibold">Nama dapur</dt>
          <dd>{{ detail.namaDapur }}</dd>
        </div>
        <div>
          <dt class="font-semibold">Alamat</dt>
          <dd>{{ detail.alamat }}</dd>
        </div>
        <div>
          <dt class="font-semibold">Wilayah</dt>
          <dd>{{ detail.wilayah }}</dd>
        </div>
        <div>
          <dt class="font-semibold">Kapasitas produksi harian</dt>
          <dd>{{ detail.kapasitasProduksiHarian }} porsi</dd>
        </div>
        <div>
          <dt class="font-semibold">Penanggung jawab</dt>
          <dd>{{ detail.namaPenanggungJawab }}</dd>
        </div>
        <div>
          <dt class="font-semibold">Telepon</dt>
          <dd>{{ detail.telepon }}</dd>
        </div>
        <div>
          <dt class="font-semibold">Status</dt>
          <dd><StatusBadge :status="detail.status" /></dd>
        </div>
        <div>
          <dt class="font-semibold">Dibuat</dt>
          <dd>{{ formatWaktu(detail.createdAt) }}</dd>
        </div>
        <div>
          <dt class="font-semibold">Terakhir diubah</dt>
          <dd>{{ formatWaktu(detail.updatedAt) }}</dd>
        </div>
      </dl>
      <div v-if="canManage" class="flex gap-3">
        <RouterLink class="simbg-button" data-variant="secondary" :to="detailPath + '/update'">
          Ubah
        </RouterLink>
        <button
          v-if="detail.status === 'Aktif'"
          class="simbg-button"
          data-variant="danger"
          @click="confirmDeactivate"
        >
          Nonaktifkan
        </button>
      </div>
      <div
        v-if="confirming"
        class="simbg-scroll fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-simbg-primary/50 p-4"
        data-scroll-theme="dark"
      >
        <section
          class="simbg-card w-full max-w-lg p-4 shadow-lg sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="nonaktifkan-dapur"
        >
          <h2 id="nonaktifkan-dapur" class="text-lg font-semibold text-simbg-primary">Nonaktifkan {{ detail.namaDapur }}?</h2>
          <p class="mt-2 text-sm">Dapur yang dinonaktifkan tidak dapat diaktifkan kembali.</p>
          <p v-if="actionError" role="alert" class="simbg-alert mt-3" data-tone="danger">{{ actionError }}</p>
          <div class="mt-5 flex flex-wrap justify-end gap-2 border-t border-simbg-border pt-4">
            <button
              class="simbg-button"
              data-variant="secondary"
              :disabled="saving"
              @click="confirming = false"
            >
              Batal
            </button>
            <button class="simbg-button" data-variant="danger" :disabled="saving" @click="deactivate">
              Nonaktifkan
            </button>
          </div>
        </section>
      </div>
    </template>
    <template v-else-if="!route.params.id && !error">
      <div class="simbg-card simbg-table-wrap">
        <table class="simbg-table">
          <thead>
            <tr>
              <th
                v-for="column in [
                  'ID',
                  'Nama',
                  'Alamat',
                  'Wilayah',
                  'Kapasitas harian',
                  'Penanggung jawab',
                  'Telepon',
                  'Status',
                  'Dibuat',
                  'Diperbarui',
                  'Aksi',
                ]"
                :key="column"
              >
                {{ column }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in list" :key="d.id">
              <td class="font-semibold text-simbg-text">{{ d.id }}</td>
              <td>{{ d.namaDapur }}</td>
              <td class="min-w-48 whitespace-normal">{{ d.alamat }}</td>
              <td>{{ d.wilayah }}</td>
              <td>{{ d.kapasitasProduksiHarian }} porsi</td>
              <td>{{ d.namaPenanggungJawab }}</td>
              <td>{{ d.telepon }}</td>
              <td><StatusBadge :status="d.status" /></td>
              <td>{{ formatWaktu(d.createdAt) }}</td>
              <td>{{ formatWaktu(d.updatedAt) }}</td>
              <td>
                <RouterLink class="simbg-button" data-variant="secondary" :to="'/mbg3/dapur/' + d.id">
                  Detail
                </RouterLink>
              </td>
            </tr>
            <tr v-if="list.length === 0"><td class="simbg-table-empty" colspan="11">Belum ada dapur.</td></tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

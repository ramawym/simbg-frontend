<script setup lang="ts">
import { halamanEntitas } from '../services/routes'
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Kind, Bahan, Resep, Menu, SekolahTujuan } from '../types'
import { api, ApiError, dateTime, errorMessage, number, rupiah, useNotice } from '../services/api'
import { akunSesi } from '../../../shared/session'
import { canAccess } from '../services/access'
import StatusBadge from '../components/StatusBadge.vue'
import TargetGizi from '../components/TargetGizi.vue'
import NutritionSummary from '../components/NutritionSummary.vue'

const props = defineProps<{ kind: Kind; action?: 'ajukan' | 'review' }>()
const route = useRoute(),
  router = useRouter(),
  notice = useNotice()
const role = computed(() => akunSesi.value?.role)
const data = ref<Bahan | Resep | Menu>()
const error = ref(''),
  loading = ref(true),
  saving = ref(false),
  confirmation = ref(false)
type ReviewDecision = 'Setujui' | 'Tolak'
const bahan = computed(() => (props.kind === 'bahan-baku' ? (data.value as Bahan) : undefined))
const recipe = computed(() =>
  props.kind === 'resep'
    ? (data.value as Resep)
    : props.kind === 'menu'
      ? (data.value as Menu | undefined)?.resep
      : undefined,
)
const menu = computed(() => (props.kind === 'menu' ? (data.value as Menu) : undefined))
const schools = ref<SekolahTujuan[]>([])
const schoolId = ref('')
const editingSchool = ref(false)
const loadingSchools = ref(false)
const savingSchool = ref(false)
const canChangeSchool = computed(
  () =>
    !props.action &&
    !!menu.value?.dapurId &&
    ['Draft', 'Review'].includes(menu.value.status) &&
    canAccess(akunSesi.value?.role, 'reviewMenu'),
)
const showStock = computed(
  () => menu.value?.resep.listOfResepBahan.some((row) => row.stokLayak != null) ?? false,
)
const title = computed(
  () =>
    bahan.value?.nama || (props.kind === 'resep' ? recipe.value?.namaMenu : 'Detail menu siklus'),
)
const canSubmit = computed(() =>
  props.action === 'ajukan'
    ? menu.value?.status === 'Draft'
    : props.action === 'review'
      ? menu.value?.status === 'Review'
      : false,
)
const canDelete = computed(() =>
  bahan.value
    ? bahan.value.status === 'Tersedia' && role.value === 'PETUGAS_SPPG'
    : props.kind === 'resep'
      ? recipe.value?.dapatDiubah && role.value === 'AHLI_GIZI'
      : ['Draft', 'Review'].includes(menu.value?.status || '') &&
        ['AHLI_GIZI', 'KEPALA_SPPG'].includes(role.value ?? ''),
)
async function loadDetail() {
  error.value = ''
  try {
    data.value = await api<Bahan | Resep | Menu>(`/${props.kind}/${route.params.id}`)
  } catch (e) {
    if (props.action && e instanceof ApiError && e.status === 403) {
      await router.replace({ name: 'akses-ditolak' })
    } else {
      error.value = errorMessage(e)
    }
  } finally {
    loading.value = false
  }
}
onMounted(async () => {
  await loadDetail()
  if (menu.value && !props.action && canDelete.value && route.query.batalkan === '1') {
    confirmation.value = true
  }
})

async function chooseSchool() {
  const current = menu.value
  if (!current?.dapurId) return
  editingSchool.value = true
  loadingSchools.value = true
  schools.value = []
  schoolId.value = ''
  try {
    const query = new URLSearchParams({ dapurId: current.dapurId })
    schools.value = await api<SekolahTujuan[]>(`/menu/sekolah?${query}`)
    if (schools.value.some((school) => school.id === current.sekolahId)) {
      schoolId.value = current.sekolahId ?? ''
    }
  } catch (e) {
    notice.error(errorMessage(e))
  } finally {
    loadingSchools.value = false
  }
}

async function saveSchool() {
  if (!menu.value || !schoolId.value || savingSchool.value) return
  savingSchool.value = true
  try {
    await api(`/menu/${menu.value.id}/sekolah-tujuan`, 'PUT', { sekolahId: schoolId.value })
    editingSchool.value = false
    notice.success('Sekolah tujuan berhasil diubah.')
    await loadDetail()
  } catch (e) {
    notice.error(errorMessage(e))
  } finally {
    savingSchool.value = false
  }
}
async function remove() {
  if (!data.value || !canDelete.value || saving.value) return
  error.value = ''
  saving.value = true
  try {
    await api(`/${props.kind}/${data.value.id}/delete`, 'DELETE')
    notice.success(
      props.kind === 'menu' ? 'Menu berhasil dibatalkan.' : 'Data berhasil dinonaktifkan.',
    )
    await router.push(halamanEntitas(props.kind))
  } catch (e) {
    notice.error(errorMessage(e))
    confirmation.value = false
  } finally {
    saving.value = false
  }
}
async function process(keputusan?: ReviewDecision) {
  if (!menu.value || !canSubmit.value || saving.value) return
  const action = props.action
  if (action === 'review' && !keputusan) return
  const { id } = menu.value
  saving.value = true
  try {
    await api(`/menu/${action}`, 'PUT', { id, keputusan })
    notice.success(
      action === 'ajukan'
        ? 'Menu berhasil diajukan untuk Review.'
        : keputusan === 'Setujui'
          ? 'Menu berhasil disetujui.'
          : 'Menu berhasil ditolak.',
    )
    await router.replace(`/mbg1/menu-siklus/${id}`)
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) await router.replace({ name: 'akses-ditolak' })
    else if (!(e instanceof ApiError && e.status === 401)) notice.error(errorMessage(e))
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <RouterLink
    class="back-link"
    :to="action ? `/mbg1/menu-siklus/${route.params.id}` : halamanEntitas(kind)"
    >← {{ action ? 'Kembali ke detail menu' : 'Kembali ke daftar' }}</RouterLink
  >
  <p v-if="loading" role="status">Memuat detail…</p>
  <div v-if="error" class="simbg-alert error" data-tone="danger" role="alert">{{ error }}</div>
  <template v-if="data">
    <div class="page-heading">
      <div>
        <p class="eyebrow">{{ kind.toUpperCase() }} / {{ data.id }}</p>
        <h1>
          {{
            action === 'ajukan'
              ? 'Ajukan menu siklus'
              : action === 'review'
                ? 'Tinjau menu siklus'
                : title
          }}
        </h1>
        <p v-if="recipe">{{ recipe.kelompokSasaran.nama }} · {{ recipe.waktuMakan }}</p>
      </div>
      <StatusBadge :status="data.status" />
    </div>
    <section v-if="bahan" class="simbg-card detail-panel">
      <h2>Informasi bahan baku</h2>
      <dl class="detail-grid">
        <div>
          <dt>ID bahan</dt>
          <dd class="mono">{{ bahan.id }}</dd>
        </div>
        <div>
          <dt>Kategori</dt>
          <dd>{{ bahan.kategori }}</dd>
        </div>
        <div>
          <dt>Satuan</dt>
          <dd>{{ bahan.satuan }}</dd>
        </div>
        <div>
          <dt>Harga per satuan</dt>
          <dd>{{ rupiah(bahan.hargaPerSatuan) }}</dd>
        </div>
        <div>
          <dt>Kalori per satuan</dt>
          <dd>{{ number(bahan.kaloriPerSatuan) }} kkal</dd>
        </div>
        <div>
          <dt>Protein per satuan</dt>
          <dd>{{ number(bahan.proteinPerSatuan) }} g</dd>
        </div>
        <div>
          <dt>Lemak per satuan</dt>
          <dd>{{ number(bahan.lemakPerSatuan) }} g</dd>
        </div>
        <div>
          <dt>Karbohidrat per satuan</dt>
          <dd>{{ number(bahan.karbohidratPerSatuan) }} g</dd>
        </div>
      </dl>
    </section>
    <section v-if="menu" class="simbg-card detail-panel">
      <h2>Jadwal pelaksanaan</h2>
      <dl class="detail-grid">
        <div>
          <dt>Kelompok sasaran</dt>
          <dd>{{ menu.kelompokSasaran.nama }}</dd>
        </div>
        <div>
          <dt>Tanggal</dt>
          <dd>{{ menu.tanggal }}</dd>
        </div>
        <div>
          <dt>Waktu makan</dt>
          <dd>{{ menu.resep.waktuMakan }}</dd>
        </div>
        <div>
          <dt>Sekolah tujuan</dt>
          <dd>{{ menu.namaSekolah?.trim() || '-' }}</dd>
        </div>
        <div>
          <dt>Resep</dt>
          <dd>
            <RouterLink
              v-if="canAccess(akunSesi?.role, 'readResep')"
              :to="`/mbg1/resep/${menu.resepId}`"
              >{{ menu.resep.namaMenu }} ↗</RouterLink
            >
            <template v-else>{{ menu.resep.namaMenu }}</template>
          </dd>
        </div>
        <div>
          <dt>Target penerima</dt>
          <dd>{{ number(menu.targetPenerima) }} orang</dd>
        </div>
      </dl>
      <div v-if="canChangeSchool" class="form-actions">
        <button
          v-if="!editingSchool"
          type="button"
          class="simbg-button"
          data-variant="secondary"
          @click="chooseSchool"
        >
          Ubah Sekolah Tujuan
        </button>
        <form v-else @submit.prevent="saveSchool">
          <label class="simbg-field">
            Sekolah tujuan baru
            <select
              class="simbg-input"
              v-model="schoolId"
              :disabled="!schools.length || savingSchool"
              required
            >
              <option value="" disabled>
                {{ loadingSchools ? 'Memuat sekolah…' : 'Pilih sekolah tujuan' }}
              </option>
              <option v-for="school in schools" :key="school.id" :value="school.id">
                {{ school.namaSekolah }}
              </option>
            </select>
          </label>
          <div class="form-actions">
            <button
              type="button"
              class="simbg-button"
              data-variant="secondary"
              :disabled="loadingSchools || savingSchool"
              @click="editingSchool = false"
            >
              Batal
            </button>
            <button
              type="submit"
              class="simbg-button"
              :disabled="!schoolId || schoolId === menu.sekolahId || savingSchool"
            >
              {{ savingSchool ? 'Menyimpan…' : 'Simpan Sekolah' }}
            </button>
          </div>
        </form>
      </div>
      <div class="total-panel">
        <span>Total biaya hari tersebut</span><strong>{{ rupiah(menu.totalBiaya) }}</strong>
      </div>
    </section>
    <template v-if="recipe"
      ><section class="simbg-card detail-panel">
        <div class="simbg-card-header panel-heading">
          <h2>{{ kind === 'menu' ? 'Kalkulasi resep' : 'Informasi resep' }}</h2>
          <span class="simbg-badge" data-tone="info">{{ recipe.targetPorsi }} porsi / resep</span>
        </div>
        <p class="description">{{ recipe.deskripsi }}</p>
        <TargetGizi :kelompok="recipe.kelompokSasaran" /><NutritionSummary :resep="recipe" />
        <p class="muted">
          Pagu biaya: Rp13.000,00 per porsi. Nilai kalkulasi menggunakan snapshot resep.
        </p>
        <p
          v-if="kind === 'resep' && !recipe.dapatDiubah && recipe.status !== 'Nonaktif'"
          class="simbg-alert info"
          data-tone="info"
        >
          Resep dikunci karena sudah dipakai pada menu yang disetujui.
        </p>
      </section>
      <section class="simbg-card detail-panel">
        <h2>Bahan penyusun resep</h2>
        <div class="simbg-table-wrap">
          <table class="simbg-table">
            <thead>
              <tr>
                <th>Nama bahan</th>
                <th>Jumlah</th>
                <th>Satuan</th>
                <th>Harga / satuan</th>
                <th>Subtotal</th>
                <th v-if="showStock">Stok layak</th>
                <th v-if="showStock">Kondisi stok</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in recipe.listOfResepBahan" :key="row.id">
                <td>
                  <RouterLink
                    v-if="canAccess(akunSesi?.role, 'readBahanDetail')"
                    :to="`/mbg1/bahan-baku/${row.bahanId}`"
                    >{{ row.namaBahan }}</RouterLink
                  >
                  <template v-else>{{ row.namaBahan }}</template>
                </td>
                <td>{{ number(row.jumlah) }}</td>
                <td>{{ row.satuan }}</td>
                <td>{{ rupiah(row.hargaPerSatuan) }}</td>
                <td>{{ rupiah(row.subtotal) }}</td>
                <td v-if="showStock">
                  {{ row.stokLayak == null ? '-' : number(row.stokLayak) }}
                </td>
                <td v-if="showStock">
                  {{
                    row.kondisiStok === 'STOK_RENDAH'
                      ? 'Stok rendah'
                      : row.kondisiStok === 'AMAN'
                        ? 'Aman'
                        : '-'
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="recipe.status === 'Nonaktif'" class="muted">
          Subtotal memakai harga bahan terkini; biaya per porsi tetap memakai snapshot resep.
        </p>
      </section></template
    >
    <section v-if="action" class="simbg-card detail-panel">
      <h2>{{ action === 'ajukan' ? 'Konfirmasi pengajuan' : 'Keputusan peninjauan' }}</h2>
      <p v-if="!canSubmit" class="simbg-alert info" data-tone="info">
        Status menu saat ini tidak mendukung tindakan ini.
      </p>
      <p v-else-if="action === 'ajukan'">
        Ajukan menu ini kepada Kepala SPPG? Status akan berubah dari Draft menjadi Review.
      </p>
      <p v-if="saving" role="status">Menyimpan…</p>
      <div class="form-actions">
        <RouterLink
          v-if="!saving"
          class="simbg-button"
          data-variant="secondary"
          :to="`/mbg1/menu-siklus/${data.id}`"
        >
          Batal
        </RouterLink>
        <template v-if="canSubmit">
          <button
            v-if="action === 'ajukan'"
            class="simbg-button"
            :disabled="saving"
            type="button"
            @click="process()"
          >
            Ajukan
          </button>
          <template v-else>
            <button
              class="simbg-button"
              data-variant="danger"
              :disabled="saving"
              type="button"
              @click="process('Tolak')"
            >
              Tolak
            </button>
            <button
              class="simbg-button"
              :disabled="saving"
              type="button"
              @click="process('Setujui')"
            >
              Setujui
            </button>
          </template>
        </template>
      </div>
    </section>
    <section class="simbg-card detail-panel">
      <dl class="detail-grid timestamps">
        <div>
          <dt>Dibuat</dt>
          <dd>{{ dateTime(data.createdAt) }}</dd>
        </div>
        <div>
          <dt>Terakhir diubah</dt>
          <dd>{{ dateTime(data.updatedAt) }}</dd>
        </div>
        <div v-if="data.deletedAt">
          <dt>Dinonaktifkan / dibatalkan</dt>
          <dd>{{ dateTime(data.deletedAt) }}</dd>
        </div>
      </dl>
      <div v-if="!action" class="form-actions">
        <RouterLink class="simbg-button" data-variant="secondary" :to="halamanEntitas(kind)"
          >Kembali</RouterLink
        ><template v-if="bahan?.status === 'Tersedia' && role === 'PETUGAS_SPPG'"
          ><RouterLink class="simbg-button" :to="`/mbg1/bahan-baku/${data.id}/update`"
            >Ubah Bahan</RouterLink
          ></template
        ><template v-if="kind === 'resep' && recipe?.dapatDiubah && role === 'AHLI_GIZI'"
          ><RouterLink
            class="simbg-button"
            data-variant="secondary"
            :to="`/mbg1/resep/${data.id}/update-bahan`"
            >Ubah Bahan</RouterLink
          ><RouterLink class="simbg-button" :to="`/mbg1/resep/${data.id}/update`"
            >Ubah Resep</RouterLink
          ></template
        ><RouterLink
          v-if="menu?.status === 'Draft' && role === 'AHLI_GIZI'"
          class="simbg-button"
          :to="`/mbg1/menu-siklus/${data.id}/ajukan`"
          >Ajukan</RouterLink
        ><RouterLink
          v-if="menu?.status === 'Review' && role === 'KEPALA_SPPG'"
          class="simbg-button"
          :to="`/mbg1/menu-siklus/${data.id}/review`"
          >Tinjau</RouterLink
        ><button
          v-if="canDelete"
          class="simbg-button"
          data-variant="danger"
          :disabled="saving"
          @click="confirmation = true"
        >
          {{
            kind === 'menu'
              ? 'Batalkan Menu'
              : kind === 'resep'
                ? 'Nonaktifkan Resep'
                : 'Nonaktifkan Bahan'
          }}
        </button>
      </div>
    </section>
  </template>
  <Teleport defer to="#mbg1-dialogs"
    ><div
      v-if="confirmation"
      class="modal-backdrop"
      @click.self="!saving && (confirmation = false)"
      @keydown.esc="!saving && (confirmation = false)"
    >
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <p class="eyebrow">KONFIRMASI</p>
        <h2 id="confirm-title">
          {{ kind === 'menu' ? 'Batalkan menu ini?' : 'Nonaktifkan data ini?' }}
        </h2>
        <p>Data tetap tersimpan sebagai riwayat. Tindakan ini bersifat final.</p>
        <div class="form-actions">
          <button
            class="simbg-button"
            data-variant="secondary"
            :disabled="saving"
            autofocus
            @click="confirmation = false"
          >
            Batal</button
          ><button class="simbg-button" data-variant="danger" :disabled="saving" @click="remove">
            {{ saving ? 'Memproses…' : 'Ya, lanjutkan' }}
          </button>
        </div>
      </section>
    </div></Teleport
  >
</template>

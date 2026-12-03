<script setup lang="ts">
import { halamanEntitas } from '../services/routes'
import { computed, onMounted, reactive, ref } from 'vue'
import type { ConfigColumns } from 'datatables.net'
import type { Bahan, Resep, Menu, Kelompok, Kind } from '../types'
import { api, errorMessage, kategori, number, rupiah } from '../services/api'
import { canAccess } from '../services/access'
import { statusTone } from '../services/status'
import { akunSesi } from '../../../shared/session'
import DataGrid from '../components/DataGrid.vue'

const props = defineProps<{ kind: Kind }>()
const createButtonRole: Record<Exclude<Kind, 'menu'>, string> = {
  'bahan-baku': 'PETUGAS_SPPG',
  resep: 'AHLI_GIZI',
}
const canCreate = computed(() => {
  const role = akunSesi.value?.role
  return props.kind === 'menu'
    ? canAccess(role, 'writeMenu')
    : role === createButtonRole[props.kind]
})
type Row = Bahan & Resep & Menu
const rows = ref<Row[]>([])
const groups = ref<Kelompok[]>([])
const error = ref('')
const loading = ref(true)
const filters = reactive({
  name: '',
  category: '',
  status: '',
  group: '',
  min: '',
  max: '',
  from: '',
  until: '',
})
const title = computed(
  () => ({ 'bahan-baku': 'Bahan baku', resep: 'Resep menu', menu: 'Menu siklus' })[props.kind],
)
const description = computed(
  () =>
    ({
      'bahan-baku': 'Master bahan pangan, harga, dan kandungan gizi.',
      resep: 'Resep untuk memenuhi kebutuhan gizi setiap kelompok sasaran.',
      menu: 'Jadwal menu harian dan alur persetujuan Kepala SPPG.',
    })[props.kind],
)
const statuses = computed(() =>
  props.kind === 'resep'
    ? ['Layak', 'Perlu Revisi', 'Tidak Layak']
    : ['Draft', 'Review', 'Disetujui', 'Ditolak', 'Kedaluwarsa'],
)
const revision = computed(() => JSON.stringify(filters))
const escape = (value: unknown) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!,
  )
const textColumn = (data: string, title: string): ConfigColumns => ({
  data,
  title,
  render: (value: unknown, type: string) => (type === 'display' ? escape(value) : value),
})
const moneyColumn = (data: string, title: string): ConfigColumns => ({
  data,
  title,
  render: (value: number, type: string) => (type === 'display' ? escape(rupiah(value)) : value),
})
const columns = computed<ConfigColumns[]>(() => {
  const common: ConfigColumns[] = [
    {
      title: 'No.',
      data: null,
      orderable: false,
      searchable: false,
      render: (_value: unknown, _type: string, _row: unknown, meta: { row: number }) =>
        meta.row + 1,
    },
    textColumn('id', 'ID'),
  ]
  if (props.kind === 'bahan-baku')
    common.push(
      textColumn('nama', 'Nama'),
      textColumn('kategori', 'Kategori'),
      textColumn('satuan', 'Satuan'),
      moneyColumn('hargaPerSatuan', 'Harga / satuan'),
    )
  if (props.kind === 'resep')
    common.push(
      textColumn('kelompokSasaran.nama', 'Kelompok sasaran'),
      textColumn('namaMenu', 'Nama menu'),
      textColumn('waktuMakan', 'Waktu makan'),
      textColumn('targetPorsi', 'Target porsi'),
      moneyColumn('biayaPerPorsi', 'Biaya / porsi'),
    )
  if (props.kind === 'menu')
    common.push(
      textColumn('kelompokSasaran.nama', 'Kelompok sasaran'),
      textColumn('tanggal', 'Tanggal'),
      textColumn('resep.namaMenu', 'Nama menu'),
      {
        ...textColumn('namaSekolah', 'Sekolah tujuan'),
        render: (value: string | null, type: string) => {
          const name = value?.trim() || '-'
          return type === 'display' ? escape(name) : name
        },
      },
      textColumn('targetPenerima', 'Penerima'),
      moneyColumn('resep.biayaPerPorsi', 'Biaya / porsi'),
    )
  common.push({
    data: 'status',
    title: 'Status',
    render: (status: string, type: string) =>
      type !== 'display'
        ? status
        : `<span class="simbg-badge" data-tone="${statusTone(status)}">${escape(status)}</span>`,
  })
  if (props.kind !== 'bahan-baku' || canAccess(akunSesi.value?.role, 'readBahanDetail')) {
    common.push({
      data: 'id',
      title: 'Aksi',
      orderable: false,
      render: (id: string, type: string, row: Row) => {
        if (type !== 'display') return id
        const path = `${halamanEntitas(props.kind)}/${encodeURIComponent(id)}`
        const detail = `<a data-route href="${path}" class="table-link">Detail ↗</a>`
        const canCancel =
          props.kind === 'menu' &&
          ['Draft', 'Review'].includes(row.status) &&
          ['AHLI_GIZI', 'KEPALA_SPPG'].includes(akunSesi.value?.role ?? '')
        return canCancel
          ? `${detail} · <a data-route href="${path}?batalkan=1" class="table-link">Batalkan</a>`
          : detail
      },
    })
  }
  return common
})
function filter(value: unknown) {
  const row = value as Row
  if (!row) return false
  const cost = props.kind === 'bahan-baku' ? row.hargaPerSatuan : row.biayaPerPorsi
  if (
    filters.name &&
    !row.nama.toLocaleLowerCase().includes(filters.name.toLocaleLowerCase().trim())
  )
    return false
  if (filters.category && row.kategori !== filters.category) return false
  if (filters.status && row.status !== filters.status) return false
  if (filters.group && row.kelompokSasaranId !== filters.group) return false
  if (props.kind !== 'menu' && filters.min !== '' && cost < Number(filters.min)) return false
  if (props.kind !== 'menu' && filters.max !== '' && cost > Number(filters.max)) return false
  if (filters.from && row.tanggal < filters.from) return false
  if (filters.until && row.tanggal > filters.until) return false
  return true
}
function reset() {
  Object.keys(filters).forEach((key) => (filters[key as keyof typeof filters] = ''))
}
async function load() {
  error.value = ''
  loading.value = true
  try {
    ;[rows.value, groups.value] = await Promise.all([
      api<Row[]>(`/${props.kind}`),
      api<Kelompok[]>('/kelompok'),
    ])
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">
        DAPUR & MENU /
        {{ kind === 'bahan-baku' ? 'MASTER DATA' : 'PERENCANAAN' }}
      </p>
      <h1>{{ title }}</h1>
      <p>{{ description }}</p>
    </div>
    <div class="actions">
      <RouterLink
        v-if="kind === 'menu' && canAccess(akunSesi?.role, 'readStatistik')"
        class="simbg-button"
        data-variant="secondary"
        to="/mbg1/statistik"
        >Statistik</RouterLink
      ><RouterLink
        v-if="canCreate"
        class="simbg-button"
        :to="`${halamanEntitas(kind)}/create`"
        >+ Tambah
        {{ kind === 'bahan-baku' ? 'bahan' : kind === 'resep' ? 'resep' : 'menu' }}
        baru</RouterLink
      >
    </div>
  </div>
  <div v-if="error" class="simbg-alert error" data-tone="danger" role="alert">
    {{ error }} <button @click="load">Coba lagi</button>
  </div>
  <p v-if="loading" role="status">Memuat {{ title.toLowerCase() }}…</p>
  <section v-else-if="!error" class="simbg-card">
    <div class="simbg-card-header panel-heading">
      <h2>Daftar {{ title.toLowerCase() }}</h2>
      <span class="simbg-badge" data-tone="info">{{ number(rows.length) }} data</span>
    </div>
    <div class="filters">
      <template v-if="kind === 'bahan-baku'"
        ><label class="simbg-field"
          >Nama bahan<input
            class="simbg-input"
            v-model="filters.name"
            placeholder="Cari nama bahan…" /></label
        ><label class="simbg-field"
          >Kategori<select class="simbg-input" v-model="filters.category">
            <option value="">Semua kategori</option>
            <option v-for="k in kategori" :key="k">{{ k }}</option>
          </select></label
        ></template
      >
      <template v-else
        ><label class="simbg-field"
          >Status<select class="simbg-input" v-model="filters.status">
            <option value="">Semua status</option>
            <option v-for="s in statuses" :key="s">{{ s }}</option>
          </select></label
        ><label class="simbg-field"
          >Kelompok sasaran<select class="simbg-input" v-model="filters.group">
            <option value="">Semua kelompok</option>
            <option v-for="g in groups" :key="g.id" :value="g.id">
              {{ g.kode }} · {{ g.nama }}
            </option>
          </select></label
        ></template
      >
      <template v-if="kind !== 'menu'"
        ><label class="simbg-field"
          >{{ kind === 'bahan-baku' ? 'Harga' : 'Biaya' }} minimum<input
            class="simbg-input"
            v-model="filters.min"
            type="number"
            min="0"
            step="any"
            placeholder="Rp 0" /></label
        ><label class="simbg-field"
          >{{ kind === 'bahan-baku' ? 'Harga' : 'Biaya' }} maksimum<input
            class="simbg-input"
            v-model="filters.max"
            type="number"
            min="0"
            step="any"
            placeholder="Tanpa batas" /></label
      ></template>
      <template v-else
        ><label class="simbg-field"
          >Dari tanggal<input class="simbg-input" v-model="filters.from" type="date" /></label
        ><label class="simbg-field"
          >Sampai tanggal<input class="simbg-input" v-model="filters.until" type="date" /></label
      ></template>
      <button class="simbg-button reset" data-variant="secondary" @click="reset">Reset</button>
    </div>
    <DataGrid
      :rows="rows"
      :columns="columns"
      :filter="filter"
      :revision="revision"
      :order="kind === 'menu' ? [[3, 'desc']] : [[1, 'asc']]"
    />
  </section>
</template>

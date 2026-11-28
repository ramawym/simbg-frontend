<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { pengirimanService, referensiService } from '../services/api'
import PageHeader from '../components/PageHeader.vue'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const submitting = ref(false)
const error = ref('')
const record = ref<any>()
const couriers = ref<any[]>([])
const form = ref({ kurirId: '', waktuBerangkat: '', alasan: '' })
const confirm = ref(false)
let revision = 0

const berangkat = computed(() => route.path.endsWith('/berangkat'))
const detailPath = computed(() => '/mbg3/pengiriman/' + route.params.id)
const eligible = computed(() =>
  berangkat.value
    ? record.value?.status === 'Dijadwalkan' && record.value?.statusJadwal === 'Final'
    : record.value?.status === 'Dalam Perjalanan',
)
const waktuWib = computed(() =>
  form.value.waktuBerangkat ? form.value.waktuBerangkat + ':00+07:00' : '',
)
const batasTiba = computed(() => {
  const start = Date.parse(waktuWib.value)
  if (!Number.isFinite(start)) return ''
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(start + 240 * 60 * 1000) + ' WIB'
})

watch(
  () => route.fullPath,
  async () => {
    const request = ++revision
    loading.value = true
    error.value = ''
    record.value = undefined
    couriers.value = []
    form.value = { kurirId: '', waktuBerangkat: '', alasan: '' }
    confirm.value = false
    try {
      const data = await pengirimanService.detail(String(route.params.id))
      if (request !== revision) return
      record.value = data
      if (berangkat.value && eligible.value) {
        const options = await referensiService.kurir()
        if (request === revision) couriers.value = options
      }
    } catch (e) {
      if (request === revision) {
        error.value = e instanceof Error ? e.message : 'Data pengiriman tidak dapat dimuat.'
      }
    } finally {
      if (request === revision) loading.value = false
    }
  },
  { immediate: true },
)

async function submit() {
  if (!eligible.value || submitting.value) return
  submitting.value = true
  error.value = ''
  const id = String(route.params.id)
  const path = detailPath.value
  try {
    if (berangkat.value) {
      await pengirimanService.berangkat({ id, kurirId: form.value.kurirId, waktuBerangkat: waktuWib.value })
    } else {
      await pengirimanService.gagal({ id, alasan: form.value.alasan.trim() })
    }
    await router.push({
      path,
      state: {
        pengirimanFeedback: berangkat.value
          ? 'Pengiriman berhasil diberangkatkan.'
          : 'Pengiriman berhasil ditandai gagal.',
      },
    })
  } catch (e) {
    confirm.value = false
    error.value = e instanceof Error ? e.message : 'Aksi pengiriman gagal.'
  } finally {
    submitting.value = false
  }
}

function review() {
  if (!eligible.value || submitting.value) return
  error.value = ''
  if (berangkat.value) {
    void submit()
    return
  }
  if (!form.value.alasan.trim()) {
    error.value = 'Alasan kegagalan wajib diisi.'
    return
  }
  confirm.value = true
}
</script>

<template>
  <PageHeader
    :back-to="detailPath"
    :title="berangkat ? 'Berangkatkan Pengiriman' : 'Tandai Pengiriman Gagal'"
    :subtitle="'ID pengiriman ' + route.params.id"
  />
  <p v-if="error" role="alert" class="simbg-alert mb-4" data-tone="danger">{{ error }}</p>
  <div v-if="loading" class="simbg-card p-8 text-center text-sm text-simbg-muted" role="status">
    Memuat data…
  </div>
  <template v-else-if="record && eligible">
    <dl class="mb-4 grid gap-3 rounded-xl bg-slate-100 p-4 text-sm sm:grid-cols-2">
      <div>
        <dt class="font-semibold">Jadwal</dt>
        <dd>{{ record.jadwalId }} · {{ record.tanggalDistribusi }}</dd>
      </div>
      <div>
        <dt class="font-semibold">Sekolah</dt>
        <dd>{{ record.namaSekolah || record.sekolahId }}</dd>
      </div>
      <div>
        <dt class="font-semibold">Alamat</dt>
        <dd>{{ record.alamatSekolah || '—' }}</dd>
      </div>
      <div>
        <dt class="font-semibold">Kontak</dt>
        <dd>{{ record.namaKontak || '—' }} · {{ record.teleponKontak || '—' }}</dd>
      </div>
      <div>
        <dt class="font-semibold">Jumlah porsi</dt>
        <dd>{{ record.jumlahPorsiDikirim }}</dd>
      </div>
    </dl>
    <form class="simbg-card grid max-w-2xl gap-4 p-4 sm:p-6" @submit.prevent="review">
      <label v-if="berangkat" class="simbg-field">
        Kurir
        <select class="simbg-input" v-model="form.kurirId" required>
          <option value="">Pilih kurir</option>
          <option v-for="k in couriers" :key="k.id" :value="k.id">
            {{ k.nama }} · {{ k.jenisKendaraan }} · {{ k.platNomor }}
          </option>
        </select>
      </label>
      <label v-if="berangkat" class="simbg-field">
        Waktu berangkat (WIB)
        <input class="simbg-input" v-model="form.waktuBerangkat" type="datetime-local" required />
      </label>
      <p v-if="berangkat && batasTiba" class="text-sm text-simbg-muted">
        Perkiraan batas tiba
        <strong>{{ batasTiba }}</strong>
      </p>
      <label v-if="!berangkat" class="simbg-field">
        Alasan kegagalan
        <textarea class="simbg-input" v-model="form.alasan" required rows="3" />
      </label>
      <div class="flex gap-2">
        <button class="simbg-button" :data-variant="berangkat ? undefined : 'danger'" :disabled="submitting">
          {{ submitting ? 'Menyimpan…' : berangkat ? 'Berangkatkan' : 'Tandai Gagal' }}
        </button>
        <RouterLink class="simbg-button" data-variant="secondary" :to="detailPath">Batal</RouterLink>
      </div>
    </form>
  </template>
  <p v-else-if="record" class="simbg-alert" data-tone="warning">
    Status pengiriman saat ini tidak mengizinkan aksi ini.
  </p>

  <div
    v-if="confirm"
    class="simbg-scroll fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-simbg-primary/50 p-4"
    data-scroll-theme="dark"
  >
    <section
      class="simbg-card w-full max-w-lg p-4 shadow-lg sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="konfirmasi-gagal"
    >
      <h2 id="konfirmasi-gagal" class="text-lg font-semibold text-simbg-primary">Konfirmasi tandai gagal</h2>
      <p class="mt-3 text-sm">Pengiriman {{ record?.id }} akan ditandai Gagal.</p>
      <p class="mt-2 text-sm">
        <b>Alasan:</b>
        {{ form.alasan }}
      </p>
      <div class="mt-5 flex flex-wrap justify-end gap-2 border-t border-simbg-border pt-4">
        <button class="simbg-button" data-variant="secondary" :disabled="submitting" @click="confirm = false">
          Batal
        </button>
        <button class="simbg-button" data-variant="danger" :disabled="submitting" @click="submit">
          {{ submitting ? 'Menyimpan…' : 'Ya, Tandai Gagal' }}
        </button>
      </div>
    </section>
  </div>
</template>

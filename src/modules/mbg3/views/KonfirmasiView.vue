<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { akunSesi } from '../services/session'
import { konfirmasiService } from '../services/api'
import { ApiError } from '../services/apiClient'
import PageHeader from '../components/PageHeader.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { useAutoDismiss } from '../composables/useAutoDismiss'
const route = useRoute()
const id = ref(typeof route.query.id === 'string' ? route.query.id : ''),
  code = ref(''),
  preview = ref<any>(),
  loading = ref(false),
  error = ref(''),
  form = ref<any>({ jenisKonfirmasi: 'TERIMA', kondisiPenerimaan: 'BAIK' }),
  showReview = ref(false),
  result = ref<any>()
useAutoDismiss(error)
const sent = computed(() => Number(preview.value?.jumlahPorsiDikirim || 0)),
  departed = computed(() => new Date(preview.value?.waktuBerangkat || 0).getTime()),
  deadline = computed(() =>
    new Date(preview.value?.batasWaktuTiba || departed.value + 240 * 60000).getTime(),
  ),
  receivedAt = computed(() =>
    form.value.waktuDiterima ? Date.parse(localOffsetIso(form.value.waktuDiterima)) : NaN,
  ),
  expired = computed(() => Number.isFinite(receivedAt.value) && receivedAt.value > deadline.value),
  tooEarly = computed(() => Number.isFinite(receivedAt.value) && receivedAt.value < departed.value),
  accepted = computed(() =>
    form.value.jenisKonfirmasi === 'TOLAK' ? 0 : Number(form.value.jumlahPorsiDiterima || 0),
  ),
  finalStatus = computed(() =>
    expired.value
      ? 'Kedaluwarsa'
      : form.value.jenisKonfirmasi === 'TOLAK'
        ? 'Ditolak'
        : accepted.value < sent.value
          ? 'Diterima Sebagian'
          : 'Diterima',
  ),
  waste = computed(() => Math.max(0, sent.value - (expired.value ? 0 : accepted.value))),
  elapsed = computed(() => Math.max(0, Math.round((receivedAt.value - departed.value) / 60000))),
  needsNote = computed(
    () => !expired.value && (form.value.jenisKonfirmasi === 'TOLAK' || accepted.value < sent.value),
  )
function message(e: unknown) {
  return e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Terjadi kesalahan.'
}
function relationName(value: unknown, ...keys: string[]) {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    for (const key of keys) if (typeof record[key] === 'string') return record[key]
  }
  return ''
}
async function check() {
  loading.value = true
  error.value = ''
  try {
    preview.value = await konfirmasiService.cek({
      id: id.value.trim(),
      kodeKonfirmasi: code.value.trim().toUpperCase(),
    })
    form.value = {
      jenisKonfirmasi: 'TERIMA',
      kondisiPenerimaan: 'BAIK',
      jumlahPorsiDiterima: Number(preview.value?.jumlahPorsiDikirim || 0),
      waktuDiterima: '',
      namaPenerimaSekolah: akunSesi.value?.nama || '',
      catatanPenerimaan: '',
    }
  } catch (e) {
    error.value = message(e)
  } finally {
    loading.value = false
  }
}
function review() {
  error.value = ''
  if (!form.value.waktuDiterima) return (error.value = 'Waktu diterima wajib diisi.')
  if (!form.value.namaPenerimaSekolah?.trim())
    return (error.value = 'Nama penerima wajib diisi.')
  if (tooEarly.value)
    return (error.value = 'Waktu diterima tidak boleh lebih awal dari waktu berangkat.')
  if (!expired.value) {
    if (
      form.value.jenisKonfirmasi === 'TERIMA' &&
      (!Number.isInteger(accepted.value) || accepted.value < 1 || accepted.value > sent.value)
    )
      return (error.value = `Jumlah porsi harus antara 1 dan ${sent.value}.`)
    if (form.value.jenisKonfirmasi === 'TERIMA' && form.value.kondisiPenerimaan === 'RUSAK')
      return (error.value = 'Kondisi Rusak hanya dapat dipilih untuk konfirmasi Tolak.')
    if (needsNote.value && !form.value.catatanPenerimaan?.trim())
      return (error.value = 'Catatan penerimaan wajib diisi untuk status sebagian atau ditolak.')
  }
  showReview.value = true
}
function localOffsetIso(local: string) {
  return (local.length === 16 ? local + ':00' : local) + '+07:00'
}
async function submit() {
  loading.value = true
  error.value = ''
  try {
    result.value = await konfirmasiService.submit({
      id: preview.value.id,
      kodeKonfirmasi: code.value.trim().toUpperCase(),
      waktuDiterima: localOffsetIso(form.value.waktuDiterima),
      jenisKonfirmasi: form.value.jenisKonfirmasi,
      jumlahPorsiDiterima: expired.value ? 0 : accepted.value,
      kondisiPenerimaan: expired.value ? undefined : form.value.kondisiPenerimaan,
      namaPenerimaSekolah: form.value.namaPenerimaSekolah.trim(),
      catatanPenerimaan: form.value.catatanPenerimaan?.trim() || undefined,
    })
    showReview.value = false
  } catch (e) {
    error.value = message(e)
    showReview.value = false
  } finally {
    loading.value = false
  }
}
function reset() {
  id.value = ''
  code.value = ''
  preview.value = undefined
  result.value = undefined
  form.value = { jenisKonfirmasi: 'TERIMA', kondisiPenerimaan: 'BAIK' }
  error.value = ''
}
</script>
<template>
  <div class="mx-auto max-w-3xl">
    <PageHeader title="Konfirmasi Penerimaan" />
    <section v-if="result" class="simbg-card p-4 sm:p-6">
      <div class="simbg-alert" data-tone="success">
        Konfirmasi untuk pengiriman
        <b>{{ preview?.id }}</b>
        berhasil disimpan.
      </div>
      <dl class="mt-5 grid gap-4 sm:grid-cols-3">
        <div class="rounded-lg bg-simbg-canvas p-4">
          <dt class="text-sm text-simbg-muted">Status akhir</dt>
          <dd class="mt-2"><StatusBadge :status="result?.status || finalStatus" /></dd>
        </div>
        <div class="rounded-lg bg-simbg-canvas p-4">
          <dt class="text-sm text-simbg-muted">Lama perjalanan</dt>
          <dd class="mt-2 font-semibold">{{ Math.floor(elapsed / 60) }} jam {{ elapsed % 60 }} menit</dd>
        </div>
        <div class="rounded-lg bg-simbg-canvas p-4">
          <dt class="text-sm text-simbg-muted">Porsi terbuang</dt>
          <dd class="mt-2 font-semibold">{{ waste.toLocaleString('id-ID') }}</dd>
        </div>
      </dl>
      <button class="simbg-button mt-5" @click="reset">Konfirmasi pengiriman lain</button>
    </section>
    <template v-else>
      <ol class="mb-5 flex flex-wrap gap-4 border-b border-simbg-border text-sm sm:gap-6">
        <li
          v-for="(label, i) in ['Cek pengiriman', 'Isi penerimaan']"
          :key="label"
          class="-mb-px border-b-2 pb-2 font-medium"
          :class="
            i === (preview ? 1 : 0)
              ? 'border-simbg-primary text-simbg-primary'
              : 'border-transparent text-simbg-muted'
          "
          :aria-current="i === (preview ? 1 : 0) ? 'step' : undefined"
        >
          {{ i + 1 }}. {{ label }}
        </li>
      </ol>
      <div v-if="error" class="simbg-alert mb-4" data-tone="danger" role="alert">
        {{ error }}
      </div>
      <form
        v-if="!preview"
        class="simbg-card grid max-w-3xl gap-4 p-4 sm:grid-cols-2 sm:p-6"
        @submit.prevent="check"
      >
        <label class="simbg-field">
          ID Pengiriman
          <input class="simbg-input" v-model="id" required placeholder="PGR0001" />
        </label>
        <label class="simbg-field">
          Kode konfirmasi
          <input
            v-model="code"
            required
            maxlength="6"
            class="simbg-input uppercase tracking-widest"
            placeholder="K7Q2MX"
            @input="code = code.toUpperCase()"
          />
        </label>
        <button class="simbg-button sm:col-span-2" :disabled="loading">
          {{ loading ? 'Memeriksa…' : 'Cek Pengiriman' }}
        </button>
      </form>
      <div v-else class="space-y-4">
        <section class="simbg-card p-4 sm:p-6">
          <h2 class="mb-4 font-semibold">Ringkasan pengiriman</h2>
          <dl class="grid gap-3 sm:grid-cols-2">
            <div
              v-for="[label, value] in [
                [
                  'Sekolah',
                  preview.namaSekolah ||
                    relationName(preview.sekolah, 'namaSekolah', 'nama') ||
                    preview.sekolahId,
                ],
                [
                  'Dapur',
                  preview.namaDapur || relationName(preview.dapur, 'namaDapur', 'nama') || preview.dapurId,
                ],
                ['Kurir', preview.namaKurir || relationName(preview.kurir, 'nama') || '—'],
                ['Jumlah dikirim', sent],
                ['Waktu berangkat', preview.waktuBerangkat],
                ['Batas waktu tiba', preview.batasWaktuTiba],
              ]"
              :key="label"
              class="border-b py-2"
            >
              <dt class="text-xs text-simbg-muted">{{ label }}</dt>
              <dd class="mt-1 text-sm font-medium">{{ value }}</dd>
            </div>
          </dl>
        </section>
        <form class="simbg-card grid max-w-3xl gap-4 p-4 sm:grid-cols-2 sm:p-6" @submit.prevent="review">
          <label class="simbg-field">
            Waktu diterima (WIB)
            <input class="simbg-input" v-model="form.waktuDiterima" type="datetime-local" required />
          </label>
          <label v-if="!expired" class="simbg-field">
            Jenis konfirmasi
            <select class="simbg-input" v-model="form.jenisKonfirmasi">
              <option value="TERIMA">Terima</option>
              <option value="TOLAK">Tolak</option>
            </select>
          </label>
          <div v-if="expired" class="simbg-alert sm:col-span-2" data-tone="warning">
            Melewati batas 240 menit. Status menjadi Kedaluwarsa dengan jumlah diterima 0.
          </div>
          <template v-if="!expired">
            <label class="simbg-field">
              Jumlah porsi diterima
              <input
                class="simbg-input"
                v-model.number="form.jumlahPorsiDiterima"
                type="number"
                min="1"
                :required="form.jenisKonfirmasi === 'TERIMA'"
                :max="sent"
                :disabled="form.jenisKonfirmasi === 'TOLAK'"
              />
            </label>
            <label class="simbg-field">
              Kondisi penerimaan
              <select class="simbg-input" v-model="form.kondisiPenerimaan">
                <option value="BAIK">Baik</option>
                <option value="SEBAGIAN RUSAK">Sebagian Rusak</option>
                <option v-if="form.jenisKonfirmasi === 'TOLAK'" value="RUSAK">Rusak</option>
              </select>
            </label>
          </template>
          <label class="simbg-field">
            Nama penerima
            <input class="simbg-input" v-model="form.namaPenerimaSekolah" required />
          </label>
          <label class="simbg-field sm:col-span-2">
            Catatan penerimaan
            <textarea class="simbg-input" v-model="form.catatanPenerimaan" rows="3" :required="needsNote" />
          </label>
          <div class="flex gap-2 sm:col-span-2">
            <button class="simbg-button">Tinjau Hasil</button>
            <button type="button" class="simbg-button" data-variant="secondary" @click="reset">Ulangi</button>
          </div>
        </form>
      </div>
      <div
        v-if="showReview"
        class="simbg-scroll fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-simbg-primary/50 p-4"
        data-scroll-theme="dark"
      >
        <section
          class="simbg-card w-full max-w-lg p-4 shadow-lg sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rangkuman-konfirmasi"
        >
          <h2 id="rangkuman-konfirmasi" class="text-lg font-semibold text-simbg-primary">
            Rangkuman konfirmasi
          </h2>
          <dl class="mt-4 grid gap-3">
            <div class="flex justify-between">
              <dt>Lama perjalanan</dt>
              <dd>{{ Math.floor(elapsed / 60) }} jam {{ elapsed % 60 }} menit</dd>
            </div>
            <div class="flex justify-between">
              <dt>Status akhir</dt>
              <dd><StatusBadge :status="finalStatus" /></dd>
            </div>
            <div class="flex justify-between">
              <dt>Porsi diterima</dt>
              <dd>{{ expired ? 0 : accepted }}</dd>
            </div>
            <div class="flex justify-between">
              <dt>Porsi terbuang</dt>
              <dd>{{ waste }}</dd>
            </div>
          </dl>
          <div class="mt-5 flex flex-wrap justify-end gap-2 border-t border-simbg-border pt-4">
            <button class="simbg-button" data-variant="secondary" @click="showReview = false">Kembali</button>
            <button class="simbg-button" :disabled="loading" @click="submit">
              {{ loading ? 'Menyimpan…' : 'Simpan Konfirmasi' }}
            </button>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

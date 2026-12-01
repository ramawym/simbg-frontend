<template>
  <MainLayout :breadcrumb="item ? item.namaMenu : 'Detail Pemakaian'">
    <section class="page-heading">
      <div>
        <h1 class="page-title">{{ item?.namaMenu || 'Detail Pemakaian' }}</h1>
        <p class="page-description">Kebutuhan bahan dan status pemakaian produksi.</p>
      </div>
      <div class="heading-actions">
        <router-link to="/mbg4/pemakaian-bahan" class="button button-secondary">← Daftar</router-link>
        <template v-if="isDraft && canAct">
          <button class="button button-primary" @click="showConfirm = true">Konfirmasi</button>
          <button class="button button-danger" @click="showCancel = true">Batalkan</button>
        </template>
      </div>
    </section>

    <div v-if="error" class="alert-message">{{ error }}</div>

    <div v-if="loading" class="content-card loading-card">Memuat detail pemakaian…</div>

    <template v-else-if="item">
      <section class="content-card detail-card">
        <h2 class="card-section-title">Informasi Pemakaian</h2>
        <dl class="info-grid">
          <div class="info-item">
            <dt>ID</dt>
            <dd>{{ item.id }}</dd>
          </div>
          <div class="info-item">
            <dt>Dapur</dt>
            <dd>{{ item.dapur || item.namaDapur }}</dd>
          </div>
          <div class="info-item">
            <dt>Menu</dt>
            <dd>{{ item.namaMenu }}</dd>
          </div>
          <div class="info-item">
            <dt>Tanggal Produksi</dt>
            <dd>{{ item.tanggalProduksi }}</dd>
          </div>
          <div class="info-item">
            <dt>Jumlah Porsi</dt>
            <dd>{{ item.jumlahPorsi }}</dd>
          </div>
          <div class="info-item">
            <dt>Status</dt>
            <dd>
              <span class="status-badge" :class="badgeClass(item.status)">
                {{ labelStatus(item.status) }}
              </span>
            </dd>
          </div>
          <div class="info-item">
            <dt>Pembuat</dt>
            <dd>{{ item.namaPembuat }}</dd>
          </div>
          <template v-if="item.status === 'DIKONFIRMASI'">
            <div class="info-item">
              <dt>Dikonfirmasi oleh</dt>
              <dd>{{ item.namaPengonfirmasi }}</dd>
            </div>
            <div class="info-item">
              <dt>Waktu Konfirmasi</dt>
              <dd>{{ fmtDatetime(item.dikonfirmasiAt) }}</dd>
            </div>
          </template>
        </dl>

        <div v-if="item.status === 'DIBATALKAN' && item.alasanPembatalan" class="cancel-banner">
          <strong>Alasan Pembatalan:</strong> {{ item.alasanPembatalan }}
        </div>
      </section>

      <section class="content-card">
        <h2 class="card-section-title">Kebutuhan Bahan</h2>
        <p v-if="isDraft" class="card-hint">
          Baris dengan kekurangan stok ditandai warna kuning. Konfirmasi akan mengurangi stok mengikuti urutan FEFO.
        </p>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Bahan</th>
                <th>Kebutuhan</th>
                <th v-if="item.status === 'DIKONFIRMASI'">Dipakai</th>
                <th>Stok Layak</th>
                <th>Kekurangan</th>
                <th>Satuan</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="d in item.details || []"
                :key="d.id"
                :class="Number(d.kekurangan) > 0 ? 'shortage-row' : ''"
              >
                <td class="name-cell">{{ d.namaBahan }}</td>
                <td>{{ d.jumlahKebutuhan }}</td>
                <td v-if="item.status === 'DIKONFIRMASI'">{{ d.jumlahDipakai ?? '-' }}</td>
                <td>{{ d.stokLayak }}</td>
                <td>
                  <span v-if="Number(d.kekurangan) > 0" class="shortage-badge">{{ d.kekurangan }}</span>
                  <span v-else>0</span>
                </td>
                <td>{{ d.satuan }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <template v-if="item.status === 'DIKONFIRMASI'">
        <section
          v-for="d in detailsWithMutasi"
          :key="d.id"
          class="content-card mutasi-card"
        >
          <h3 class="card-section-title mutasi-title">Realisasi Stok – {{ d.namaBahan }}</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Kode Batch</th>
                  <th>Kedaluwarsa</th>
                  <th>Jumlah Terpakai</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="m in d.mutasiBatch" :key="m.mutasiId">
                  <td class="id-cell">{{ m.kodeBatch }}</td>
                  <td>{{ m.tanggalKedaluwarsa }}</td>
                  <td>{{ m.jumlah }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </template>
    </template>

    <div v-if="showConfirm" class="modal-backdrop" @click.self="showConfirm = false">
      <section class="modal-card">
        <h2 class="modal-title">Konfirmasi Pemakaian</h2>
        <p class="modal-desc">
          Stok akan dikurangi mengikuti batch FEFO. Tindakan ini tidak dapat dibatalkan.
        </p>
        <form @submit.prevent="doKonfirmasi">
          <div class="confirm-table">
            <div class="confirm-header">
              <span>Bahan</span><span>Jumlah Dipakai</span>
            </div>
            <div v-for="d in item?.details || []" :key="d.id" class="confirm-row">
              <span>{{ d.namaBahan }} <small>({{ d.satuan }})</small></span>
              <input
                v-model.number="amounts[d.id]"
                class="field-control amount-input"
                type="number"
                min="0.0001"
                step="0.0001"
                required
              />
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="button button-secondary" @click="showConfirm = false">Batal</button>
            <button class="button button-primary" :disabled="saving">
              {{ saving ? 'Memproses…' : 'Konfirmasi' }}
            </button>
          </div>
        </form>
      </section>
    </div>

    <div v-if="showCancel" class="modal-backdrop" @click.self="showCancel = false">
      <section class="modal-card">
        <h2 class="modal-title">Batalkan Pemakaian</h2>
        <p class="modal-desc">Draft akan dibatalkan tanpa mengubah stok. Tindakan ini tidak dapat diurungkan.</p>
        <div class="form-group">
          <label class="field-label" for="reason">Alasan Pembatalan <span class="required">*</span></label>
          <textarea
            id="reason"
            v-model.trim="reason"
            class="field-control reason-input"
            placeholder="Tuliskan alasan pembatalan…"
            required
          />
        </div>
        <div class="modal-actions">
          <button class="button button-secondary" @click="showCancel = false">Batal</button>
          <button
            class="button button-danger"
            :disabled="!reason || saving"
            @click="doBatalkan"
          >
            {{ saving ? 'Memproses…' : 'Batalkan Pemakaian' }}
          </button>
        </div>
      </section>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'
import { apiError } from '../services/api'
import { authService, pemakaianService } from '../services/simbgService'

const route = useRoute()
const item = ref<any>(null)
const loading = ref(true)
const error = ref('')
const saving = ref(false)
const showConfirm = ref(false)
const showCancel = ref(false)
const reason = ref('')
const amounts = reactive<Record<string, number>>({})

const canAct = computed(() => ['ADMIN', 'PETUGAS_SPPG'].includes(authService.currentUser()?.role ?? ''))
const isDraft = computed(() => item.value?.status === 'DRAFT')
const detailsWithMutasi = computed(() =>
  (item.value?.details ?? []).filter((d: any) => Array.isArray(d.mutasiBatch) && d.mutasiBatch.length > 0)
)

const badgeClass = (s: string) => {
  if (s === 'DIKONFIRMASI') return 'status-active'
  if (s === 'DIBATALKAN') return 'status-inactive'
  return 'status-warning'
}
const labelStatus = (s: string) => {
  if (s === 'DIKONFIRMASI') return 'Dikonfirmasi'
  if (s === 'DIBATALKAN') return 'Dibatalkan'
  return 'Draft'
}
const fmtDatetime = (dt: string) => {
  if (!dt) return '-'
  return new Date(dt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

const load = async () => {
  loading.value = true
  try {
    item.value = await pemakaianService.detail(String(route.params.id))
    Object.assign(
      amounts,
      Object.fromEntries((item.value.details ?? []).map((d: any) => [d.id, d.jumlahDipakai ?? d.jumlahKebutuhan]))
    )
  } catch (err) {
    error.value = apiError(err)
  } finally {
    loading.value = false
  }
}

const doKonfirmasi = async () => {
  saving.value = true
  error.value = ''
  try {
    await pemakaianService.konfirmasi(String(route.params.id), {
      details: Object.entries(amounts).map(([id, jumlahDipakai]) => ({ id, jumlahDipakai })),
    })
    showConfirm.value = false
    await load()
  } catch (err) {
    error.value = apiError(err)
    showConfirm.value = false
  } finally {
    saving.value = false
  }
}

const doBatalkan = async () => {
  saving.value = true
  error.value = ''
  try {
    await pemakaianService.batalkan({ id: String(route.params.id), alasan: reason.value })
    showCancel.value = false
    reason.value = ''
    await load()
  } catch (err) {
    error.value = apiError(err)
    showCancel.value = false
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.detail-card { padding: 28px; }
.card-section-title { margin: 0 0 16px; color: #27364f; font-size: 15px; font-weight: 700; }
.card-hint { margin: -8px 0 14px; color: #7d899b; font-size: 13px; }

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 14px 24px;
  margin: 0;
}
.info-item { display: flex; flex-direction: column; gap: 2px; }
.info-item dt { font-size: 11px; text-transform: uppercase; letter-spacing: .5px; color: #96a3b5; }
.info-item dd { margin: 0; color: #27364f; font-size: 14px; font-weight: 500; }

.cancel-banner {
  margin-top: 20px;
  padding: 12px 16px;
  border-radius: 8px;
  background: #fff2e9;
  color: #9b4d28;
  font-size: 13px;
}

.shortage-row { background: #fffbec; }
.shortage-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  background: #fff0e0;
  color: #b05e00;
  font-size: 12px;
  font-weight: 600;
}

.mutasi-card { padding: 24px; }
.mutasi-title { font-size: 14px; }

.loading-card { padding: 32px; text-align: center; color: #7d899b; }

.heading-actions { display: flex; gap: 10px; flex-wrap: wrap; }

.modal-backdrop {
  position: fixed; inset: 0; z-index: 100;
  display: grid; place-items: center; padding: 24px;
  background: rgba(15, 31, 57, .48);
}
.modal-card {
  width: min(100%, 580px);
  max-height: calc(100vh - 48px);
  overflow: auto;
  border-radius: 16px;
  padding: 28px;
  background: #fff;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.modal-title { margin: 0; color: #27364f; font-size: 18px; }
.modal-desc { margin: 0; color: #7d899b; font-size: 13px; line-height: 1.6; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; }

.confirm-table { display: flex; flex-direction: column; gap: 2px; border: 1px solid #eef0f5; border-radius: 8px; overflow: hidden; }
.confirm-header {
  display: grid; grid-template-columns: 1fr 160px; gap: 12px;
  padding: 8px 14px; background: #f4f7fc;
  font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .4px; color: #96a3b5;
}
.confirm-row {
  display: grid; grid-template-columns: 1fr 160px; gap: 12px; align-items: center;
  padding: 8px 14px; border-top: 1px solid #eef0f5;
  font-size: 13px; color: #43516a;
}
.amount-input { padding: 6px 10px; font-size: 13px; }

.form-group { display: flex; flex-direction: column; gap: 6px; }
.required { color: #c0392b; }
.reason-input { height: 100px; padding: 10px 12px; resize: vertical; }

@media (max-width: 600px) {
  .confirm-header, .confirm-row { grid-template-columns: 1fr; }
  .info-grid { grid-template-columns: 1fr 1fr; }
}
</style>

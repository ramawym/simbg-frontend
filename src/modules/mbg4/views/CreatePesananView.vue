<template>
  <MainLayout breadcrumb="Tambah Pesanan">
    <section class="page-heading"><div><h1 class="page-title">Tambah Pesanan Pembelian</h1><p class="page-description">Satu pesanan minimal berisi satu bahan aktif.</p></div></section>
    <div v-if="error" class="alert-message">{{ error }}</div>
    <section class="content-card form-card"><form @submit.prevent="submit">
      <div class="form-grid"><div v-if="isAdmin" class="form-field"><label class="field-label">Dapur *</label><select v-model="form.dapurId" class="field-control" required><option value="">Pilih dapur</option><option v-for="item in dapur" :key="item.id" :value="item.id">{{ item.nama }}</option></select></div><div v-else class="form-field"><label class="field-label">Dapur</label><input class="field-control" :value="currentUser?.dapurNama || currentUser?.dapurId || 'Dapur dari akun Anda'" disabled /></div><div class="form-field"><label class="field-label">Pemasok *</label><select v-model="form.pemasokId" class="field-control" required><option value="">Pilih pemasok</option><option v-for="item in pemasok" :key="item.id" :value="item.id">{{ item.nama }}</option></select></div><div class="form-field"><label class="field-label">Tanggal Pesanan *</label><input v-model="form.tanggalPesan" class="field-control" type="date" :max="today" required /></div><div class="form-field"><label class="field-label">Estimasi Tiba *</label><input v-model="form.estimasiTiba" class="field-control" type="date" :min="form.tanggalPesan" required /></div><div class="form-field form-field-full"><label class="field-label">Catatan</label><textarea v-model="form.catatan" class="field-control" rows="2"></textarea></div></div>
      <div class="section-heading"><div><h2 class="card-title">Detail Bahan</h2><p class="card-subtitle">Minimal satu bahan. Harga satuan dan nominal disimpan dalam rupiah bulat.</p></div><button type="button" class="button button-secondary" @click="addDetail">＋ Tambah Bahan</button></div>
      <div v-for="(detail, index) in form.details" :key="index" class="line-form"><select v-model="detail.bahanBakuId" class="field-control" required><option value="">Pilih bahan</option><option v-for="item in availableBahan(index)" :key="item.id" :value="item.id">{{ item.nama }} ({{ item.satuan }})</option></select><input v-model="detail.jumlahDipesan" class="field-control" type="number" min="1" step="1" placeholder="Jumlah" required /><input v-model="detail.hargaSatuan" class="field-control" type="number" min="1" step="1" placeholder="Harga satuan (Rp)" required /><button v-if="form.details.length > 1" type="button" class="button button-danger button-small" @click="form.details.splice(index, 1)">×</button></div>
      <div class="form-actions"><button type="button" class="button button-secondary" @click="router.back()">Batal</button><button class="button button-primary" :disabled="loading">{{ loading ? 'Menyimpan...' : 'Simpan Pesanan' }}</button></div>
    </form></section>
  </MainLayout>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'
import { apiError } from '../services/api'
import { authService, bahanService, dapurService, pemasokService, pesananService } from '../services/simbgService'
const router = useRouter(); const dapur = ref([]); const bahan = ref([]); const pemasok = ref([]); const error = ref(''); const loading = ref(false)
const currentUser = authService.currentUser(); const isAdmin = currentUser?.role === 'ADMIN'
const localToday = new Date()
localToday.setMinutes(localToday.getMinutes() - localToday.getTimezoneOffset())
const today = localToday.toISOString().slice(0, 10)
const form = reactive({ dapurId: '', pemasokId: '', tanggalPesan: today, estimasiTiba: today, catatan: '', details: [{ bahanBakuId: '', jumlahDipesan: '', hargaSatuan: '' }] })
const addDetail = () => form.details.push({ bahanBakuId: '', jumlahDipesan: '', hargaSatuan: '' })
const availableBahan = (index) => bahan.value.filter((item) => !form.details.some((detail, i) => i !== index && detail.bahanBakuId === item.id))
const isActive = (status) => String(status || '').trim().toUpperCase() === 'AKTIF'
onMounted(async () => { try { [dapur.value, bahan.value, pemasok.value] = await Promise.all([isAdmin ? dapurService.list() : Promise.resolve([]), bahanService.list(), pemasokService.list()]); dapur.value = dapur.value.filter((x) => isActive(x.status)); bahan.value = bahan.value.filter((x) => isActive(x.status)); pemasok.value = pemasok.value.filter((x) => isActive(x.status)) } catch (err) { error.value = apiError(err) } })
const submit = async () => { loading.value = true; error.value = ''; try { const result = await pesananService.create({ dapurId: form.dapurId, pemasokId: form.pemasokId, tanggalPesanan: form.tanggalPesan, estimasiTanggalTiba: form.estimasiTiba, catatan: form.catatan, details: form.details.map((x) => ({ ...x, jumlahDipesan: Number(x.jumlahDipesan), hargaSatuan: Number(x.hargaSatuan) })) }); router.push(`/mbg4/pesanan-pembelian/${result.id}`) } catch (err) { error.value = apiError(err) } finally { loading.value = false } }
</script>

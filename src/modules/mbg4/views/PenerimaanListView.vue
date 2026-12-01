<template>
  <MainLayout breadcrumb="Penerimaan Barang">
    <section class="page-heading"><div><h1 class="page-title">Penerimaan Barang</h1><p class="page-description">Catat penerimaan bertahap dan batch yang masuk ke persediaan.</p></div></section>
    <div v-if="error" class="alert-message">{{ error }}</div>
    <section class="content-card list-card">
      <div class="filter-bar">
        <div class="form-field"><label class="field-label">Pemasok</label><select v-model="pemasokFilter" class="field-control"><option value="">Semua pemasok</option><option v-for="item in pemasok" :key="item.id" :value="item.nama">{{ item.nama }}</option></select></div>
        <div v-if="canFilterKitchen" class="form-field"><label class="field-label">Dapur</label><select v-model="dapurFilter" class="field-control"><option value="">Semua dapur</option><option v-for="item in dapur" :key="item.id" :value="item.id">{{ item.nama }}</option></select></div>
        <div class="form-field"><label class="field-label">Tanggal mulai</label><input v-model="dateFrom" class="field-control" type="date" /></div>
        <div class="form-field"><label class="field-label">Tanggal akhir</label><input v-model="dateTo" class="field-control" type="date" /></div>
      </div>
    </section>
    <section class="content-card list-card"><div class="table-wrap"><table class="data-table"><thead><tr><th>No.</th><th>ID</th><th>Pesanan</th><th>Pemasok</th><th>Dapur</th><th>Tanggal Terima</th><th>Dokumen</th><th>Jenis Bahan</th><th>Aksi</th></tr></thead><tbody><tr v-if="loading"><td colspan="9" class="loading-state">Memuat data...</td></tr><tr v-else-if="filteredRows.length === 0"><td colspan="9" class="empty-state">Belum ada penerimaan yang sesuai filter.</td></tr><tr v-for="(item, index) in filteredRows" v-else :key="item.id"><td>{{ index + 1 }}</td><td class="id-cell">{{ item.id }}</td><td><router-link class="detail-link" :to="`/mbg4/pesanan-pembelian/${item.pesananId}`">{{ item.pesananId }}</router-link></td><td>{{ item.pemasok }}</td><td>{{ item.dapur }}</td><td>{{ formatDate(item.tanggalPenerimaan) }}</td><td>{{ item.nomorDokumen || '-' }}</td><td>{{ item.jumlahJenisBahanDiterima }}</td><td><router-link class="detail-link" :to="`/mbg4/penerimaan-barang/${item.id}`">Detail →</router-link></td></tr></tbody></table></div></section>
  </MainLayout>
</template>
<script setup>
import { computed, onMounted, ref, watch } from 'vue'; import MainLayout from '../layouts/MainLayout.vue'; import { authService, dapurService, pemasokService, penerimaanService } from '../services/simbgService'; import { apiError } from '../services/api'
const rows = ref([]); const dapur = ref([]); const pemasok = ref([]); const dapurFilter = ref(''); const pemasokFilter = ref(''); const dateFrom = ref(''); const dateTo = ref(''); const error = ref(''); const loading = ref(true)
const user = authService.currentUser(); const canFilterKitchen = ['ADMIN', 'KOORDINATOR_BGN'].includes(user?.role || ''); const filteredRows = computed(() => rows.value)
const formatDate = (value) => value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(value)) : '-'
const load = async () => { loading.value = true; error.value = ''; try { rows.value = await penerimaanService.list({ pemasok: pemasokFilter.value, dapurId: dapurFilter.value, dari: dateFrom.value, sampai: dateTo.value }) } catch (err) { error.value = apiError(err) } finally { loading.value = false } }
watch([pemasokFilter, dapurFilter, dateFrom, dateTo], load)
onMounted(async () => { try { const [kitchens, suppliers] = await Promise.all([dapurService.list(), pemasokService.list()]); dapur.value = kitchens; pemasok.value = suppliers; await load() } catch (err) { error.value = apiError(err); loading.value = false } })
</script>

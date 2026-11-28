<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api, errorMessage } from '../services/api'
import type { Kelompok } from '../types'
const rows = ref<Kelompok[]>([])
const error = ref('')
const loading = ref(true)
onMounted(async () => {
  try {
    rows.value = await api<Kelompok[]>('/kelompok')
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
})
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">DATA REFERENSI</p>
      <h1>Kelompok sasaran</h1>
      <p>Standar gizi per porsi untuk lima kelompok penerima manfaat.</p>
    </div>
    <span class="simbg-badge" data-tone="info">5 kelompok tetap</span>
  </div>
  <div v-if="error" class="simbg-alert error" data-tone="danger" role="alert">{{ error }}</div>
  <p v-if="loading" role="status">Memuat kelompok…</p>
  <section v-else class="simbg-card simbg-table-wrap">
    <table class="simbg-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Kode</th>
          <th>Nama kelompok</th>
          <th>Kalori (kkal)</th>
          <th>Protein min (g)</th>
          <th>Lemak max (g)</th>
          <th>Karbohidrat (g)</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="k in rows" :key="k.id">
          <td class="mono">{{ k.id }}</td>
          <td>
            <span class="simbg-badge" data-tone="info">{{ k.kode }}</span>
          </td>
          <td>{{ k.nama }}</td>
          <td>{{ k.targetKaloriMin }}–{{ k.targetKaloriMax }}</td>
          <td>{{ k.targetProteinMin }}</td>
          <td>{{ k.targetLemakMax }}</td>
          <td>{{ k.targetKarbohidratMin }}–{{ k.targetKarbohidratMax }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

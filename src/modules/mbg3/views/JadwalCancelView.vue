<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { jadwalService } from '../services/api'
import PageHeader from '../components/PageHeader.vue'
import { useAutoDismiss } from '../composables/useAutoDismiss'
const route = useRoute(),
  router = useRouter(),
  item = ref<any>(),
  reason = ref(''),
  loading = ref(false),
  error = ref(''),
  confirm = ref(false)
useAutoDismiss(error)
const waiting = computed(
  () => item.value?.pengiriman || item.value?.alokasi || item.value?.daftarPengiriman || [],
)
const cancelCount = computed(
  () => waiting.value.filter((p: any) => p.status === 'Dijadwalkan').length,
)
watch(
  () => route.fullPath,
  async () => {
    try {
      loading.value = true
      item.value = await jadwalService.detail(String(route.params.id))
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Jadwal tidak dapat dimuat.'
    } finally {
      loading.value = false
    }
  },
  { immediate: true },
)
async function submit() {
  try {
    loading.value = true
    await jadwalService.batalkan({ id: route.params.id, alasanPembatalan: reason.value.trim() })
    router.push({ path: `/mbg3/jadwal/${route.params.id}`, state: { jadwalFeedback: 'Jadwal berhasil dibatalkan.' } })
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Pembatalan jadwal gagal.'
    confirm.value = false
  } finally {
    loading.value = false
  }
}
</script>
<template>
  <PageHeader
    :back-to="`/mbg3/jadwal/${route.params.id}`"
    title="Batalkan Jadwal"
    :subtitle="`${item?.id || route.params.id} · ${item?.tanggalDistribusi || ''}`"
  />
  <p v-if="error" class="simbg-alert mb-4" data-tone="danger" role="alert">{{ error }}</p>
  <div v-if="loading" class="simbg-card p-8 text-center text-sm text-simbg-muted" role="status">
    Memuat jadwal…
  </div>
  <section v-else class="simbg-card max-w-3xl p-4 sm:p-6">
    <div class="simbg-alert" data-tone="warning">
      <p class="font-semibold">{{ item?.namaDapur || item?.dapur?.namaDapur || item?.dapurId }}</p>
      <p class="mt-1">
        {{ cancelCount }} pengiriman Dijadwalkan ikut dibatalkan dan porsi yang dialokasikan dikembalikan.
        Pembatalan tidak dapat diurungkan.
      </p>
    </div>
    <form class="mt-5 grid gap-4" @submit.prevent="confirm = true">
      <label class="simbg-field">
        Alasan pembatalan
        <textarea class="simbg-input" v-model="reason" required rows="4" />
      </label>
      <div class="flex gap-2">
        <button class="simbg-button" data-variant="danger" :disabled="!reason.trim()">Batalkan Jadwal</button>
      </div>
    </form>
  </section>
  <div
    v-if="confirm"
    class="simbg-scroll fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-simbg-primary/50 p-4"
    data-scroll-theme="dark"
  >
    <div
      class="simbg-card w-full max-w-lg p-4 shadow-lg sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="konfirmasi-pembatalan-jadwal"
    >
      <h2 id="konfirmasi-pembatalan-jadwal" class="text-lg font-semibold text-simbg-primary">
        Konfirmasi pembatalan jadwal
      </h2>
      <p class="mt-3 text-sm">
        Jadwal {{ item?.id }} akan dibatalkan; {{ cancelCount }} pengiriman ikut dibatalkan otomatis.
      </p>
      <p class="mt-2 text-sm">
        <b>Alasan:</b>
        {{ reason }}
      </p>
      <div class="mt-5 flex flex-wrap justify-end gap-2 border-t border-simbg-border pt-4">
        <button class="simbg-button" data-variant="secondary" @click="confirm = false">Batal</button>
        <button class="simbg-button" data-variant="danger" :disabled="loading" @click="submit">
          Ya, Batalkan Jadwal
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { Dapur } from '../types'
import { api, errorMessage } from '../services/api'

const selected = defineModel<string>({ required: true })
const kitchens = ref<Dapur[]>([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    kitchens.value = await api<Dapur[]>('/dapur')
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="span-two">
    <label class="simbg-field">
      Dapur
      <select class="simbg-input" v-model="selected" :disabled="!kitchens.length" required>
        <option disabled value="">{{ loading ? 'Memuat dapur…' : 'Pilih dapur' }}</option>
        <option v-for="kitchen in kitchens" :key="kitchen.id" :value="kitchen.id">
          {{ kitchen.namaDapur }}
        </option>
      </select>
    </label>
    <p v-if="error" class="simbg-field-message" data-tone="danger" role="alert">{{ error }}</p>
    <p v-else-if="!loading && !kitchens.length" class="simbg-alert info" data-tone="info">
      Tidak ada dapur yang tersedia.
    </p>
  </div>
</template>

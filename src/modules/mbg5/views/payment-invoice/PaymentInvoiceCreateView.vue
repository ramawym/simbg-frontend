<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import LoadingSpinner from '../../components/LoadingSpinner.vue'

const router = useRouter()

onMounted(() => {
  router.replace({ path: '/mbg5/invoice', query: { create: 'true' } })
})
</script>

<template>
  <section class="space-y-6">
    <LoadingSpinner text="Membuka formulir penerbitan invoice..." />
  </section>
</template>

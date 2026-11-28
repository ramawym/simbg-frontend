<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '../../../shared/AppIcon.vue'
import { login } from '../services/profile'

const router = useRouter()
const route = useRoute()
const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

function tujuanSetelahLogin() {
  const redirect = route.query.redirect
  if (typeof redirect !== 'string' || !redirect.startsWith('/')) return '/'

  try {
    const tujuan = new URL(redirect, window.location.origin)
    if (tujuan.origin !== window.location.origin || tujuan.pathname.startsWith('//')) return '/'
    const path = tujuan.pathname + tujuan.search + tujuan.hash
    return router.resolve(path).name === 'login' ? '/' : path
  } catch {
    return '/'
  }
}

async function submit() {
  if (loading.value) return
  error.value = ''
  loading.value = true
  try {
    await login(username.value.trim(), password.value)
    await router.replace(tujuanSetelahLogin())
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Login gagal.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="grid min-h-[60vh] place-items-center px-4 py-12">
    <form class="simbg-card w-full max-w-md" @submit.prevent="submit">
      <div class="flex items-center gap-3 bg-simbg-primary p-5 text-white sm:p-6">
        <span class="grid size-10 shrink-0 place-items-center rounded-lg bg-bgn-gold text-bgn-navy">
          <AppIcon name="i-lucide-utensils" class="size-5" />
        </span>
        <h1>Masuk ke SIMBG</h1>
      </div>
      <fieldset :disabled="loading" class="space-y-4 p-5 sm:p-6">
        <p v-if="route.query.sesi === 'berakhir'" role="status" class="simbg-alert" data-tone="warning">
          Sesi berakhir. Silakan masuk kembali.
        </p>
        <p v-if="error" role="alert" class="simbg-alert" data-tone="danger">{{ error }}</p>
        <label class="simbg-field">Username<input v-model.trim="username" class="simbg-input" autocomplete="username" required /></label>
        <label class="simbg-field">Password<input v-model="password" class="simbg-input" type="password" autocomplete="current-password" required /></label>
        <button class="simbg-button w-full" type="submit">{{ loading ? 'Memproses…' : 'Masuk' }}</button>
      </fieldset>
    </form>
  </section>
</template>

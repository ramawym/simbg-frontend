<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '../../../shared/AppIcon.vue'
import { login } from '../services/profile'

const aset = import.meta.env.BASE_URL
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
  <section class="mx-auto max-w-5xl py-6 sm:py-12">
    <RouterLink to="/" class="simbg-button mb-4" data-variant="ghost">
      <AppIcon name="i-lucide-arrow-right" class="size-4 rotate-180" />
      Beranda
    </RouterLink>
    <div class="simbg-card grid lg:grid-cols-2">
      <div class="relative isolate flex flex-col gap-6 overflow-hidden bg-bgn-navy p-6 text-white sm:p-10">
        <img :src="aset + 'PATTERN1_WHITE.png'" alt="" aria-hidden="true" class="pointer-events-none absolute -right-12 -top-12 -z-10 size-60 opacity-10" />
        <div class="flex items-center gap-3 text-sm font-medium text-bgn-sky">
          <img :src="aset + 'logo-bgn.png'" alt="" width="44" height="44" class="size-11 shrink-0 object-contain" />
          Badan Gizi Nasional
        </div>
        <p class="max-w-sm text-2xl leading-tight font-semibold sm:text-3xl">
          Sistem Informasi Makan Bergizi Gratis
        </p>
        <img
          :src="aset + '1738223141.Uji-Coba-Program-Makan-Bergizi-Gratis.jpeg'"
          alt="Porsi nasi dan lauk dalam wadah makan sebelum dibagikan"
          width="1200"
          height="800"
          class="hidden aspect-video w-full rounded-md object-cover sm:block"
        />
      </div>
      <form class="min-w-0 p-6 sm:p-10" @submit.prevent="submit">
        <h1 class="mb-5 text-simbg-primary">Masuk ke SIMBG</h1>
        <fieldset :disabled="loading" class="space-y-4">  
          <p v-if="route.query.sesi === 'berakhir'" role="status" class="simbg-alert" data-tone="warning">  
            Sesi berakhir. Silakan masuk kembali.  
          </p>  
          <p v-if="error" role="alert" class="simbg-alert" data-tone="danger">{{ error }}</p>  
          <label class="simbg-field">Username<input v-model.trim="username" class="simbg-input" autocomplete="username" required /></label>  
          <label class="simbg-field">Password<input v-model="password" class="simbg-input" type="password" autocomplete="current-password" required /></label>  
          <button class="simbg-button w-full" type="submit">{{ loading ? 'Memproses…' : 'Masuk' }}</button>  
        </fieldset>
      </form>
    </div>
  </section>
</template>

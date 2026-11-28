<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '../shared/AppIcon.vue'
import { akunSesi } from '../shared/session'
import { modules } from './modules'

const aset = import.meta.env.BASE_URL

const aksesCepat = computed(() => {
  const role = akunSesi.value?.role
  if (!role) return []

  return modules.filter((modul) => modul.menu.some((item) => item.roles.includes(role)))
})
</script>

<template>
  <div class="w-full space-y-8">
    <section
      aria-labelledby="judul-beranda"
      class="relative isolate overflow-hidden rounded-xl border border-bgn-navy bg-bgn-navy text-white"
    >
      <img :src="aset + 'PATTERN4_WHITE.png'" alt="" aria-hidden="true" class="pointer-events-none absolute -bottom-16 -left-12 -z-10 w-[34rem] max-w-none opacity-[0.07]" />
      <div class="grid items-center gap-10 px-6 py-12 sm:px-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:px-14 xl:py-16">
        <div>
          <div class="mb-6 flex items-center gap-3">
            <img :src="aset + 'logo-bgn.png'" alt="" width="44" height="44" class="size-11 shrink-0 object-contain" />
            <span class="text-sm font-medium text-bgn-sky">Badan Gizi Nasional</span>
          </div>
          <h1 id="judul-beranda" class="max-w-xl text-4xl leading-[1.05] font-semibold tracking-tight text-white sm:text-5xl xl:text-6xl">
            Sistem Informasi Makan Bergizi Gratis
          </h1>
          <p class="mt-5 max-w-lg text-base leading-relaxed text-slate-200">
            Kelola operasional MBG, dari perencanaan menu dan pendataan sekolah hingga distribusi porsi, persediaan, dan tagihan.
          </p>
          <a v-if="akunSesi && aksesCepat.length" href="#akses-cepat" class="simbg-button mt-7 bg-bgn-sky px-4 py-2.5 text-bgn-navy hover:bg-white focus-visible:outline-white">
            Buka Akses Cepat
            <AppIcon name="i-lucide-chevron-down" class="size-4" />
          </a>
          <RouterLink v-else-if="!akunSesi" :to="{ name: 'login' }" class="simbg-button mt-7 bg-bgn-sky px-4 py-2.5 text-bgn-navy hover:bg-white focus-visible:outline-white">
            Masuk ke SIMBG
            <AppIcon name="i-lucide-arrow-right" class="size-4" />
          </RouterLink>
        </div>

        <figure class="overflow-hidden rounded-lg bg-bgn-sky/15 ring ring-white/20">
          <img
            :src="aset + 'menu_makan_begizi_gratis-rx9X_large.jpg'"
            alt="Paket makan bergizi dalam wadah saji yang tersusun untuk distribusi"
            width="1200"
            height="675"
            fetchpriority="high"
            class="aspect-video w-full object-cover lg:aspect-[4/3]"
          />
          <figcaption class="px-4 py-3 text-xs text-bgn-sky">Penyiapan porsi Makan Bergizi Gratis</figcaption>
        </figure>
      </div>
    </section>

    <section v-if="akunSesi && aksesCepat.length" class="scroll-mt-6" aria-labelledby="akses-cepat">
      <header class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="akses-cepat" class="text-xl font-semibold text-simbg-primary">Akses Cepat</h2>
        <p class="text-sm text-simbg-muted">{{ akunSesi.nama }} ? {{ akunSesi.roleLabel }}</p>
      </header>
      <ul class="simbg-card grid gap-px bg-simbg-border sm:grid-cols-2 xl:grid-cols-3">
        <li v-for="item in aksesCepat" :key="item.path" class="min-w-0">
          <RouterLink
            :to="item.path"
            class="flex h-full min-h-18 items-center gap-3 bg-simbg-surface px-4 py-4 hover:bg-simbg-canvas focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-simbg-primary sm:px-6"
          >
            <AppIcon :name="item.icon" class="size-5 shrink-0 text-simbg-primary" />
            <span class="min-w-0 flex-1 text-sm font-semibold text-simbg-primary">
              {{ item.path === '/profile' ? 'Profil' : item.title }}
            </span>
            <AppIcon name="i-lucide-arrow-right" class="size-4 shrink-0 text-simbg-muted" />
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>

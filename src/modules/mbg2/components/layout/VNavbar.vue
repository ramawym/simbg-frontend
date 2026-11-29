<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router';

const route = useRoute();

const getLinkClass = (path: string) => route.path === path ? 'text-slate-600' : 'text-black hover:text-slate-600'
import { useAuth } from '../../composables/useAuth';

const {
    canAccessHome,
    canAccessSekolah,
    canAccessRombel,
    canAccessPenerima,
    canAccessLaporan
} = useAuth();
</script>

<template>
    <header class="fixed z-50 flex items-center w-full gap-4 px-3 py-4 bg-white">
        <RouterLink v-if="canAccessHome" to="/" class="text-xl font-bold text-slate-600">SIMBG</RouterLink>
        <span v-if="!canAccessHome" class="text-xl font-bold text-slate-600">SIMBG</span>
        <nav class="flex gap-4">
            <RouterLink v-if="canAccessSekolah" to="/sekolah" :class="getLinkClass('/sekolah')">Sekolah</RouterLink>
            <RouterLink v-if="canAccessRombel" to="/rombel" :class="getLinkClass('/rombel')">Rombel</RouterLink>
            <RouterLink v-if="canAccessPenerima" to="/penerima" :class="getLinkClass('/penerima')">Penerima</RouterLink>
            <RouterLink v-if="canAccessLaporan" to="/insiden" :class="getLinkClass('/insiden')">Laporan Insiden</RouterLink>
        </nav>
    </header>
</template>
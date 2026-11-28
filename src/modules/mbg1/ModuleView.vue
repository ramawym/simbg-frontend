<script setup lang="ts">
import { RouterView } from 'vue-router'
import { pemberitahuanMbg1 } from './services/api'
import './module.css'
</script>

<template>
  <div class="mbg1-module">
    <div
      v-if="pemberitahuanMbg1"
      class="simbg-alert mb-4 flex items-center justify-between gap-3"
      :role="pemberitahuanMbg1.tone === 'danger' ? 'alert' : 'status'"
      :data-tone="pemberitahuanMbg1.tone"
    >
      {{ pemberitahuanMbg1.teks }}
      <button
        type="button"
        class="simbg-button"
        data-variant="ghost"
        @click="pemberitahuanMbg1 = undefined"
      >
        Tutup
      </button>
    </div>
    <RouterView v-slot="{ Component, route }">
      <component :is="Component" :key="route.path" />
    </RouterView>
    <div id="mbg1-dialogs" />
  </div>
</template>

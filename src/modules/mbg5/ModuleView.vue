<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppIcon from '../../shared/AppIcon.vue'
import { pemberitahuanMbg5 } from './services/notice'
</script>

<template>
  <div class="mbg5-module space-y-6">
    <div
      v-if="pemberitahuanMbg5"
      class="simbg-alert flex items-center justify-between gap-3"
      :role="pemberitahuanMbg5.tone === 'danger' ? 'alert' : 'status'"
      :data-tone="pemberitahuanMbg5.tone"
    >
      <span>{{ pemberitahuanMbg5.teks }}</span>
      <button
        type="button"
        class="simbg-button shrink-0"
        data-variant="ghost"
        aria-label="Tutup pemberitahuan"
        @click="pemberitahuanMbg5 = undefined"
      >
        <AppIcon name="i-lucide-x" class="size-4" />
      </button>
    </div>
    <RouterView />
  </div>
</template>

<script setup lang="ts">
import { statusTone } from '../services/status'

defineProps<{ status: string }>()
</script>

<template>
  <span class="simbg-badge" :data-tone="statusTone(status)">{{ status }}</span>
</template>

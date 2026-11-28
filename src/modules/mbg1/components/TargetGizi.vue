<script setup lang="ts">
import type { Kelompok } from '../types'
defineProps<{ kelompok: Kelompok }>()
</script>
<template>
  <div class="target-panel">
    <strong>Target gizi · {{ kelompok.kode }}</strong>
    <div class="target-values">
      <span
        >Kalori <b>{{ kelompok.targetKaloriMin }}–{{ kelompok.targetKaloriMax }} kkal</b></span
      ><span
        >Protein <b>≥ {{ kelompok.targetProteinMin }} g</b></span
      ><span
        >Lemak <b>≤ {{ kelompok.targetLemakMax }} g</b></span
      ><span
        >Karbohidrat
        <b>{{ kelompok.targetKarbohidratMin }}–{{ kelompok.targetKarbohidratMax }} g</b></span
      >
    </div>
  </div>
</template>

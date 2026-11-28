<script setup lang="ts">
import type { Resep } from '../types'
import { number, rupiah } from '../services/api'
defineProps<{
  resep: Pick<
    Resep,
    'kaloriPerPorsi' | 'proteinPerPorsi' | 'lemakPerPorsi' | 'karbohidratPerPorsi' | 'biayaPerPorsi'
  >
}>()
</script>
<template>
  <div class="nutrition-grid">
    <div>
      <small>Kalori / porsi</small
      ><strong>{{ number(resep.kaloriPerPorsi) }} <small>kkal</small></strong>
    </div>
    <div>
      <small>Protein / porsi</small
      ><strong>{{ number(resep.proteinPerPorsi) }} <small>g</small></strong>
    </div>
    <div>
      <small>Lemak / porsi</small
      ><strong>{{ number(resep.lemakPerPorsi) }} <small>g</small></strong>
    </div>
    <div>
      <small>Karbohidrat / porsi</small
      ><strong>{{ number(resep.karbohidratPerPorsi) }} <small>g</small></strong>
    </div>
    <div class="cost">
      <small>Biaya / porsi</small><strong>{{ rupiah(resep.biayaPerPorsi) }}</strong>
    </div>
  </div>
</template>

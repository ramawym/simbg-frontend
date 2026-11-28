<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Bahan, BarisBahan } from '../types'
import { number, rupiah } from '../services/api'
const props = defineProps<{
  modelValue: BarisBahan[]
  bahan: Bahan[]
  disabled?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [rows: BarisBahan[]] }>()
const selected = ref(''),
  quantity = ref<number>(1),
  error = ref('')
const available = computed(() =>
  props.bahan.filter(
    (b) => b.status === 'Tersedia' && !props.modelValue.some((row) => row.bahanId === b.id),
  ),
)
const chosen = computed(() => props.bahan.find((b) => b.id === selected.value))
const total = computed(() =>
  props.modelValue.reduce((sum, row) => sum + row.jumlah * row.hargaPerSatuan, 0),
)
function add() {
  error.value = ''
  if (!chosen.value) {
    error.value = 'Pilih bahan terlebih dahulu.'
    return
  }
  if (!Number.isFinite(quantity.value) || quantity.value <= 0) {
    error.value = 'Jumlah bahan harus lebih dari 0.'
    return
  }
  const b = chosen.value
  emit('update:modelValue', [
    ...props.modelValue,
    {
      bahanId: b.id,
      namaBahan: b.nama,
      jumlah: quantity.value,
      satuan: b.satuan,
      hargaPerSatuan: b.hargaPerSatuan,
      subtotal: quantity.value * b.hargaPerSatuan,
    },
  ])
  selected.value = ''
  quantity.value = 1
}
function update(index: number, event: Event) {
  const amount = Number((event.target as HTMLInputElement).value)
  emit(
    'update:modelValue',
    props.modelValue.map((row, i) =>
      i !== index ? row : { ...row, jumlah: amount, subtotal: amount * row.hargaPerSatuan },
    ),
  )
}
</script>
<template>
  <div class="ingredient-picker">
    <label class="simbg-field"
      >Bahan baku<select class="simbg-input" v-model="selected" :disabled="disabled">
        <option value="">Pilih bahan tersedia</option>
        <option v-for="b in available" :key="b.id" :value="b.id">
          {{ b.nama }} · {{ b.satuan }}
        </option>
      </select></label
    ><label class="simbg-field"
      >Jumlah {{ chosen ? `(${chosen.satuan})` : ''
      }}<input
        class="simbg-input"
        v-model.number="quantity"
        type="number"
        min="0"
        step="any"
        :disabled="disabled" /></label
    ><button
      class="simbg-button"
      data-variant="secondary"
      type="button"
      :disabled="disabled"
      @click="add"
    >
      + Add bahan
    </button>
  </div>
  <p v-if="error" class="simbg-alert error" data-tone="danger" role="alert">{{ error }}</p>
  <p v-if="!bahan.length" class="simbg-alert info" data-tone="info">
    Belum ada bahan tersedia. Tambahkan bahan baku terlebih dahulu.
  </p>
  <div class="simbg-table-wrap">
    <table class="simbg-table">
      <thead>
        <tr>
          <th>Nama bahan</th>
          <th>Jumlah</th>
          <th>Satuan</th>
          <th>Harga / satuan</th>
          <th>Subtotal</th>
          <th>Aksi</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="!modelValue.length">
          <td colspan="6" class="empty">Belum ada bahan. Tambahkan minimal satu bahan.</td>
        </tr>
        <tr v-for="(row, index) in modelValue" :key="row.bahanId">
          <td>{{ row.namaBahan }}</td>
          <td>
            <input
              :aria-label="`Jumlah ${row.namaBahan}`"
              class="simbg-input quantity-input"
              type="number"
              step="any"
              min="0"
              required
              :value="row.jumlah"
              :disabled="disabled"
              @input="update(index, $event)"
            />
          </td>
          <td>{{ row.satuan }}</td>
          <td>{{ rupiah(row.hargaPerSatuan) }}</td>
          <td>{{ rupiah(row.jumlah * row.hargaPerSatuan) }}</td>
          <td>
            <button
              type="button"
              class="text-danger"
              :disabled="disabled"
              :aria-label="`Hapus ${row.namaBahan}`"
              @click="
                emit(
                  'update:modelValue',
                  modelValue.filter((_, i) => i !== index),
                )
              "
            >
              Hapus
            </button>
          </td>
        </tr>
      </tbody>
      <tfoot v-if="modelValue.length">
        <tr>
          <td colspan="4">Total bahan · {{ number(modelValue.length) }} jenis</td>
          <td colspan="2">
            <strong>{{ rupiah(total) }}</strong>
          </td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>

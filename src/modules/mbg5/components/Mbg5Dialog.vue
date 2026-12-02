<script setup lang="ts">
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import AppIcon from '../../../shared/AppIcon.vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    subtitle?: string
    busy?: boolean
    size?: 'sm' | 'md' | 'lg' | 'xl'
  }>(),
  {
    subtitle: undefined,
    busy: false,
    size: 'md',
  },
)

const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const titleId = useId()

const sizeClasses: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
}

function syncDialog(show: boolean) {
  const el = dialog.value
  if (!el) return
  if (show && !el.open) {
    el.showModal()
  } else if (!show && el.open) {
    el.close()
  }
}

watch(
  () => props.open,
  (show) => syncDialog(show),
  { flush: 'post', immediate: true },
)

onBeforeUnmount(() => {
  if (dialog.value?.open) {
    dialog.value.close()
  }
})

function requestClose() {
  if (!props.busy) {
    emit('close')
  }
}

function onCancel(event: Event) {
  event.preventDefault()
  requestClose()
}

function onBackdropClick(event: MouseEvent) {
  if (event.target === dialog.value) {
    requestClose()
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    :class="[
      'simbg-card simbg-scroll m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto p-0 backdrop:bg-bgn-navy/50',
      sizeClasses[size],
    ]"
    @cancel="onCancel"
    @click="onBackdropClick"
  >
    <div class="simbg-card-header sticky top-0 z-10 flex items-start justify-between gap-4 bg-simbg-surface">
      <div class="min-w-0">
        <h2 :id="titleId" class="text-base font-semibold text-simbg-primary">{{ title }}</h2>
        <p v-if="subtitle" class="mt-0.5 text-sm text-simbg-muted">{{ subtitle }}</p>
      </div>
      <button
        type="button"
        class="simbg-button shrink-0"
        data-variant="ghost"
        aria-label="Tutup dialog"
        :disabled="busy"
        @click="requestClose"
      >
        <AppIcon name="i-lucide-x" class="size-4" />
      </button>
    </div>

    <div class="p-4 sm:p-6">
      <slot />
    </div>

    <div
      v-if="$slots.footer"
      class="flex flex-wrap justify-end gap-2 border-t border-simbg-border bg-simbg-canvas px-4 py-3 sm:px-6"
    >
      <slot name="footer" />
    </div>
  </dialog>
</template>

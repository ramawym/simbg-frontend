<script setup lang="ts">
import { Icon, type IconifyIcon } from '@iconify/vue/offline'
import type { IconName } from './icon-names'

defineProps<{ name: IconName }>()

declare const __SIMBG_ICONS__: Record<IconName, IconifyIcon>
const icons = __SIMBG_ICONS__
</script>

<template>
  <Icon :icon="icons[name]" aria-hidden="true" />
</template>

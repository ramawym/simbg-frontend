<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { muatDataTables, type DataTableApi } from '../services/dataTables'

const props = defineProps<{
  rows: readonly unknown[]
  visibleIds: readonly string[]
  revision?: number
  emptyText: string
}>()

const router = useRouter()
const source = ref<HTMLElement>()
const host = ref<HTMLElement>()
const active = ref(false)
const enhanced = ref(false)
const allowed = computed(() => new Set(props.visibleIds))
let instance: DataTableApi | undefined
let removeSearch: (() => void) | undefined
let disposed = false

function copyRows(table: HTMLTableElement) {
  return Array.from(table.tBodies[0]?.rows || [])
    .filter((row) => row.dataset.rowId !== undefined)
    .map((row) => {
      const clone = row.cloneNode(true) as HTMLTableRowElement
      clone.style.removeProperty('display')
      return clone
    })
}

function numberRows() {
  if (!instance) return
  const start = instance.page.info().start
  instance.column(0, { page: 'current' }).nodes().toArray().forEach((cell, index) => {
    cell.textContent = String(start + index + 1)
  })
}

onMounted(async () => {
  const DataTable = await muatDataTables()
  if (!DataTable || !host.value || disposed) return
  enhanced.value = true
  await nextTick()
  const original = source.value?.querySelector('table')
  if (!original || !host.value || disposed) return
  const copy = original.cloneNode(true) as HTMLTableElement
  copy.tBodies[0]?.replaceChildren(...copyRows(original))
  const search = (settings: { nTable: HTMLTableElement }, cells: string[]) =>
    settings.nTable !== copy || allowed.value.has(cells[1] ?? '')
  // DataTable.ext.search and $.fn.dataTable.ext.search refer to the same registry.
  const filters = DataTable.ext.search
  filters.push(search)
  removeSearch = () => {
    const index = filters.indexOf(search)
    if (index !== -1) filters.splice(index, 1)
  }
  host.value.append(copy)

  try {
    instance = new DataTable(copy, {
      order: [[2, 'desc'], [1, 'asc']],
      columnDefs: [{ targets: [0, -1], orderable: false, searchable: false }],
      layout: { topEnd: null },
      autoWidth: false,
      language: {
        emptyTable: props.emptyText,
        zeroRecords: props.emptyText,
        info: 'Menampilkan _START_–_END_ dari _TOTAL_ data',
        infoEmpty: 'Tidak ada data',
        lengthMenu: 'Tampilkan _MENU_ data',
        paginate: { first: 'Pertama', last: 'Terakhir', next: 'Berikutnya', previous: 'Sebelumnya' },
      },
    })
    instance.on('draw', numberRows)
    numberRows()
    active.value = true
  } catch {
    removeSearch()
    instance?.destroy()
    instance = undefined
    enhanced.value = false
    host.value?.replaceChildren()
  }
})

watch([() => props.rows, () => props.revision], () => {
  const original = source.value?.querySelector('table')
  if (original) instance?.clear().rows.add(copyRows(original)).draw(false)
}, { flush: 'post' })
watch(() => props.visibleIds, () => instance?.draw(), { flush: 'post' })

function openDetail(event: MouseEvent) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
  const link = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[data-detail]')
  const href = link?.dataset.detail
  if (!href) return
  event.preventDefault()
  void router.push(href)
}

onBeforeUnmount(() => {
  disposed = true
  removeSearch?.()
  instance?.destroy()
})
</script>

<template>
  <div v-show="!active" ref="source" class="simbg-table-wrap">
    <slot :enhanced="enhanced" />
  </div>
  <div v-show="active" ref="host" class="dt-host min-w-0" @click="openDetail" />
</template>

<style scoped>
@reference "../../../shared/style.css";

.dt-host :deep(.dt-container .dt-layout-row:not(.dt-layout-table)) {
  @apply m-0 flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-simbg-muted sm:px-6;
}

.dt-host :deep(.dt-container .dt-layout-table),
.dt-host :deep(.dt-container .dt-layout-table .dt-layout-cell) {
  @apply block w-full;
}

.dt-host :deep(.dt-container .dt-layout-table .dt-layout-cell) {
  @apply simbg-scroll overflow-x-auto;
}

.dt-host :deep(.dt-container .dt-length select) {
  @apply me-2 rounded-md border border-simbg-border bg-simbg-surface px-2 py-1 text-sm text-simbg-text;
  @apply focus-visible:outline-2 focus-visible:outline-simbg-primary;
}

.dt-host :deep(.dt-container .dt-paging .dt-paging-button.current) {
  @apply rounded-md border-simbg-primary bg-simbg-primary bg-none text-white!;
}

.dt-host :deep(table.dataTable.simbg-table :is(th, td)) {
  @apply px-4 py-3;
}

.dt-host :deep(table.dataTable.simbg-table th.dt-orderable-asc),
.dt-host :deep(table.dataTable.simbg-table th.dt-orderable-desc) {
  @apply pe-8;
}
</style>

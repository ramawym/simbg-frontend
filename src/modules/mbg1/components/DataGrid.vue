<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import $ from 'jquery'
import DataTable from 'datatables.net-dt'
import 'datatables.net-dt/css/dataTables.dataTables.css'
import type { Api, ConfigColumns } from 'datatables.net'

const props = defineProps<{
  rows: unknown[]
  columns: ConfigColumns[]
  filter: (row: unknown) => boolean
  revision: string
  order?: [number, 'asc' | 'desc'][]
}>()
const element = ref<HTMLTableElement>()
const router = useRouter()
let table: Api | undefined
const customFilter = (
  settings: { nTable: HTMLTableElement },
  _data: unknown,
  dataIndex: number,
) => {
  if (settings.nTable !== element.value) return true
  return props.filter(props.rows[dataIndex])
}
onMounted(() => {
  // Use the exact custom-search lifecycle required by MBG1; never prefilter Vue rows.
  $.fn.dataTable.ext.search.push(customFilter)
  table = new DataTable(element.value!, {
    data: props.rows,
    columns: props.columns,
    order: props.order || [[1, 'asc']],
    pageLength: 10,
    language: {
      emptyTable: 'Belum ada data.',
      zeroRecords: 'Tidak ada data yang sesuai filter.',
      search: 'Cari dalam tabel:',
      lengthMenu: 'Tampilkan _MENU_ data',
      info: '_START_–_END_ dari _TOTAL_ data',
      infoEmpty: '0 data',
      infoFiltered: '(dari _MAX_ data)',
      paginate: { first: 'Awal', last: 'Akhir', next: '›', previous: '‹' },
    },
  })
  $(element.value!).on('click', 'a[data-route]', function (event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const path = $(this).attr('href')
    if (path) router.push(path)
  })
})
watch(
  () => props.revision,
  () => table?.draw(),
)
onBeforeUnmount(() => {
  const index = $.fn.dataTable.ext.search.indexOf(customFilter)
  if (index !== -1) $.fn.dataTable.ext.search.splice(index, 1)
  if (element.value) $(element.value).off('click')
  table?.destroy()
})
</script>
<template>
  <div class="simbg-table-wrap">
    <table ref="element" class="simbg-table display" style="width: 100%"></table>
  </div>
</template>

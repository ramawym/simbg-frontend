<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router';
import VButton from '../../components/common/VButton.vue';
import VInput from '../../components/common/VInput.vue';
import { onMounted, nextTick, ref, onBeforeUnmount } from 'vue';
import { rombelService, type RombelBasicResponse } from '../../services/rombelService';
import { DataTable } from 'simple-datatables';
import VSelect from '../../components/common/VSelect.vue';

import 'simple-datatables/dist/style.css'
import { useAuth } from '../../composables/useAuth';
import router from '../../../../app/router.ts';

const listRombel = ref<RombelBasicResponse[] | null>(null)
const loading = ref(false)
const error = ref('')
const quotaFilterError = ref('')

const route = useRoute()
const selectedStatus = ref<string>((route.query.status as string) || '')

const minKuotaInput = ref<string>("")
const maxKuotaInput = ref<string>("")
const minKuota = ref<number | null>(null)
const maxKuota = ref<number | null>(null)

let dt: DataTable | null = null

async function loadListRombel() {
    loading.value = true
    error.value = ''

    try {
        listRombel.value = await rombelService.findAll(
            selectedStatus.value
        )
        await buildDataTable()
    } catch (err) {
        console.error(err)
        error.value = 'Gagal memuat halaman rombel, coba lagi nanti'
    } finally {
        loading.value = false
    }
}

const buildDataTable = async () => {
    await nextTick()

    const tableElement = document.getElementById('rombel-table') as HTMLTableElement
    if (tableElement && typeof DataTable !== 'undefined') {
        if (dt) {
            dt.destroy()
            dt = null
        }
        dt = new DataTable(tableElement, {
            searchable: true,
            sortable: true,
            perPage: 10,
            perPageSelect: [5, 10, 25, 50],

            columns: [
                {
                    select: 4,
                    type: 'number',
                    searchMethod: (terms, cell, row, column, source) => {
                        const value = String(cell.text ?? cell.data ?? '')

                        if (source === 'quota-range') {
                            const kuota = Number(value)

                            if (!Number.isFinite(kuota)) return false

                            if (minKuota.value !== null && kuota < minKuota.value) {
                                return false
                            }

                            if (maxKuota.value !== null && kuota > maxKuota.value) {
                                return false
                            }

                            return true
                        }

                        // Pencarian teks biasa
                        return terms.every(term =>
                            value.toLowerCase().includes(term.toLowerCase())
                        )
                    }
                }
            ],

            labels: {
                placeholder: "Cari rombel...",
                perPage: "entri per halaman",
                noRows: "Data rombel tidak ditemukan",
                noResults: "Data rombel tidak ditemukan",
                info: "Menampilkan {start} sampai {end} dari {rows} rombel",
            }
        })
    }
}

const handleApplyFilter = async () => {
    const query: Record<string, string> = {}
    if (selectedStatus.value) query.status = selectedStatus.value

    await router.replace({ query })
    window.location.reload()
}

const handleResetFilter = async () => {
    await router.replace({ query: {} })
    window.location.reload()
}

const handleApplyKuotaFilter = () => {
    const min = parseKuota(minKuotaInput.value)
    const max = parseKuota(maxKuotaInput.value)

    if (min !== null && max !== null && min > max) {
        quotaFilterError.value =
            'Minimum kuota tidak boleh melebihi maksimum kuota'
        return
    }

    minKuota.value = min
    maxKuota.value = max

    quotaFilterError.value = ''

    dt?.search('quota-range', [4], 'quota-range')
}

const handleResetKuotaFilter = () => {
    minKuotaInput.value = ''
    maxKuotaInput.value = ''

    minKuota.value = null
    maxKuota.value = null

    quotaFilterError.value = ''

    dt?.search('quota-range', [4], 'quota-range')
}

const parseKuota = (value: string): number | null => {
    if (value.trim() === '') return null

    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
}

onMounted(loadListRombel)

onBeforeUnmount(() => {
    if (dt) {
        dt.destroy();
        dt = null;
    }
});

const {
    canModifyRombel
} = useAuth();
</script>

<template>
    <main class="pt-20 w-full min-h-screen">
        <div class="w-full mx-auto flex flex-col gap-6 py-6 px-10 rounded-xl shadow-md">
            <div class="flex justify-between items-center pb-4 border-b">
                <h1 class="text-2xl font-bold text-gray-800">Daftar Rombongan Belajar</h1>
                <RouterLink to="/mbg2/rombel/create">
                    <VButton v-if="canModifyRombel" class="add-button">Tambah Rombel</VButton>
                </RouterLink>
            </div>

            <div class="flex gap-3">
                <VSelect v-model="selectedStatus" id="status" name="status" label="Status">
                    <option value="">Semua Status</option>
                    <option value="AKTIF">Aktif</option>
                    <option value="DITUTUP">Ditutup</option>
                </VSelect>
                <div class="flex gap-2">
                    <VButton @click="handleApplyFilter" class="add-button">
                        Terapkan
                    </VButton>
                    <button v-if="selectedStatus" @click="handleResetFilter" type="button" class="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 font-medium transition">
                        Reset
                    </button>
                </div>
            </div>

            <div class="flex gap-3">
                <VInput v-model="minKuotaInput" type="number" min="0" id="minKuota" name="minKuota" label="Filter Kuota Minimum" />
                <VInput v-model="maxKuotaInput" type="number" min="0" id="maxKuota" name="maxKuota" label="Filter Kuota Maksimum" />
                <div class="flex gap-2">
                    <VButton @click="handleApplyKuotaFilter" class="add-button">
                        Terapkan
                    </VButton>
                    <button v-if="minKuotaInput || maxKuotaInput" @click="handleResetKuotaFilter" type="button" class="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 font-medium transition">
                        Reset
                    </button>
                </div>
                <p v-if="quotaFilterError" class="text-sm text-red-600">
                    {{ quotaFilterError }}
                </p>
            </div>

            <div v-if="loading" class="flex flex-col items-center justify-center py-16 gap-3">
                <div class="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin">
                </div>
                <p class="text-gray-600 font-medium text-sm">Memuat data rombel...</p>
            </div>

            <div v-else-if="error" class="p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-center">
                <p>{{ error }}</p>
                <button @click="loadListRombel" class="mt-2 px-4 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition">
                    Coba Lagi
                </button>
            </div>

            <div v-show="!loading && !error" class="w-full overflow-x-auto">
                <table id="rombel-table" class="w-full table-fixed text-left border-collapse">
                    <thead>
                        <tr>
                            <th class="py-3 px-4"><span class="flex items-center"> ID </span></th>
                            <th data-searchable="false" class="py-3 px-4"><span class="flex items-center"> Nama Sekolah </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Nama Rombel </span></th>
                            <th data-searchable="false" class="py-3 px-4"><span class="flex items-center"> Tahun Ajaran </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Kuota </span></th>
                            <th data-searchable="false" class="py-3 px-4"><span class="flex items-center"> Terpakai </span></th>
                            <th data-searchable="false" class="py-3 px-4"><span class="flex items-center"> Sisa Kuota </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Status </span></th>
                            <th data-searchable="false" class="py-3 px-4"><span class="flex items-center"> Aksi </span></th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr v-for="rombel in listRombel" :key="rombel.id">
                            <td class="font-bold text-gray-900 whitespace-nowrap py-3 px-4">
                                {{ rombel.id }}
                            </td>
                            <td class="py-3 px-4">{{ rombel.namaSekolah }}</td>
                            <td class="py-3 px-4">{{ rombel.namaRombel }}</td>
                            <td class="py-3 px-4">{{ rombel.tahunAjaran }}</td>
                            <td class="py-3 px-4">{{ rombel.kuotaPenerima }}</td>
                            <td class="py-3 px-4">{{ rombel.jumlahPenerimaTerdaftar }}</td>
                            <td class="py-3 px-4">{{ rombel.sisaKuota }}</td>
                            <td class="py-3 px-4">
                                <span :class="[
                                    'px-2.5 py-1 text-xs font-semibold rounded-full',
                                    rombel.status === 'AKTIF' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                ]">
                                    {{ rombel.status }}
                                </span>
                            </td>
                            <td class="py-3 px-4">
                                <RouterLink :to="`/mbg2/rombel/${rombel.id}`">
                                    <VButton class="detail-button">Detail</VButton>
                                </RouterLink>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </main>
</template>

<style scoped>
@reference "../../assets/main.css";

.add-button {
    @apply bg-slate-600 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium transition;
}

.detail-button {
    @apply bg-slate-600 hover:bg-slate-800 text-white px-3 py-1 rounded text-sm transition;
}

:deep(.datatable-top) {
    @apply flex justify-between items-center pb-4 mb-2 border-b border-gray-100 gap-4;
}

:deep(.datatable-search .datatable-input) {
    @apply border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition w-64;
}

:deep(.datatable-selector) {
    @apply border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500 transition mr-2;
}

:deep(.datatable-bottom) {
    @apply flex justify-between items-center pt-4 mt-2 border-t border-gray-100 text-sm text-gray-600;
}

:deep(.datatable-pagination .datatable-pagination-list) {
    @apply flex gap-1 items-center;
}

:deep(.datatable-pagination .datatable-pagination-list-item a) {
    @apply px-3 py-1 rounded border border-gray-200 text-sm hover:bg-slate-50 hover:text-slate-600 transition;
}

:deep(.datatable-pagination .datatable-pagination-list-item.datatable-active a) {
    @apply bg-slate-600 border-pink-600 text-white font-semibold;
}

:deep(.datatable-sorter) {
    @apply inline-flex items-center gap-1 cursor-pointer hover:text-slate-600 transition;
}

option {
    @apply w-full;
}
</style>
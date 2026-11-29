<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router';
import VButton from '../../components/common/VButton.vue';
import VInput from '../../components/common/VInput.vue';
import { onMounted, nextTick, ref, onBeforeUnmount } from 'vue';
import { laporanService, type LaporanBasicResponse } from '../../services/laporanService';
import { DataTable } from 'simple-datatables';
import VSelect from '../../components/common/VSelect.vue';

import 'simple-datatables/dist/style.css'
import { useAuth } from '../../composables/useAuth';
import router from '../../../../app/router.ts';
import { format } from 'date-fns';

const listLaporan = ref<LaporanBasicResponse[] | null>(null)
const loading = ref(false)
const error = ref('')

const route = useRoute()
const selectedStatus = ref<string>((route.query.status as string) || '')
const selectedJenis = ref<string>((route.query.jenis as string) || '')
const selectedKeparahan = ref<string>((route.query.keparahan as string) || '')

let dt: DataTable | null = null

async function loadListLaporan() {
    loading.value = true
    error.value = ''

    try {
        listLaporan.value = await laporanService.findAll(
            selectedStatus.value,
            selectedJenis.value,
            selectedKeparahan.value
        )
        await buildDataTable()
    } catch (err) {
        console.error(err)
        error.value = 'Gagal memuat halaman laporan insiden, coba lagi nanti'
    } finally {
        loading.value = false
    }
}

const buildDataTable = async () => {
    await nextTick()

    const tableElement = document.getElementById('laporan-table') as HTMLTableElement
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
            labels: {
                placeholder: "Cari laporan...",
                perPage: "entri per halaman",
                noRows: "Data laporan tidak ditemukan",
                noResults: "Data laporan tidak ditemukan",
                info: "Menampilkan {start} sampai {end} dari {rows} laporan",
            }
        })
    }
}

const handleApplyFilter = async () => {
    const query: Record<string, string> = {}
    if (selectedStatus.value) query.status = selectedStatus.value
    if (selectedKeparahan.value) query.keparahan = selectedKeparahan.value
    if (selectedJenis.value) query.jenis = selectedJenis.value

    await router.replace({ query })
    window.location.reload()
}

const handleResetFilter = async () => {
    await router.replace({ query: {} })
    window.location.reload()
}

const bindClassForStatus = (status: string): string => {
    switch (status.toUpperCase()) {
        case "DILAPORKAN":
            return 'bg-blue-100 text-blue-800'
        case "DITINJAU":
            return 'bg-yellow-100 text-yellow-800'
        case "SELESAI":
            return 'bg-green-100 text-green-800'
        default:
            return 'bg-gray-100 text-gray-800'
    }
}

const bindClassForKeparahan = (status: string): string => {
    switch (status.toUpperCase()) {
        case "RINGAN":
            return 'bg-green-700 text-white'
        case "SEDANG":
            return 'bg-yellow-700 text-white'
        case "BERAT":
            return 'bg-red-700 text-white'
        default:
            return 'bg-gray-100 text-gray-800'
    }
}

const formatJenisLaporan = (val: string | null | undefined): string => {
    if (!val) return '-'
    return val.toLowerCase().split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")
}

onMounted(loadListLaporan)

onBeforeUnmount(() => {
    if (dt) {
        dt.destroy();
        dt = null;
    }
});

const {
    canCreateLaporan,
    canAccessLaporanStats
} = useAuth();

</script>

<template>
    <main class="pt-20 w-full min-h-screen">
        <div class="w-full mx-auto flex flex-col gap-6 py-6 px-10 rounded-xl shadow-md">
            <div class="flex justify-between items-center pb-4 border-b">
                <h1 class="text-2xl font-bold text-gray-800">Daftar Laporan Insiden</h1>
                <div class="flex gap-2">
                    <RouterLink to="/mbg2/insiden/create">
                        <VButton v-if="canCreateLaporan" class="add-button">Laporkan Insiden</VButton>
                    </RouterLink>
                    <RouterLink to="/mbg2/insiden/statistik">
                        <VButton v-if="canAccessLaporanStats" class="add-button">Statistik Insiden</VButton>
                    </RouterLink>
                </div>
            </div>

            <div class="flex gap-3">
                <VSelect v-model="selectedStatus" id="status" name="status" label="Status">
                    <option value="">Semua Status</option>
                    <option value="DILAPORKAN">Dilaporkan</option>
                    <option value="DITINJAU">Ditinjau</option>
                    <option value="SELESAI">Selesai</option>
                </VSelect>
                <VSelect v-model="selectedJenis" id="jenis" name="jenis" label="Jenis Insiden">
                    <option value="">Semua Jenis Insiden</option>
                    <option value="KERACUNAN">Keracunan</option>
                    <option value="ALERGI">Alergi</option>
                    <option value="KUALITAS_MAKANAN">Kualitas Makanan</option>
                    <option value="LAINNYA">Lainnya</option>
                </VSelect>
                <VSelect v-model="selectedKeparahan" id="keparahan" name="keparahan" label="Keparahan Insiden">
                    <option value="">Semua Jenis Insiden</option>
                    <option value="RINGAN">Ringan</option>
                    <option value="SEDANG">Sedang</option>
                    <option value="BERAT">Berat</option>
                </VSelect>
                <div class="flex gap-2">
                    <VButton @click="handleApplyFilter" class="add-button">
                        Terapkan
                    </VButton>
                    <button v-if="selectedStatus || selectedJenis || selectedKeparahan" @click="handleResetFilter" type="button" class="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 font-medium transition">
                        Reset
                    </button>
                </div>
            </div>

            <div v-if="loading" class="flex flex-col items-center justify-center py-16 gap-3">
                <div class="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin">
                </div>
                <p class="text-gray-600 font-medium text-sm">Memuat data laporan...</p>
            </div>

            <div v-else-if="error" class="p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-center">
                <p>{{ error }}</p>
                <button @click="loadListLaporan" class="mt-2 px-4 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition">
                    Coba Lagi
                </button>
            </div>

            <div v-show="!loading && !error" class="w-full overflow-x-auto">
                <table id="laporan-table" class="w-full table-fixed text-left border-collapse">
                    <thead>
                        <tr>
                            <th class="py-3 px-4"><span class="flex items-center"> ID </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Sekolah </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Tanggal Kejadian </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Jenis Insiden </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Tingkat Keparahan </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Jumlah Terdampak </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Status </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Aksi </span></th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr v-for="laporan in listLaporan" :key="laporan.id">
                            <td class="font-bold text-gray-900 whitespace-nowrap py-3 px-4">
                                {{ laporan.id }}
                            </td>
                            <td class="py-3 px-4">{{ laporan.namaSekolah }}</td>
                            <td class="py-3 px-4">{{ format(new Date(laporan.tanggalKejadian), 'd MMM yyyy') }}</td>
                            <td class="py-3 px-4">{{ formatJenisLaporan(laporan.jenis) }}</td>
                            <td class="py-3 px-4">
                                <span :class="[
                                    'px-2.5 py-1 text-xs font-semibold rounded-full',
                                    bindClassForKeparahan(laporan.tingkatKeparahan)
                                ]">
                                    {{ laporan.tingkatKeparahan }}
                                </span>
                            </td>
                            <td class="py-3 px-4">{{ laporan.jumlahTerdampak }}</td>
                            <td class="py-3 px-4">
                                <span :class="[
                                    'px-2.5 py-1 text-xs font-semibold rounded-full',
                                    bindClassForStatus(laporan.status)
                                ]">
                                    {{ laporan.status }}
                                </span>
                            </td>
                            <td class="py-3 px-4">
                                <RouterLink :to="`/mbg2/insiden/${laporan.id}`">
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
    @apply bg-slate-600 hover:bg-slate-800 text-white px-4 py-2 rounded-lg transition;
}

.extra-options-button {
    @apply border border-black hover:bg-slate-200 text-black px-4 py-2 rounded-lg transition;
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
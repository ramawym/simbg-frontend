<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router';
import VButton from '../../components/common/VButton.vue';
import VTextArea from '../../components/common/VTextArea.vue';
import { onMounted, nextTick, ref, onBeforeUnmount } from 'vue';
import { laporanService, type LaporanResponse, type FinishLaporanRequest } from '../../services/laporanService';
import { type PenerimaBasicResponse } from '../../services/penerimaService';
import { type RiwayatLaporanResponse } from '../../services/riwayatLaporanService';
import { DataTable } from 'simple-datatables';
import { format } from 'date-fns';

import 'simple-datatables/dist/style.css'
import { useAuth } from '../../composables/useAuth';

const route = useRoute()
const { id: laporanId } = route.params as { id: string }

const laporan = ref<LaporanResponse | null>(null)
const riwayatLaporan = ref<RiwayatLaporanResponse[] | null>(null)
const penerimaAlergi = ref<PenerimaBasicResponse[] | null>(null)

const loading = ref(false)
const error = ref('')

const showCheckModal = ref(false)
const isCheckingLaporan = ref(false)

const showFinishModal = ref(false)
const isFinishingLaporan = ref(false)
const finishError = ref('')
const tindakLanjutInput = ref('')

let riwayatDt: DataTable | null = null
let alergiDt: DataTable | null = null

async function loadLaporan() {
    loading.value = true
    error.value = ''

    try {
        laporan.value = await laporanService.findLaporanById(laporanId)
        riwayatLaporan.value = laporan.value.riwayat
        penerimaAlergi.value = laporan.value.penerimaAlergi
        await buildDataTables()
    } catch (err) {
        console.error(err)
        error.value = 'Gagal memuat data laporan, coba lagi nanti'
    } finally {
        loading.value = false
    }
}

const buildDataTables = async () => {
    await nextTick()

    const riwayatTableElement = document.getElementById('riwayat-table') as HTMLTableElement
    if (riwayatTableElement && typeof DataTable !== 'undefined') {
        if (riwayatDt) {
            riwayatDt.destroy()
            riwayatDt = null
        }
        riwayatDt = new DataTable(riwayatTableElement, {
            searchable: false,
            sortable: false,
            perPage: 10,
            perPageSelect: [5, 10, 25, 50],
            labels: {
                perPage: "entri per halaman",
                noRows: "Data riwayat tidak ditemukan",
                noResults: "Data riwayat tidak ditemukan",
                info: "Menampilkan {start} sampai {end} dari {rows} riwayat",
            }
        })
    }

    const allergyTableElement = document.getElementById('alergi-table') as HTMLTableElement
    if (allergyTableElement && typeof DataTable !== 'undefined') {
        if (alergiDt) {
            alergiDt.destroy()
            alergiDt = null
        }
        alergiDt = new DataTable(allergyTableElement, {
            searchable: false,
            sortable: false,
            perPage: 10,
            perPageSelect: [5, 10, 25, 50],
            labels: {
                perPage: "entri per halaman",
                noRows: "Data penerima tidak ditemukan",
                noResults: "Data penerima tidak ditemukan",
                info: "Menampilkan {start} sampai {end} dari {rows} penerima",
            }
        })
    }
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

const bindClassForPenerimaStatus = (status: string): string => {
    switch (status.toUpperCase()) {
        case "DIAJUKAN":
            return 'bg-blue-100 text-blue-800'
        case "TERVERIFIKASI":
            return 'bg-yellow-100 text-yellow-800'
        case "AKTIF":
            return 'bg-green-100 text-green-800'
        case "NONAKTIF":
            return 'bg-gray-100 text-gray-800'
        case "DITOLAK":
            return 'bg-red-100 text-red-800'
        default:
            return 'bg-gray-100 text-gray-800'
    }
}

const formatJenisLaporan = (val: string | null | undefined): string => {
    if (!val) return '-'
    return val.toLowerCase().split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")
}

const formatKondisiKhusus = (val: string | null | undefined): string => {
    if (!val) return '-'
    return val.toLowerCase().split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")
}

const handleCheckLaporan = async () => {
    isCheckingLaporan.value = true
    try {
        // Sesuaikan nama method service dengan backend kamu (contoh: activatePenerima)
        await laporanService.checkLaporan(laporanId)
        showCheckModal.value = false
        window.location.reload()
    } catch (err) {
        console.error(err)
        alert('Gagal meninjau laporan.')
    } finally {
        isCheckingLaporan.value = false
    }
}

const openFinishModal = () => {
    tindakLanjutInput.value = ''
    finishError.value = ''
    showFinishModal.value = true
}

const handleFinishLaporan = async () => {
    if (!tindakLanjutInput.value.trim()) {
        finishError.value = 'Tindak lanjut wajib diisi.'
        return
    }

    isFinishingLaporan.value = true
    finishError.value = ''

    // Bangun DTO request untuk dikirim ke backend
    const payload: FinishLaporanRequest = {
        laporanId: laporanId,
        tindakLanjut: tindakLanjutInput.value.trim(),
    }

    try {
        await laporanService.finishLaporan(payload)
        showFinishModal.value = false
        window.location.reload()
    } catch (err: any) {
        console.error(err)
        finishError.value =
            err.response?.data?.message ||
            err.response?.data?.error ||
            'Gagal menyelesaikan laporan. Silakan coba lagi.'
    } finally {
        isFinishingLaporan.value = false
    }
}

onMounted(loadLaporan)

onBeforeUnmount(() => {
    if (riwayatDt) {
        riwayatDt.destroy();
        riwayatDt = null;
    }
    if (alergiDt) {
        alergiDt.destroy();
        alergiDt = null;
    }
});

const {
    canProcessLaporan,
} = useAuth();

</script>

<template>
    <main class="flex flex-col gap-5 w-full min-h-screen pt-24 py-10 px-4 overflow-y-auto">
        <div class="mx-auto w-full flex flex-col gap-4 bg-white drop-shadow-xl p-6 px-10 md:p-8 rounded-2xl divide-y">
            <div v-if="loading" class="flex flex-col items-center justify-center py-16 gap-3">
                <div class="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin">
                </div>
                <p class="text-gray-600 font-medium text-sm">Memuat data laporan...</p>
            </div>

            <div v-else-if="error" class="p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-center">
                <p>{{ error }}</p>
                <button @click="loadLaporan" class="mt-2 px-4 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition">
                    Coba Lagi
                </button>
            </div>

            <div v-if="laporan">
                <!--Title-->
                <div class="w-full flex flex-row justify-between">
                    <div>
                        <h1 class="text-slate-600 font-bold text-2xl">{{ laporan.id }}</h1>
                    </div>

                    <!--Actions-->
                    <div class="flex flex-row gap-2">
                        <!-- Tombol Peninjauan Pemicu Modal -->
                        <span>
                            <VButton v-if="laporan.status === 'DILAPORKAN' && canProcessLaporan" @click="showCheckModal = true" class="bg-yellow-100 hover:bg-yellow-200 text-yellow-800">
                                Tinjau Laporan
                            </VButton>
                        </span>

                        <!-- Tombol Penyelesaian Pemicu Modal -->
                        <span>
                            <VButton v-if="laporan.status === 'DITINJAU' && canProcessLaporan" @click="openFinishModal" class="bg-green-100 hover:bg-green-200 text-green-800">
                                Selesaikan Laporan
                            </VButton>
                        </span>
                    </div>
                </div>

                <!--Information-->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 py-6">
                    <div class="md:col-span-2">
                        <span class="text-sm text-gray-500">Status Laporan</span>
                        <p :class="['text-lg font-bold p-2 text-center', bindClassForStatus(laporan.status)]">{{ laporan.status }}</p>
                    </div>

                    <div>
                        <span class="text-sm text-gray-500">Sekolah</span>
                        <p class="text-lg font-bold">{{ laporan.namaSekolah }}</p>
                    </div>

                    <div>
                        <span class="text-sm text-gray-500">Tanggal Kejadian</span>
                        <p class="text-lg font-bold">{{ format(new Date(laporan.tanggalKejadian), 'd MMM yyyy') }}</p>
                    </div>

                    <div>
                        <span class="text-sm text-gray-500">Jenis Insiden</span>
                        <p class="text-lg font-bold">{{ formatJenisLaporan(laporan.jenis) }}</p>
                    </div>

                    <div>
                        <span class="text-sm text-gray-500">Jumlah Penerima Terdampak</span>
                        <p class="text-lg font-bold">{{ laporan.jumlahTerdampak }}</p>
                    </div>

                    <div>
                        <span class="text-sm text-gray-500">Keparahan Insiden</span>
                        <p :class="['w-fit mt-1 px-2.5 py-1 text-sm font-semibold rounded-full', bindClassForKeparahan(laporan.tingkatKeparahan)]">{{ laporan.tingkatKeparahan }}</p>
                    </div>

                    <div>
                        <span class="text-sm text-gray-500">Deskripsi Insiden</span>
                        <p class="text-lg font-bold">{{ laporan.deskripsi }}</p>
                    </div>

                    <!--Data Pengiriman-->
                    <div v-if="laporan.pengirimanId" class="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 py-3 px-2 border border-black rounded-md">
                        <div class="col-span-2">
                            <h1 class="text-slate-600 font-bold text-xl">Data Pengiriman</h1>
                        </div>

                        <div>
                            <span class="text-sm text-gray-500">ID Pengiriman</span>
                            <p class="text-lg font-bold">{{ laporan.pengirimanId }}</p>
                        </div>

                        <div v-if="laporan.tanggalPengiriman">
                            <span class="text-sm text-gray-500">Tanggal Pengiriman</span>
                            <p class="text-lg font-bold">{{ format(new Date(laporan.tanggalPengiriman), 'd MMM yyyy') }}</p>
                        </div>

                        <div v-if="laporan.dapurId" class="col-span-2">
                            <span class="text-sm text-gray-500">Dapur</span>
                            <p class="text-lg font-bold">{{ laporan.dapurId }} - {{ laporan.namaDapur }}</p>
                        </div>
                    </div>

                    <!--Data Menu Siklus-->
                    <div v-if="laporan.menuSiklusId" class="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 py-3 px-2 border border-black rounded-md">
                        <div class="col-span-2">
                            <h1 class="text-slate-600 font-bold text-xl">Data Menu Siklus</h1>
                        </div>

                        <div>
                            <span class="text-sm text-gray-500">ID Menu</span>
                            <p class="text-lg font-bold">{{ laporan.menuSiklusId }}</p>
                        </div>

                        <div>
                            <span class="text-sm text-gray-500">Nama Menu</span>
                            <p class="text-lg font-bold">{{ laporan.namaMenu }}</p>
                        </div>
                    </div>

                    <div>
                        <span class="text-sm text-gray-500">Dilaporkan Oleh</span>
                        <p class="text-lg font-bold">{{ laporan.namaPelapor }}</p>
                    </div>

                    <div v-if="laporan.namaPeninjau">
                        <span class="text-sm text-gray-500">Ditinjau Oleh</span>
                        <p class="text-lg font-bold">{{ laporan.namaPeninjau }}</p>
                    </div>

                    <div v-if="laporan.tindakLanjut">
                        <span class="text-sm text-gray-500">Tindak Lanjut</span>
                        <p class="text-lg font-bold">{{ laporan.tindakLanjut }}</p>
                    </div>
                </div>
            </div>
        </div>

        <!--Tabel Penerima Alergi (ditampilkan hanya jika jenis laporan ALERGI)-->
        <div v-if="laporan && laporan.jenis === 'ALERGI' && penerimaAlergi" class="mx-auto w-full flex flex-col gap-4 bg-white drop-shadow-xl p-6 px-10 md:p-8 rounded-2xl divide-y">
            <h1 class="text-slate-600 font-bold text-2xl">Penerima Alergi di Sekolah</h1>

            <div v-if="loading" class="flex flex-col items-center justify-center py-16 gap-3">
                <div class="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin"></div>
                <p class="text-gray-600 font-medium text-sm">Memuat data penerima alergi...</p>
            </div>

            <div v-else-if="error" class="p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-center">
                <p>{{ error }}</p>
                <button @click="loadLaporan" class="mt-2 px-4 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition">
                    Coba Lagi
                </button>
            </div>

            <div v-show="!loading && !error" class="w-full overflow-x-auto">
                <table id="alergi-table" class="w-full table-fixed text-left border-collapse">
                    <thead>
                        <tr>
                            <th class="py-3 px-4"><span class="flex items-center"> ID </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Nama </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> NISN </span></th>
                            <th data-searchable="false" class="py-3 px-4"><span class="flex items-center"> Rombel/Sekolah </span></th>
                            <th data-searchable="false" class="py-3 px-4"><span class="flex items-center"> Kondisi Khusus </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Status </span></th>
                            <th data-searchable="false" class="py-3 px-4"><span class="flex items-center"> Aksi </span></th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr v-for="penerima in penerimaAlergi" :key="penerima.id">
                            <td class="font-bold text-gray-900 whitespace-nowrap py-3 px-4">
                                {{ penerima.id }}
                            </td>
                            <td class="py-3 px-4">{{ penerima.nama }}</td>
                            <td class="py-3 px-4">{{ penerima.nisn }}</td>
                            <td class="py-3 px-4">{{ penerima.namaRombel }} - {{ penerima.namaSekolah }}</td>
                            <td class="py-3 px-4">{{ formatKondisiKhusus(penerima.kondisiKhusus) }}</td>
                            <td class="py-3 px-4">
                                <span :class="[
                                    'px-2.5 py-1 text-xs font-semibold rounded-full',
                                    bindClassForPenerimaStatus(penerima.status)
                                ]">
                                    {{ penerima.status }}
                                </span>
                            </td>
                            <td class="py-3 px-4">
                                <RouterLink :to="`/mbg2/penerima/${penerima.id}`">
                                    <VButton class="detail-button">Detail</VButton>
                                </RouterLink>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Tabel Riwayat -->
        <div class="mx-auto w-full flex flex-col gap-4 bg-white drop-shadow-xl p-6 px-10 md:p-8 rounded-2xl divide-y">
            <h1 class="text-slate-600 font-bold text-2xl">Riwayat Pemrosesan Laporan</h1>

            <div v-if="loading" class="flex flex-col items-center justify-center py-16 gap-3">
                <div class="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin">
                </div>
                <p class="text-gray-600 font-medium text-sm">Memuat data riwayat...</p>
            </div>

            <div v-else-if="error" class="p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-center">
                <p>{{ error }}</p>
                <button @click="loadLaporan" class="mt-2 px-4 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition">
                    Coba Lagi
                </button>
            </div>

            <div v-show="!loading && !error" class="w-full overflow-x-auto">
                <table id="riwayat-table" class="w-full table-fixed text-left border-collapse">
                    <thead>
                        <tr>
                            <th class="py-3 px-4"><span class="flex items-center"> Tanggal </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Perpindahan Status </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Keterangan </span></th>
                            <th class="py-3 px-4"><span class="flex items-center"> Pelaku </span></th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr v-for="riwayat in riwayatLaporan" :key="riwayat.id">
                            <td class="font-bold text-gray-900 whitespace-nowrap py-3 px-4">
                                {{ format(new Date(riwayat.tanggalPerubahan), 'd MMM yyyy, hh:mm') }}
                            </td>
                            <td class="py-3 px-4 flex flex-row gap-1 items-center">
                                <div v-if="riwayat.statusSebelumnya" :class="[
                                    'px-2.5 py-1 text-xs font-semibold rounded-full',
                                    bindClassForStatus(riwayat.statusSebelumnya)
                                ]">
                                    {{ riwayat.statusSebelumnya }}
                                </div>
                                <span v-if="riwayat.statusSebelumnya">→</span>
                                <div :class="[
                                    'px-2.5 py-1 text-xs font-semibold rounded-full',
                                    bindClassForStatus(riwayat.statusBaru)
                                ]">
                                    {{ riwayat.statusBaru }}
                                </div>
                            </td>
                            <td class="py-3 px-4 font-bold">{{ riwayat.keterangan }}</td>
                            <td class="py-3 px-4 font-bold">{{ riwayat.namaPelaku }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Dialog Modal Aktivasi -->
        <div v-if="showCheckModal" class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4">
                <h2 class="text-xl font-bold text-gray-900">Konfirmasi Peninjauan</h2>
                <p class="text-gray-600 text-sm">
                    Apakah Anda yakin ingin mengubah status laporan
                    <span class="font-bold text-gray-900">{{ laporan?.id }}</span>
                    menjadi <span class="font-bold text-gray-900">Ditinjau</span>?
                </p>

                <div class="flex justify-end gap-3 pt-2">
                    <VButton type="button" @click="showCheckModal = false" :disabled="isCheckingLaporan" class="bg-gray-200 hover:bg-gray-300 text-gray-800">
                        Batal
                    </VButton>
                    <VButton type="button" @click="handleCheckLaporan" :disabled="isCheckingLaporan" class="bg-yellow-600 hover:bg-yellow-700 text-white font-semibold flex items-center gap-2">
                        <span v-if="isCheckingLaporan" class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        {{ isCheckingLaporan ? 'Memproses...' : 'Tinjau' }}
                    </VButton>
                </div>
            </div>
        </div>

        <!-- Dialog Modal Penyelesaian Laporan -->
        <div v-if="showFinishModal" class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-sm">
            <form @submit.prevent="handleFinishLaporan" class="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl flex flex-col gap-4">
                <h2 class="text-xl font-bold text-gray-900">Selesaikan Laporan</h2>
                <p class="text-gray-600 text-sm">
                    Masukkan rincian tindak lanjut yang telah dilakukan untuk menyelesaikan laporan
                    <span class="font-bold text-gray-900">{{ laporan?.id }}</span>.
                </p>

                <!-- Pesan Error Validasi / Backend di dalam Modal -->
                <div v-if="finishError" class="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                    {{ finishError }}
                </div>

                <VTextArea id="tindakLanjut" name="tindakLanjut" v-model="tindakLanjutInput" label="Tindak Lanjut" placeholder="Jelaskan langkah penanganan atau penyelesaian insiden..." required />

                <div class="flex justify-end gap-3 pt-2">
                    <VButton type="button" @click="showFinishModal = false" :disabled="isFinishingLaporan" class="bg-gray-200 hover:bg-gray-300 text-gray-800">
                        Batal
                    </VButton>
                    <VButton type="submit" :disabled="isFinishingLaporan" class="bg-green-600 hover:bg-green-700 text-white font-semibold flex items-center gap-2">
                        <span v-if="isFinishingLaporan" class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        {{ isFinishingLaporan ? 'Memproses...' : 'Selesaikan' }}
                    </VButton>
                </div>
            </form>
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
</style>
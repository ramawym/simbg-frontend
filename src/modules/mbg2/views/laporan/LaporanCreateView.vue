<script setup lang="ts">
import LaporanForm from '../../components/forms/laporan/LaporanForm.vue';
import { laporanService, type CreateLaporanRequest } from '../../services/laporanService';
import { reactive } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { toast } from 'vue-sonner';

const route = useRoute()
const router = useRouter()

const profileModel = reactive<CreateLaporanRequest>({
    sekolahId: '',
    pengirimanId: '',
    tanggalKejadian: '',
    jenis: '',
    tingkatKeparahan: '',
    jumlahTerdampak: '',
    deskripsi: ''
})

const addLaporan = async (bodyRequest: CreateLaporanRequest) => {
    const laporan = await laporanService.createLaporan(bodyRequest)
    if (laporan) {
        const laporanId = laporan.id
        router.push(`/mbg2/insiden/${laporanId}`)
    } else {
        toast.error('Gagal mendaftarkan data laporan. Coba lagi nanti')
        return
    }
    toast.success('Insiden dilaporkan!')
}

</script>

<template>
    <main class="w-full min-h-screen pt-24 py-10 px-4 overflow-y-auto">
        <div class="mx-auto w-full bg-white shadow-lg rounded-2xl p-6 px-10 md:p-8 flex flex-col gap-4">
            <h1 class="text-slate-600 font-bold text-xl">Laporkan Insiden</h1>
            <LaporanForm :profile-model="profileModel" :action="addLaporan"/>
        </div>
    </main>
</template>
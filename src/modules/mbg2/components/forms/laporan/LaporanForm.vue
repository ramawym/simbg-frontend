<script setup lang="ts">
import VInput from '../../common/VInput.vue';
import VButton from '../../common/VButton.vue';
import VSelect from '../../common/VSelect.vue';
import { onMounted, type PropType, ref, toRefs, watch } from 'vue';
import { useRouter } from 'vue-router';
import { type CreateLaporanRequest } from '../../../services/laporanService.ts';
import { sekolahService, type SekolahBasicResponse } from '../../../services/sekolahService.ts';
import { externalService, type Pengiriman } from '../../../services/externalService.ts';
import VTextArea from '../../../components/common/VTextArea.vue';

const router = useRouter();

const loading = ref(false)
const loadingPengiriman = ref(false)
const errorMessage = ref('')

const props = defineProps({
    action: {
        type: Function as PropType<(data: CreateLaporanRequest) => Promise<void>>,
        required: true,
    },
    profileModel: {
        type: Object as PropType<CreateLaporanRequest>,
        required: true,
    },
})

const model = toRefs(props).profileModel;
const emit = defineEmits(['update:modelValue'])
const listSekolah = ref<SekolahBasicResponse[]>([])
const selectedSekolah = ref("")

const listPengiriman = ref<Pengiriman[]>([])

watch(() => model, (newValue) => {
    emit('update:modelValue', newValue);
}, { deep: true })

const getSekolah = async () => {
    listSekolah.value = await sekolahService.findActive();
}

const getPengiriman = async (sekolahId: string) => {
    if (!sekolahId) {
        listPengiriman.value = []
        return
    }

    loadingPengiriman.value = true
    try {
        listPengiriman.value = await externalService.getPengirimanTersedia(sekolahId)
    } catch (err) {
        console.error('Gagal memuat pengiriman:', err)
        listPengiriman.value = []
    } finally {
        loadingPengiriman.value = false
    }
}

watch(selectedSekolah, async (newSekolahId) => {
    // Sinkronkan ke model form & reset pengiriman yang dipilih sebelumnya
    model.value.sekolahId = newSekolahId
    model.value.pengirimanId = ''

    await getPengiriman(newSekolahId)
})

const handleSubmit = async () => {
    loading.value = true
    errorMessage.value = ''

    try {
        await props.action(model.value)
    } catch (err: any) {
        console.error('Submit Error:', err)
        errorMessage.value = 
            err.response?.data?.message || 
            err.response?.data?.error || 
            'Terjadi kesalahan saat menyimpan data laporan. Silakan periksa kembali isian Anda.'
    } finally {
        loading.value = false
    }
}

onMounted(async () => {
    await getSekolah()
    if (selectedSekolah.value) {
        await getPengiriman(selectedSekolah.value)
    }
})
</script>

<template>
    <form @submit.prevent="handleSubmit" class="flex flex-col gap-6 py-4">
        <div 
            v-if="errorMessage" 
            class="p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center justify-between"
        >
            <div class="flex items-center gap-2">
                <svg class="w-5 h-5 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
                </svg>
                <div class="flex flex-col gap-2">
                    <h2 class="text-xl font-bold">Terjadi kesalahan</h2>
                    <span>{{ errorMessage }}</span>
                </div>
            </div>
            <button 
                type="button" 
                @click="errorMessage = ''" 
                class="text-red-400 hover:text-red-600 font-bold ml-4"
            >
                &times;
            </button>
        </div>

        <!--Row 1: Sekolah, Pengiriman & Tanggal Peristiwa-->
        <div class="grid grid-cols-3 gap-4">
            <VSelect v-model="selectedSekolah" id="sekolahId" name="sekolahId" label="Sekolah" required>
                <option value="">Pilih sekolah...</option>
                <option v-for="s in listSekolah" :key="s.id" :value="s.id">{{ s.namaSekolah }}</option>
            </VSelect>
            <VSelect v-model="model.pengirimanId" id="pengirimanId" name="pengirimanId" label="Pengiriman">
                <option value="">Tanpa Pengiriman</option>
                <option v-for="p in listPengiriman" :key="p.id" :value="p.id">{{ p.id }}</option>
            </VSelect>
            <VInput v-model="model.tanggalKejadian" type="date" id="tanggalKejadian" name="tanggalKejadian" label="Tanggal Kejadian" required/>
        </div>

        <!--Row 2: Jenis, Tingkat Keparahan, Jumlah Terdampak-->
        <div class="grid grid-cols-3 gap-4">
            <VSelect v-model="model.jenis" id="jenis" name="jenis" label="Jenis Insiden" required>
                <option value="">Pilih jenis insiden...</option>
                <option value="KERACUNAN">Keracunan</option>
                <option value="ALERGI">Alergi</option>
                <option value="KUALITAS_MAKANAN">Kualitas Makanan</option>
                <option value="LAINNYA">Lainnya</option>
            </VSelect>
            <VSelect v-model="model.tingkatKeparahan" id="tingkatKeparahan" name="tingkatKeparahan" label="Tingkat Keparahan Insiden" required>
                <option value="">Pilih tingkat...</option>
                <option value="RINGAN">Ringan</option>
                <option value="SEDANG">Sedang</option>
                <option value="BERAT">Berat</option>
            </VSelect>
            <VInput v-model="model.jumlahTerdampak" type="number" min="1" id="jumlahTerdampak" name="jumlahTerdampak" label="Jumlah Terdampak" required/>
        </div>

        <!--Row 3: Deskripsi-->
        <div class="grid grid-cols-3 gap-4">
            <VTextArea v-model="model.deskripsi" id="deskripsi" name="deskripsi" label="Deskripsi Insiden" class="col-span-3" required/>
        </div>

        <div class="flex justify-end gap-2 pt-4">
            <VButton @click="router.back()" type="button" class="bg-slate-600 hover:bg-slate-800 text-white">Batal</VButton>
            <VButton type="submit" :disabled="loading" class="bg-slate-600 hover:bg-slate-800 text-white disabled:opacity-50 cursor-pointer">
                {{ loading ? 'Menyimpan...' : 'Simpan' }}
            </VButton>
        </div>
    </form>
</template>

<style scoped></style>
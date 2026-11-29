<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { penerimaService, type PenerimaResponse, type UpdatePenerimaRequest } from '../../services/penerimaService'
import UpdatePenerimaForm from '../../components/forms/penerima/UpdatePenerimaForm.vue'
import { toast } from 'vue-sonner'
import { format } from 'date-fns'
import { useAuth } from '../../composables/useAuth'

const route = useRoute()
const router = useRouter()
const penerimaId = route.params.id as string

const isLoaded = ref(false)
const penerimaIsActive = ref(false)

const rombelString = ref<string>("")

const penerimaModel = ref<UpdatePenerimaRequest>({
  id: '',
  nama: '',
  jenisKelamin: '',
  tanggalLahir: '',
  kondisiKhusus: '',
  keterangan: '',
  nisn: '',
  rombelId: ''
})

onMounted(async () => {
  try {
    const data = await penerimaService.findPenerimaById(penerimaId)

    const rawDate = data.tanggalLahir
      ? new Date(data.tanggalLahir)
      : new Date();

    // Set data yang didapat dari backend ke model
    penerimaModel.value = {
      id: data.id,
      nama: data.nama,
      jenisKelamin: data.jenisKelamin,
      tanggalLahir: format(rawDate, 'yyyy-MM-dd'),
      kondisiKhusus: data.kondisiKhusus,
      keterangan: data.keterangan,
      nisn: data.nisn,
      rombelId: data.rombelId
    }
    rombelString.value = data.rombelId + " - " + data.namaRombel + " - " + data.namaSekolah

    if (data.status == "AKTIF") {
      penerimaIsActive.value = true
    }

    isLoaded.value = true
  } catch (error) {
    toast.error('Gagal memuat data penerima.')
  }
})

const handleUpdate = async (formData: UpdatePenerimaRequest) => {
  const payload: UpdatePenerimaRequest = {
    ...formData,
    id: penerimaId,
  }

  if (await penerimaService.updatePenerima(payload)) {
    toast.success('Data penerima berhasil diperbarui!')
    router.push(`/mbg2/penerima/${penerimaId}`);
  } else {
    toast.error('Gagal memperbarui data penerima. Coba lagi nanti');
  }
}
</script>

<template>
  <main class="w-full min-h-screen pt-24 py-10 px-4 overflow-y-auto">
    <div class="mx-auto w-full bg-white shadow-lg rounded-2xl p-6 px-10 md:p-8 flex flex-col gap-4">
      <h1 class="text-slate-600 font-bold text-xl">Update Penerima</h1>

      <!-- Form hanya dirender saat data backend selesai dimuat -->
      <UpdatePenerimaForm v-if="isLoaded" :profile-model="penerimaModel" :rombel-display="rombelString" :action="handleUpdate" :penerima-is-active-display="penerimaIsActive" />

      <!-- Indicator saat fetching data -->
      <div v-else class="py-10 text-center text-slate-500">
        Memuat data penerima...
      </div>
    </div>
  </main>
</template>
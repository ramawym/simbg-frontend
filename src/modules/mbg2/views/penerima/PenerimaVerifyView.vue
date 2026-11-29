<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { penerimaService, type PenerimaResponse, type VerifyPenerimaRequest } from '../../services/penerimaService'
import VerifyPenerimaForm from '../../components/forms/penerima/VerifyPenerimaForm.vue'
import { toast } from 'vue-sonner'

const route = useRoute()
const router = useRouter()
const penerimaId = route.params.id as string

const isLoaded = ref(false)

const penerimaDetail = ref<PenerimaResponse | null>(null)

const penerimaModel = ref<VerifyPenerimaRequest>({
    id: '',
    catatan: ''
})

onMounted(async () => {
  try {
    const data = await penerimaService.findPenerimaById(penerimaId)
    
    // Set data yang didapat dari backend ke model
    penerimaDetail.value = data
    penerimaModel.value.id = data.id
    
    isLoaded.value = true
  } catch (error) {
    toast.error('Gagal memuat data penerima.')
  }
})

const handleVerify = async (formData: VerifyPenerimaRequest) => {
  const payload: VerifyPenerimaRequest = {
    ...formData,
    id: penerimaId,
  }

  await penerimaService.verifyPenerima(payload)
  toast.success('Penerima berhasil diverifikasi!')
  router.push(`/mbg2/penerima/${penerimaId}`)
}
</script>

<template>
  <main class="w-full min-h-screen pt-24 py-10 px-4 overflow-y-auto">
    <div class="mx-auto w-full max-w-3xl bg-white shadow-lg rounded-2xl p-6 md:p-8 flex flex-col gap-4">
      <h1 class="text-slate-600 font-bold text-xl">Verifikasi Penerima</h1>
      
      <!-- Form hanya dirender saat data backend selesai dimuat -->
      <VerifyPenerimaForm 
        v-if="penerimaDetail && isLoaded" 
        :profile-model="penerimaModel" 
        :penerima="penerimaDetail"
        :action="handleVerify"
      />

      <!-- Indicator saat fetching data -->
      <div v-else class="py-10 text-center text-slate-500">
        Memuat data penerima...
      </div>
    </div>
  </main>
</template>
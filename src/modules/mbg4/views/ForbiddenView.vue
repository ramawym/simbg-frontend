<template><main class="forbidden-page"><section class="forbidden-card"><p class="forbidden-code">403</p><h1>Akses tidak diizinkan</h1><p>Peran akun Anda tidak memiliki izin untuk membuka halaman ini.</p><button type="button" class="button button-primary" @click="backToHome">{{ isSchoolOperator ? 'Kembali ke Login' : 'Kembali' }}</button></section></main></template>
<script setup lang="ts">
import { useRouter } from 'vue-router'
import { authService } from '../services/simbgService'

const router = useRouter()
const isSchoolOperator = authService.currentUser()?.role === 'OPERATOR_SEKOLAH'

const backToHome = () => {
  const user = authService.currentUser()
  if (user?.role === 'OPERATOR_SEKOLAH') {
    authService.logout()
    router.replace('/mbg4/login')
    return
  }
  if (user?.role === 'AHLI_GIZI') {
    router.replace('/mbg4/persediaan')
    return
  }
  if (['ADMIN', 'KOORDINATOR_BGN', 'KEPALA_SPPG', 'PETUGAS_SPPG'].includes(user?.role ?? '')) {
    router.replace('/mbg4/')
    return
  }
  authService.logout()
  router.replace('/mbg4/login')
}
</script>
<style scoped>.forbidden-page{display:grid;min-height:100vh;place-items:center;padding:24px;background:#f5f7fb}.forbidden-card{max-width:460px;padding:48px;border:1px solid #edf0f5;border-radius:18px;background:#fff;box-shadow:0 13px 30px rgba(23,45,80,.05);text-align:center}.forbidden-code{margin:0;color:#2869e8;font-size:56px;font-weight:850;line-height:1}.forbidden-card h1{margin:16px 0 10px;color:#27364f;font-size:24px}.forbidden-card>p:last-of-type{margin:0 0 28px;color:#7d899b;line-height:1.6}</style>

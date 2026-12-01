<template>
  <main class="auth-page">
    <section class="auth-panel">
      <div class="auth-brand"><span class="auth-mark">S</span><div><strong>SIMBG</strong></div></div>
      <div class="auth-heading">
        <p class="auth-eyebrow">SI Makan Bergizi Gratis</p>
        <h1>Daftar Akun Baru</h1>
        <p class="auth-subtitle">Buat akun untuk mengakses sistem SIMBG.</p>
      </div>
      <form @submit.prevent="submit">
        <label>Username<input v-model.trim="form.username" autocomplete="username" required /></label>
        <label>Password <span class="hint">(min. 6 karakter)</span><input v-model="form.password" type="password" autocomplete="new-password" minlength="6" required /></label>
        <label>Konfirmasi Password<input v-model="confirmPassword" type="password" autocomplete="new-password" minlength="6" required /></label>
        <label>Nama Lengkap<input v-model.trim="form.nama" required /></label>
        <label>Role
          <select v-model="form.role" required class="field-select">
            <option value="" disabled>Pilih role</option>
            <option v-for="r in availableRoles" :key="r.value" :value="r.value">{{ r.label }}</option>
          </select>
        </label>
        <label v-if="needsDapur">Dapur
          <select v-model="form.dapurId" required class="field-select">
            <option value="" disabled>Pilih dapur</option>
            <option v-for="d in dapurList" :key="d.id" :value="d.id">{{ d.nama }}</option>
          </select>
        </label>
        <div v-if="error" class="auth-error">{{ error }}</div>
        <div v-if="success" class="auth-success">{{ success }}</div>
        <button class="button button-primary auth-button" :disabled="loading">{{ loading ? 'Memproses...' : 'Daftar' }}</button>
      </form>
      <p class="auth-link">Sudah punya akun? <router-link to="/mbg4/login">Masuk di sini</router-link></p>
    </section>
    <section class="auth-art">
      <div class="art-orb orb-one"></div>
      <div class="art-orb orb-two"></div>
      <div class="art-content">
        <span>SIMBG</span>
        <h2>Satu sistem untuk operasional MBG yang lebih tertata.</h2>
        <p>Kelola pengadaan, penerimaan, dan stok dari satu tempat.</p>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, reactive, watch } from 'vue'
import { useRouter } from 'vue-router'
import { apiError } from '../services/api'
import { akunService } from '../services/simbgService'
import api, { unwrap } from '../services/api'

const router = useRouter()
const loading = ref(false)
const error = ref('')
const success = ref('')
const confirmPassword = ref('')
const dapurList = ref<{ id: string; nama: string }[]>([])

const form = reactive({
  username: '',
  password: '',
  nama: '',
  role: '',
  dapurId: ''
})

const availableRoles = [
  { value: 'KOORDINATOR_BGN', label: 'Koordinator BGN' },
  { value: 'KEPALA_SPPG', label: 'Kepala SPPG' },
  { value: 'PETUGAS_SPPG', label: 'Petugas SPPG' },
  { value: 'AHLI_GIZI', label: 'Ahli Gizi' },
  { value: 'OPERATOR_SEKOLAH', label: 'Operator Sekolah' }
]

const needsDapur = computed(() =>
  ['KEPALA_SPPG', 'AHLI_GIZI', 'PETUGAS_SPPG'].includes(form.role)
)

watch(() => form.role, () => {
  if (!needsDapur.value) form.dapurId = ''
})

onMounted(async () => {
  try {
    dapurList.value = await unwrap<{ id: string; nama: string }[]>(await api.get('/mbg4/dapur/public'))
  } catch {}
})

const submit = async () => {
  error.value = ''
  success.value = ''
  if (form.password !== confirmPassword.value) {
    error.value = 'Password dan konfirmasi password tidak cocok'
    return
  }
  loading.value = true
  try {
    const payload: any = {
      username: form.username,
      password: form.password,
      nama: form.nama,
      role: form.role
    }
    if (needsDapur.value) payload.dapurId = form.dapurId
    await akunService.register(payload)
    success.value = 'Akun berhasil dibuat! Anda akan diarahkan ke halaman login...'
    setTimeout(() => router.push('/mbg4/login'), 2000)
  } catch (err) {
    error.value = apiError(err)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page{min-height:100vh;display:grid;grid-template-columns:minmax(360px,520px) 1fr;background:#f5f7fb}
.auth-panel{display:flex;flex-direction:column;justify-content:center;padding:42px clamp(32px,8vw,96px);background:#fff;overflow-y:auto}
.auth-brand{display:flex;align-items:center;gap:12px;color:#102b50}
.auth-brand strong{font-size:20px;letter-spacing:.1em}
.auth-mark{display:grid;width:42px;height:42px;place-items:center;border-radius:12px;color:#fff;background:#2869e8;font-size:22px;font-weight:800}
.auth-heading{margin:40px 0 24px}
.auth-eyebrow{margin:0 0 8px;color:#2869e8;font-size:11px;font-weight:800;letter-spacing:.15em;text-transform:uppercase}
.auth-heading h1{margin:0;color:#15223b;font-size:28px;line-height:1.2}
.auth-subtitle{margin-top:10px;color:#7e8ba0;font-size:13px;line-height:1.6}
form{display:grid;gap:16px}
label{display:grid;gap:6px;color:#44536b;font-size:12px;font-weight:700}
.hint{font-weight:400;color:#9aa5b5}
input,.field-select{width:100%;padding:12px 14px;border:1px solid #dce2ec;border-radius:9px;outline:none;color:#15223b;background:#fbfcfe;font-size:14px;box-sizing:border-box}
input:focus,.field-select:focus{border-color:#2869e8;box-shadow:0 0 0 3px #2869e81c}
.field-select{appearance:none;cursor:pointer}
.auth-button{width:100%;min-height:46px;border:0;border-radius:9px;background:#2869e8;color:#fff;font-size:14px;font-weight:600;cursor:pointer}
.auth-button:hover{background:#1d57c9}
.auth-button:disabled{opacity:.65;cursor:wait}
.auth-error{padding:11px 13px;border-radius:8px;color:#a3333a;background:#fff0f1;font-size:12px}
.auth-success{padding:11px 13px;border-radius:8px;color:#1a6b3c;background:#e8f5ed;font-size:12px}
.auth-link{margin-top:20px;text-align:center;color:#7e8ba0;font-size:13px}
.auth-link a{color:#2869e8;text-decoration:none;font-weight:600}
.auth-link a:hover{text-decoration:underline}
.auth-art{position:relative;display:flex;align-items:flex-end;overflow:hidden;padding:clamp(42px,8vw,120px);color:#fff;background:linear-gradient(135deg,#102b50,#1b4d91)}
.art-content{position:relative;z-index:1;max-width:520px}
.art-content span{font-size:13px;font-weight:800;letter-spacing:.22em;opacity:.7}
.art-content h2{margin:20px 0 14px;font-size:clamp(32px,4vw,58px);line-height:1.08}
.art-content p{max-width:400px;color:#c0d2ed;font-size:16px;line-height:1.6}
.art-orb{position:absolute;border-radius:50%;border:1px solid #ffffff24}
.orb-one{width:560px;height:560px;right:-200px;top:-140px;background:#ffffff0c}
.orb-two{width:300px;height:300px;right:20%;bottom:-130px;background:#5a9bff22}
@media(max-width:800px){.auth-page{display:block}.auth-art{display:none}.auth-panel{min-height:100vh}}
</style>

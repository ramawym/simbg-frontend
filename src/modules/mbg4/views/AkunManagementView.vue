<template>
  <MainLayout breadcrumb="Manajemen Akun">
    <section class="page-heading">
      <div>
        <h1 class="page-title">Manajemen Akun</h1>
        <p class="page-description">Kelola seluruh akun pengguna sistem SIMBG.</p>
      </div>
    </section>

    <div v-if="successMsg" class="success-message">{{ successMsg }}</div>
    <div v-if="errorMsg" class="alert-message">{{ errorMsg }}</div>

    <section class="content-card">
      <div class="card-heading">
        <h2 class="card-title">Daftar Akun</h2>
      </div>
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Username</th>
              <th>Nama</th>
              <th>Role</th>
              <th>Dapur</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="akun in accounts" :key="akun.id">
              <td class="mono">{{ akun.id }}</td>
              <td>{{ akun.username }}</td>
              <td>{{ akun.nama }}</td>
              <td><span class="badge">{{ akun.roleLabel }}</span></td>
              <td>{{ akun.dapurId || '-' }}</td>
              <td>
                <span :class="['status-badge', akun.status === 'AKTIF' ? 'status-aktif' : 'status-nonaktif']">
                  {{ akun.status }}
                </span>
              </td>
              <td class="actions-cell">
                <button v-if="akun.status === 'AKTIF' && akun.role !== 'ADMIN'"
                  class="button button-sm button-outline" @click="openEdit(akun)">Edit</button>
                <button v-if="akun.status === 'AKTIF' && akun.role !== 'ADMIN'"
                  class="button button-sm button-danger" @click="confirmDeactivate(akun)">Nonaktifkan</button>
              </td>
            </tr>
            <tr v-if="accounts.length === 0">
              <td colspan="7" class="empty-state">Tidak ada data akun.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="showEditModal" class="modal-overlay" @click.self="closeEdit">
      <div class="modal-box">
        <h3>Edit Akun — {{ editTarget.username }}</h3>
        <form @submit.prevent="saveEdit">
          <label>Nama<input v-model.trim="editForm.nama" required /></label>
          <label>Role
            <select v-model="editForm.role" required class="field-select">
              <option v-for="r in editableRoles" :key="r.value" :value="r.value">{{ r.label }}</option>
            </select>
          </label>
          <div v-if="editError" class="auth-error">{{ editError }}</div>
          <div class="modal-actions">
            <button type="button" class="button button-secondary" @click="closeEdit">Batal</button>
            <button class="button button-primary" :disabled="saving">{{ saving ? 'Menyimpan...' : 'Simpan' }}</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showDeactivateModal" class="modal-overlay" @click.self="closeDeactivate">
      <div class="modal-box">
        <h3>Nonaktifkan Akun</h3>
        <p>Apakah Anda yakin ingin menonaktifkan akun <strong>{{ deactivateTarget.username }}</strong>?</p>
        <div class="modal-actions">
          <button class="button button-secondary" @click="closeDeactivate">Batal</button>
          <button class="button button-danger" :disabled="deactivating" @click="doDeactivate">
            {{ deactivating ? 'Memproses...' : 'Nonaktifkan' }}
          </button>
        </div>
      </div>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import MainLayout from '../layouts/MainLayout.vue'
import { akunService } from '../services/simbgService'
import { apiError } from '../services/api'

interface AkunItem {
  id: string; username: string; nama: string; role: string; roleLabel: string; dapurId: string | null; status: string
}

const accounts = ref<AkunItem[]>([])
const successMsg = ref('')
const errorMsg = ref('')

const showEditModal = ref(false)
const editTarget = ref<AkunItem>({} as AkunItem)
const editForm = reactive({ nama: '', role: '' })
const editError = ref('')
const saving = ref(false)

const showDeactivateModal = ref(false)
const deactivateTarget = ref<AkunItem>({} as AkunItem)
const deactivating = ref(false)

const editableRoles = [
  { value: 'KOORDINATOR_BGN', label: 'Koordinator BGN' },
  { value: 'KEPALA_SPPG', label: 'Kepala SPPG' },
  { value: 'PETUGAS_SPPG', label: 'Petugas SPPG' },
  { value: 'AHLI_GIZI', label: 'Ahli Gizi' },
  { value: 'OPERATOR_SEKOLAH', label: 'Operator Sekolah' }
]

const loadAccounts = async () => {
  try {
    accounts.value = await akunService.list<AkunItem>()
  } catch (err) {
    errorMsg.value = apiError(err)
  }
}

const openEdit = (akun: AkunItem) => {
  editTarget.value = akun
  editForm.nama = akun.nama
  editForm.role = akun.role
  editError.value = ''
  showEditModal.value = true
}

const closeEdit = () => { showEditModal.value = false }

const saveEdit = async () => {
  saving.value = true
  editError.value = ''
  try {
    await akunService.update(editTarget.value.id, { nama: editForm.nama, role: editForm.role })
    successMsg.value = 'Akun berhasil diubah'
    closeEdit()
    await loadAccounts()
  } catch (err) {
    editError.value = apiError(err)
  } finally {
    saving.value = false
  }
}

const confirmDeactivate = (akun: AkunItem) => {
  deactivateTarget.value = akun
  showDeactivateModal.value = true
}

const closeDeactivate = () => { showDeactivateModal.value = false }

const doDeactivate = async () => {
  deactivating.value = true
  try {
    await akunService.deactivate(deactivateTarget.value.id)
    successMsg.value = 'Akun berhasil dinonaktifkan'
    closeDeactivate()
    await loadAccounts()
  } catch (err) {
    errorMsg.value = apiError(err)
    closeDeactivate()
  } finally {
    deactivating.value = false
  }
}

onMounted(loadAccounts)
</script>

<style scoped>
.mono{font-family:monospace;font-size:12px;color:#6b7280}
.badge{padding:3px 10px;border-radius:12px;background:#e8edf5;color:#3b4a6b;font-size:11px;font-weight:600}
.status-badge{padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600}
.status-aktif{background:#e8f5ed;color:#1a6b3c}
.status-nonaktif{background:#fff0f1;color:#a3333a}
.actions-cell{display:flex;gap:6px}
.actions-cell .button-sm{min-height:28px;padding:3px 8px;font-size:10px;line-height:1.1}
.button-outline{background:transparent;border:1px solid #dce2ec;color:#44536b}
.button-outline:hover{background:#f5f7fb}
.button-danger{background:#dc3545;color:#fff;border:0}
.button-danger:hover{background:#bb2d3b}
.button-danger:disabled{opacity:.65;cursor:wait}
.modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;z-index:1000}
.modal-box{background:#fff;border-radius:14px;padding:32px;width:min(440px,90vw);box-shadow:0 20px 60px rgba(0,0,0,.15)}
.modal-box h3{margin:0 0 20px;font-size:18px;color:#15223b}
.modal-box label{display:grid;gap:6px;color:#44536b;font-size:12px;font-weight:700;margin-bottom:14px}
.modal-box input,.modal-box .field-select{width:100%;padding:11px 14px;border:1px solid #dce2ec;border-radius:9px;outline:none;color:#15223b;background:#fbfcfe;font-size:14px;box-sizing:border-box}
.modal-box input:focus,.modal-box .field-select:focus{border-color:#2869e8;box-shadow:0 0 0 3px #2869e81c}
.modal-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:20px}
.auth-error{padding:11px 13px;border-radius:8px;color:#a3333a;background:#fff0f1;font-size:12px;margin-bottom:8px}
.empty-state{text-align:center;color:#9aa5b5;padding:32px}
</style>

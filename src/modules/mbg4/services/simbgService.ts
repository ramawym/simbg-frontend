import api, { unwrap } from './api'

// Helper Factory untuk CRUD Generik dengan Type Safety
const resource = <TResponse = any, TCreatePayload = any, TUpdatePayload = any>(path: string) => ({
  list: async (): Promise<TResponse[]> => unwrap<TResponse[]>(await api.get(path)),
  detail: async (id: string | number): Promise<TResponse> => unwrap<TResponse>(await api.get(`${path}/${id}`)),
  create: async (payload: TCreatePayload): Promise<TResponse> => unwrap<TResponse>(await api.post(`${path}/create`, payload)),
  update: async (id: string | number, payload: TUpdatePayload): Promise<TResponse> => unwrap<TResponse>(await api.put(`${path}/${id}`, payload))
})

export const dashboardService = {
  get: async <T = any>(): Promise<T> => unwrap<T>(await api.get('/beranda'))
}

export const loginService = {
  login: async (username: string, password: string): Promise<{ token: string; role?: string }> =>
    unwrap(await api.post('/auth/login', { username, password }))
}

export const profilService = {
  updateNama: async <T = AuthUser>(nama: string): Promise<T> => unwrap<T>(await api.put('/auth/profil', { nama })),
  updatePassword: async (passwordLama: string, passwordBaru: string): Promise<void> =>
    unwrap<void>(await api.put('/auth/password', { passwordLama, passwordBaru }))
}

export const dapurService = {
  list: async <T = any>(params?: Record<string, string>): Promise<T[]> => unwrap<T[]>(await api.get('/dapur', { params })),
  sync: async <T = any>(): Promise<T> => unwrap<T>(await api.post('/dapur/sinkron'))
}

export const bahanService = {
  list: async <T = any>(params?: Record<string, string>): Promise<T[]> => unwrap<T[]>(await api.get('/bahan', { params })),
  updateStokMinimum: async <T = any>(id: string, stokMinimum: number): Promise<T> =>
    unwrap<T>(await api.put(`/bahan/${id}/stok-minimum`, { stokMinimum })),
  sync: async <T = any>(): Promise<T> => unwrap<T>(await api.post('/bahan/sinkron'))
}

export const pemasokService = {
  list: async <T = any>(params?: Record<string, string>): Promise<T[]> => unwrap<T[]>(await api.get('/pemasok', { params })),
  detail: async <T = any>(id: string | number): Promise<T> => unwrap<T>(await api.get(`/pemasok/${id}`)),
  create: async <T = any, P = any>(payload: P): Promise<T> => unwrap<T>(await api.post('/pemasok/create', payload)),
  update: async <T = any, P = any>(id: string | number, payload: P): Promise<T> => unwrap<T>(await api.put(`/pemasok/${id}`, payload)),
  deactivate: async <T = any>(id: string | number): Promise<T> => unwrap<T>(await api.delete(`/pemasok/${id}/deactivate`))
}

export const pesananService = {
  list: async <T = any>(): Promise<T[]> => unwrap<T[]>(await api.get('/pesanan')),
  detail: async <T = any>(id: string | number): Promise<T> => unwrap<T>(await api.get(`/pesanan/${id}`)),
  create: async <T = any, P = any>(payload: P): Promise<T> => unwrap<T>(await api.post('/pesanan/create', payload)),
  update: async <T = any, P = any>(id: string | number, payload: P): Promise<T> => unwrap<T>(await api.put(`/pesanan/${id}`, payload)),
  cancel: async <T = any>(id: string | number): Promise<T> => unwrap<T>(await api.delete(`/pesanan/${id}/cancel`)),
  close: async <T = any>(id: string | number): Promise<T> => unwrap<T>(await api.put(`/pesanan/${id}/close`))
}

export const penerimaanService = {
  list: async <T = any>(params?: Record<string, string>): Promise<T[]> => unwrap<T[]>(await api.get('/penerimaan', { params })),
  detail: async <T = any>(id: string | number): Promise<T> => unwrap<T>(await api.get(`/penerimaan/${id}`)),
  create: async <T = any, P = any>(payload: P): Promise<T> => unwrap<T>(await api.post('/penerimaan/create', payload))
}

export const persediaanService = {
  list: async <T = any>(params?: Record<string, string>): Promise<T[]> => unwrap<T[]>(await api.get('/persediaan', { params })),
  detail: async <T = any>(dapurId: string | number, bahanId: string | number): Promise<T> =>
    unwrap<T>(await api.get(`/persediaan/${dapurId}/${bahanId}`)),
  priority: async <T = any>(): Promise<T> => unwrap<T>(await api.get('/persediaan/masa-simpan')),
  expired: async <T = any>(id: string | number): Promise<T> => unwrap<T>(await api.get(`/persediaan/batch/${id}/expired`)),
  expire: async <T = any, P = any>(id: string | number, payload: P): Promise<T> =>
    unwrap<T>(await api.put(`/persediaan/batch/${id}/expired`, payload)),
  adjustment: async <T = any, P = any>(payload: P): Promise<T> => unwrap<T>(await api.post('/mutasi/adjustment', payload))
}

export const mutasiService = {
  list: async <T = any>(params?: Record<string, string>): Promise<T[]> => unwrap<T[]>(await api.get('/mutasi', { params })),
  adjustment: async <T = any, P = any>(payload: P): Promise<T> => unwrap<T>(await api.post('/mutasi/adjustment', payload))
}

export const pemakaianService = {
  list: async <T = any>(params?: Record<string, string>): Promise<T[]> => unwrap<T[]>(await api.get('/pemakaian', { params })),
  detail: async <T = any>(id: string): Promise<T> => unwrap<T>(await api.get(`/pemakaian/${id}`)),
  menuTersedia: async <T = any>(params: { tanggal: string; dapurId?: string }): Promise<T[]> => unwrap<T[]>(await api.get('/pemakaian/menu-tersedia', { params })),
  create: async <T = any>(payload: { menuSiklusId: string; jumlahPorsi?: number; dapurId?: string; tanggalProduksi?: string }): Promise<T> => unwrap<T>(await api.post('/pemakaian/create', payload)),
  konfirmasi: async <T = any>(id: string, payload: { details?: { id: string; jumlahDipakai: number }[] }): Promise<T> => unwrap<T>(await api.put(`/pemakaian/${id}/konfirmasi`, payload)),
  batalkan: async <T = any>(payload: { id: string; alasan: string }): Promise<T> => unwrap<T>(await api.put('/pemakaian/batalkan', payload))
}

export const akunService = {
  list: async <T = any>(): Promise<T[]> => unwrap<T[]>(await api.get('/akun')),
  detail: async <T = any>(id: string): Promise<T> => unwrap<T>(await api.get(`/akun/${id}`)),
  register: async <T = any>(payload: { username: string; password: string; nama: string; role: string; dapurId?: string }): Promise<T> => unwrap<T>(await api.post('/auth/register', payload)),
  update: async <T = any>(id: string, payload: { nama: string; role: string }): Promise<T> => unwrap<T>(await api.put(`/akun/${id}`, payload)),
  deactivate: async <T = any>(id: string): Promise<T> => unwrap<T>(await api.delete(`/akun/${id}`))
}

export interface AuthUser {
  id: string; username?: string; nama: string; role: string; roleLabel: string; dapurId?: string | null
}

const TOKEN_KEY = 'token'
const USER_KEY = 'akun'

const notifyAuthChanged = () => window.dispatchEvent(new Event('simbg-auth-changed'))

export const authService = {
  saveToken: (token: string) => {
    const user = authService.userFromToken(token)
    if (!user) throw new Error('Token tidak memiliki klaim SIMBG yang valid')
    sessionStorage.setItem(TOKEN_KEY, token)
    sessionStorage.setItem(USER_KEY, JSON.stringify(user))
    notifyAuthChanged()
  },
  logout: () => { sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(USER_KEY); notifyAuthChanged() },
  currentUser: (): AuthUser | null => {
    const token = sessionStorage.getItem(TOKEN_KEY)
    const tokenUser = token ? authService.userFromToken(token) : null
    if (!tokenUser) return null
    try {
      const savedUser = JSON.parse(sessionStorage.getItem(USER_KEY) || '') as AuthUser
      return savedUser.id === tokenUser.id ? { ...tokenUser, ...savedUser } : tokenUser
    } catch { return tokenUser }
  },
  updateCurrentUser: (user: AuthUser) => { sessionStorage.setItem(USER_KEY, JSON.stringify(user)); notifyAuthChanged() },
  isAuthenticated: () => {
    const authenticated = Boolean(authService.currentUser())
    if (!authenticated && sessionStorage.getItem(TOKEN_KEY)) authService.logout()
    return authenticated
  },
  userFromToken: (token: string): AuthUser | null => {
    try {
      const payload = token.split('.')[1]
      if (!payload) return null
      const claims = JSON.parse(decodeURIComponent(atob(payload.replace(/-/g, '+').replace(/_/g, '/')).split('').map((char) => `%${(`00${char.charCodeAt(0).toString(16)}`).slice(-2)}`).join('')))
      if (!claims.sub || !claims.nama || !claims.role || !claims.exp || Number(claims.exp) <= Math.floor(Date.now() / 1000)) return null
      const role = String(claims.role)
      return { id: String(claims.sub), username: claims.username ? String(claims.username) : undefined, nama: String(claims.nama), role, roleLabel: role.replaceAll('_', ' '), dapurId: claims.dapurId == null ? null : String(claims.dapurId) }
    } catch { return null }
  }
}

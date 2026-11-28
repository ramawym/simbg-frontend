import { del, get, post, put } from './apiClient'
export type PeriodeDistribusi = 'BULANAN' | 'KUARTAL'
export interface StatistikDistribusi {
  period: PeriodeDistribusi
  year: number
  data: StatistikPeriode[]
}
export interface StatistikPeriode {
  periode: number
  diterima: number
  diterimaSebagian: number
  ditolak: number
  kedaluwarsa: number
  gagal: number
  totalPorsiDikirim: number
  totalPorsiDiterima: number
  totalPorsiTerbuang: number
}
const statusLabels: Record<string, string> = {
  AKTIF: 'Aktif',
  NONAKTIF: 'Nonaktif',
  DRAF: 'Draf',
  FINAL: 'Final',
  SELESAI: 'Selesai',
  DIBATALKAN: 'Dibatalkan',
  DIJADWALKAN: 'Dijadwalkan',
  DALAM_PERJALANAN: 'Dalam Perjalanan',
  DITERIMA: 'Diterima',
  DITERIMA_SEBAGIAN: 'Diterima Sebagian',
  DITOLAK: 'Ditolak',
  KEDALUWARSA: 'Kedaluwarsa',
  GAGAL: 'Gagal',
  BAIK: 'Baik',
  SEBAGIAN_RUSAK: 'Sebagian Rusak',
  RUSAK: 'Rusak',
}

export function labelStatus(status: string) {
  return Object.hasOwn(statusLabels, status) ? statusLabels[status] : status
}

function normalize(value: any, key = ''): any {
  if (Array.isArray(value)) return value.map((item) => normalize(item))
  if (key === 'jenjang' && value === 'SMA_SMK') return 'SMA/SMK'
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalize(v, k)]))
  if (
    typeof value === 'string' &&
    ['status', 'statusJadwal', 'statusBaru', 'statusSebelumnya', 'kondisiPenerimaan'].includes(key)
  )
    return labelStatus(value)
  return value
}
async function one<T = any>(path: string): Promise<T> {
  return normalize(await get<any>(path)) as T
}
async function many<T = any>(path: string): Promise<T[]> {
  const value = await get<any>(path)
  const list = Array.isArray(value)
    ? value
    : (value?.items ?? value?.content ?? value?.results ?? value?.data ?? [])
  return Array.isArray(list) ? (normalize(list) as T[]) : []
}
export const berandaService = { summary: () => one<any>('/api/home') }
export type PenugasanSekolah = 'SUDAH_DITUGASKAN' | 'BELUM_DITUGASKAN'

export const sekolahService = {
  list: (penugasan?: PenugasanSekolah) =>
    many<any>(penugasan ? '/api/sekolah?penugasan=' + penugasan : '/api/sekolah'),
  detail: (id: string) => one<any>(`/api/sekolah/${id}`),
  update: (b: unknown) => put('/api/sekolah/update', b),
  sinkron: () => post<{ jumlahDitambahkan: number; jumlahDiperbarui: number; waktuSinkron: string }>('/api/sekolah/sinkron'),
}
export const jadwalService = {
  list: () => many<any>('/api/jadwal'),
  detail: (id: string) => one<any>(`/api/jadwal/${id}`),
  create: (b: unknown) => post('/api/jadwal/create', b),
  update: (b: unknown) => put('/api/jadwal/update', b),
  finalisasi: (id: string) => put(`/api/jadwal/${id}/finalisasi`),
  batalkan: (b: unknown) => put('/api/jadwal/batalkan', b),
  generateAlokasi: (id: string) => post<{ message: string; pengiriman: unknown[] }>(`/api/jadwal/${id}/generate-alokasi`),
  salin: (id: string, tanggalDistribusi: string) =>
    post<SalinJadwal>(`/api/jadwal/${encodeURIComponent(id)}/salin`, { tanggalDistribusi }),
}

export interface SalinJadwal {
  jadwalId: string
  tanggalDistribusi: string
  status: string
  totalPorsiTersedia: number
  totalPorsiDialokasikan: number
  pengiriman: { id: string; sekolahId: string; jumlahPorsiDikirim: number }[]
  dilewati: { sekolahId: string; alasan: string }[]
}

export interface TotalPorsi {
  porsiDikirim: number
  porsiDiterima: number
  porsiTerbuang: number
}

export interface LaporanRealisasi extends TotalPorsi {
  dari: string | null
  sampai: string | null
  totalPengiriman: number
  items: (TotalPorsi & {
    sekolahId: string
    namaSekolah: string
    jumlahPengiriman: number
  })[]
}

export interface BeritaAcara extends TotalPorsi {
  jadwalId: string
  dapurId: string
  namaDapur: string
  tanggalDistribusi: string
  pengiriman: {
    pengirimanId: string
    namaSekolah: string
    jumlahPorsiDikirim: number
    jumlahPorsiDiterima: number
    porsiTerbuang: number
    status: string
    waktuBerangkat: string | null
    waktuDiterima: string | null
    namaPenerimaSekolah: string | null
  }[]
}

export interface AuditStatus {
  id: string
  pengirimanId: string
  namaSekolah: string
  namaDapur: string
  statusSebelumnya: string | null
  statusBaru: string
  tanggalPerubahan: string
  dilakukanOleh: string | null
  namaPelaku: string | null
  peranPengubah: string | null
  sumber: 'MANUAL' | 'SISTEM'
  keterangan: string | null
}

export interface HalamanAudit {
  items: AuditStatus[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export const laporanService = {
  beritaAcara: (id: string) => one<BeritaAcara>(`/api/jadwal/${encodeURIComponent(id)}/berita-acara`),
  realisasi: (filter: URLSearchParams) => one<LaporanRealisasi>(`/api/laporan/realisasi?${filter}`),
  audit: (filter: URLSearchParams) => one<HalamanAudit>(`/api/riwayat?${filter}`),
}

export const pengirimanService = {
  list: () => many<any>('/api/pengiriman'),
  detail: (id: string) => one<any>(`/api/pengiriman/${id}`),
  create: (b: unknown) => post('/api/pengiriman/create', b),
  update: (b: unknown) => put('/api/pengiriman/update', b),
  batalkan: (id: string) => del(`/api/pengiriman/${id}/batalkan`),
  berangkat: (b: unknown) => put('/api/pengiriman/berangkat', b),
  gagal: (b: unknown) => put('/api/pengiriman/gagal', b),
  antrian: () => many<any>('/api/pengiriman/antrian-konfirmasi'),
  statistik: (period: PeriodeDistribusi, year: number) =>
    one<StatistikDistribusi>(`/api/pengiriman/statistik?period=${period}&year=${year}`),
}
export const konfirmasiService = {
  cek: (b: unknown) => post('/api/konfirmasi/cek', b),
  // Backend exposes PUT /api/konfirmasi (without a /submit suffix).
  submit: (b: unknown) => put('/api/konfirmasi', b),
}
// Referensi dapur dan kurir berasal dari backend.
export interface DapurDistribusi {
  id: string
  namaDapur: string
  alamat: string
  wilayah: string
  kapasitasProduksiHarian: number
  namaPenanggungJawab: string
  telepon: string
  status: string
  createdAt: string
  updatedAt: string
}
export const dapurService = {
  list: () => many<DapurDistribusi>('/api/dapur'),
  detail: (id: string) => one<DapurDistribusi>('/api/dapur/' + encodeURIComponent(id)),
  canManage: () => get<boolean>('/api/dapur/izin'),
  create: (body: unknown) => post<DapurDistribusi>('/api/dapur/create', body),
  update: (body: unknown) => put<DapurDistribusi>('/api/dapur/update', body),
  deactivate: async (id: string) =>
    normalize(await del<DapurDistribusi>('/api/dapur/' + encodeURIComponent(id) + '/nonaktifkan')) as DapurDistribusi,
}
export const referensiService = {
  dapur: () => many<any>('/api/dapur'),
  kurir: () => many<any>('/api/kurir'),
}

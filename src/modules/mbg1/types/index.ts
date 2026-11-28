export interface Base {
  id: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}
export interface Kelompok {
  id: string
  kode: string
  nama: string
  targetKaloriMin: number
  targetKaloriMax: number
  targetProteinMin: number
  targetLemakMax: number
  targetKarbohidratMin: number
  targetKarbohidratMax: number
}
export interface Bahan extends Base {
  dapurId: string | null
  nama: string
  kategori: string
  satuan: string
  hargaPerSatuan: number
  kaloriPerSatuan: number
  proteinPerSatuan: number
  lemakPerSatuan: number
  karbohidratPerSatuan: number
  status: string
}
export interface Dapur {
  id: string
  namaDapur: string
}
export interface BarisBahan {
  id?: string
  bahanId: string
  namaBahan: string
  jumlah: number
  satuan: string
  hargaPerSatuan: number
  subtotal: number
  stokLayak?: number
  kondisiStok?: 'AMAN' | 'STOK_RENDAH'
}
export interface Resep extends Base {
  dapurId: string | null
  kelompokSasaranId: string
  kelompokSasaran: Kelompok
  namaMenu: string
  waktuMakan: string
  deskripsi: string
  targetPorsi: number
  kaloriPerPorsi: number
  proteinPerPorsi: number
  lemakPerPorsi: number
  karbohidratPerPorsi: number
  biayaPerPorsi: number
  status: string
  dapatDiubah: boolean
  listOfResepBahan: BarisBahan[]
}
export interface Menu extends Base {
  dapurId: string | null
  kelompokSasaranId: string
  kelompokSasaran: Kelompok
  resepId: string
  resep: Resep
  tanggal: string
  targetPenerima: number
  sekolahId: string | null
  namaSekolah: string | null
  totalBiaya: number
  status: string
}
export interface SekolahTujuan {
  id: string
  namaSekolah: string
  jenjang: string
  statusMitra: string
}
export interface Ringkasan {
  jumlahBahanTersedia: number
  jumlahResepLayak: number
  jumlahMenuDisetujuiBulanBerjalan: number
  rataRataBiayaPerPorsi: number
}
export interface Statistik {
  label: string
  jumlahMenu: number
  rataRataBiayaPerPorsi: number | null
}
export type Kind = 'bahan-baku' | 'resep' | 'menu'

export interface EligibleInsidenResponse {
  id: string;
  sekolahId: string;
  namaSekolah?: string;
  tanggalKejadian?: string;
  jenis?: string;
  tingkatKeparahan?: string;
  jumlahTerdampak?: number;
  deskripsi?: string;
  status?: string;
  dapurId?: string;
  namaDapur?: string;
  pengirimanId?: string;
  updatedAt?: string;
  sudahAdaDenda: boolean;
  dendaId?: string | null;
}

export interface DendaInsidenResponse {
  id: string;
  laporanInsidenId: string;
  sekolahId: string;
  namaSekolah?: string;
  jenisInsiden?: string;
  tingkatKeparahan?: string;
  tanggalKejadian?: string;
  deskripsiInsiden?: string;
  statusInsiden?: string;
  jenisDenda: string;
  nominalDenda: number;
  status: string;
  alasanPenetapan: string;
  alasanPembatalan?: string | null;
  tanggalPenetapan: string;
  ditetapkanOleh: string;
  ditetapkanOlehNama?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateDendaInsidenRequest {
  laporanInsidenId: string;
  jenisDenda: string;
  nominalDenda: number;
  alasanPenetapan: string;
}

export interface UpdateDendaStatusRequest {
  status: 'DIBAYAR' | 'DIBATALKAN';
  alasanPembatalan?: string;
}

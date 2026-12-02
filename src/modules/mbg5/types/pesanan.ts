export interface Mbg4PesananDetailDto {
  bahanBakuId?: string;
  namaBahan?: string;
  jumlahDiterima?: number;
  hargaSatuan?: number;
  nilaiDiterima?: number;
}

export interface Mbg4PesananDto {
  id: string;
  dapurId?: string;
  pemasok?: string;
  tanggalPesanan?: string;
  status?: string;
  totalNilaiDiterima?: number;
  details?: Mbg4PesananDetailDto[];
}

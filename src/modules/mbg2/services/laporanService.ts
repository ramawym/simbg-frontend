import api from "./api";
import type { ApiResponse } from "./api";
import type { PenerimaBasicResponse } from "./penerimaService";
import type { RiwayatLaporanResponse } from "./riwayatLaporanService";

export interface CreateLaporanRequest {
    sekolahId: string
    pengirimanId: string
    tanggalKejadian: string
    jenis: string
    tingkatKeparahan: string
    jumlahTerdampak: string
    deskripsi: string
}

export interface FinishLaporanRequest {
    laporanId: string
    tindakLanjut: string
}

export interface LaporanResponse {
    id: string,
    sekolahId: string,
    namaSekolah: string,
    tanggalKejadian: Date,
    jenis: string,
    tingkatKeparahan: string,
    jumlahTerdampak: number,
    jumlahPenerimaAlergi: number | null,
    deskripsi: string,
    status: string,
    pengirimanId: string | null,
    tanggalPengiriman: Date | null,
    dapurId: string | null,
    namaDapur: string | null,
    menuSiklusId: string | null
    namaMenu: string | null
    namaPelapor: string | null
    namaPeninjau: string | null
    tindakLanjut: string | null
    riwayat: RiwayatLaporanResponse[]
    penerimaAlergi: PenerimaBasicResponse[] 
}

export interface LaporanBasicResponse {
    id: string
    sekolahId: string
    namaSekolah: string
    tanggalKejadian: Date
    jenis: string
    tingkatKeparahan: string
    jumlahTerdampak: number
    status: string
    namaDapur: string | null
}

export interface LaporanStatistics {
    period: string
    year: number
    labels: string[]
    laporanAlergi: number[]
    laporanKeracunan: number[]
    laporanKualitasMakanan: number[]
    laporanLainnya: number[]
    jumlahSiswaTerdampak: number[]
}

export const laporanService = {
    async findAll(status: string, jenis: string, keparahan: string): Promise<LaporanBasicResponse[]> {
        const response = await api.get<ApiResponse<LaporanBasicResponse[]>>('/insiden', {
            params: {
                status: status || undefined,
                jenis: jenis || undefined,
                keparahan: keparahan || undefined
            }
        })

        return response.data.data
    },

    async findLaporanById(id: string): Promise<LaporanResponse> {
        const response = await api.get<ApiResponse<LaporanResponse>>(`/insiden/${id}`)

        return response.data.data
    },

    async createLaporan(request: CreateLaporanRequest): Promise<LaporanResponse> {
        const response = await api.post<ApiResponse<LaporanResponse>>('/insiden/create', request)

        return response.data.data
    },

    async checkLaporan(id: string): Promise<LaporanResponse> {
        const response = await api.put<ApiResponse<LaporanResponse>>(`/insiden/${id}/tinjau`)

        return response.data.data
    },

    async finishLaporan(request: FinishLaporanRequest): Promise<LaporanResponse> {
        const response = await api.put<ApiResponse<LaporanResponse>>('/insiden/selesaikan', request)

        return response.data.data
    },

    async getLaporanStatistics(period: string, year: string): Promise<LaporanStatistics> {
        const response = await api.get<ApiResponse<LaporanStatistics>>('/insiden/statistik', {
            params: {
                period,
                year
            }
        })

        return response.data.data
    },
}
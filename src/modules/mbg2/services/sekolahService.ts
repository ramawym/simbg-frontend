import api from "./api";
import type { ApiResponse } from "./api";
import type { RombelResponse } from "./rombelService";

export interface CreateSekolahRequest {
    npsn: string
    namaSekolah: string
    jenjang: string
    provinsi: string
    kota: string
    kecamatan: string
    desa: string
    jalan: string
    namaKepalaSekolah: string
    teleponSekolah: string
    tanggalBergabung: string
    operatorSekolahId: string
}

export interface UpdateSekolahRequest {
    id: string
    npsn: string
    namaSekolah: string
    jenjang: string
    provinsi: string
    kota: string
    kecamatan: string
    desa: string
    jalan: string
    namaKepalaSekolah: string
    teleponSekolah: string
    tanggalBergabung: string
    operatorSekolahId: string
}

export interface SekolahBasicResponse {
    id: string
    npsn: string
    namaSekolah: string
    jenjang: string
    statusMitra: string
    operatorSekolahId: string
    namaOperator: string
}

export interface SekolahResponse {
    id: string
    npsn: string
    namaSekolah: string
    jenjang: string
    provinsi: string
    kota: string
    kecamatan: string
    desa: string
    jalan: string
    namaKepalaSekolah: string
    teleponSekolah: string
    tanggalBergabung: Date
    statusMitra: string
    operatorSekolahId: string
    namaOperator: string
    rombel: RombelResponse[]
}

export const sekolahService = {
    async findAll(jenjang: string, status: string): Promise<SekolahBasicResponse[]> {
        const response = await api.get<ApiResponse<SekolahBasicResponse[]>>('/sekolah', {
            params: {
                jenjang: jenjang || undefined,
                status: status || undefined
            }
        })

        return response.data.data
    },
    async findActive(): Promise<SekolahBasicResponse[]> {
        const response = await api.get<ApiResponse<SekolahBasicResponse[]>>('/sekolah/aktif')

        return response.data.data
    },
    async findSekolahById(id: string): Promise<SekolahResponse> {
        const response = await api.get<ApiResponse<SekolahResponse>>(`/sekolah/${id}`)
        
        return response.data.data
    },
    async createSekolah(request: CreateSekolahRequest): Promise<SekolahResponse> {
        const response = await api.post<ApiResponse<SekolahResponse>>('/sekolah/create', request)
        
        return response.data.data
    },
    async updateSekolah(request: UpdateSekolahRequest): Promise<SekolahResponse> {
        const response = await api.put<ApiResponse<SekolahResponse>>('/sekolah/update', request)

        return response.data.data
    },
    async deactivateSekolah(sekolahId: string): Promise<SekolahResponse> {
        const response = await api.delete<ApiResponse<SekolahResponse>>(`/sekolah/${sekolahId}/nonaktifkan`)

        return response.data.data
    },
}
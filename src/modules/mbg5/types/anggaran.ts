export interface AnggaranResponse {
    id: string;
    startPeriod: string;
    endPeriod: string;
    totalAnggaran: number;
    status: string;
    description?: string;
    createdAt: string;
    updatedAt: string;
    sekolahId?: string;
    namaSekolah?: string;
    totalAllocated?: number;
    remainingAmount?: number;
}

export interface CreateAnggaranRequest {
    sekolahId: string;
    startPeriod: string;
    endPeriod: string;
    totalAnggaran: number;
    status?: string;
    description?: string;
}

export interface UpdateAnggaranRequest {
    startPeriod: string;
    endPeriod: string;
    totalAnggaran: number;
    status: string;
    description?: string;
}
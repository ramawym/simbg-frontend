import { apiRequest } from './http'
import type { AnggaranResponse, CreateAnggaranRequest, UpdateAnggaranRequest } from '../types/anggaran'

export const AnggaranService = {
    getAllAnggaran(): Promise<AnggaranResponse[]> {
        return apiRequest<AnggaranResponse[]>('/api/anggaran', {
            method: 'GET'
        })
    },

    getAnggaranById(id: string): Promise<AnggaranResponse> {
        return apiRequest<AnggaranResponse>(`/api/anggaran/${id}`, {
            method: 'GET'
        })
    },

    createAnggaran(payload: CreateAnggaranRequest): Promise<AnggaranResponse> {
        return apiRequest<AnggaranResponse>('/api/anggaran', {
            method: 'POST',
            body: JSON.stringify(payload)
        })
    },

    updateAnggaran(id: string, payload: UpdateAnggaranRequest): Promise<AnggaranResponse> {
        return apiRequest<AnggaranResponse>(`/api/anggaran/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload)
        })
    }
}
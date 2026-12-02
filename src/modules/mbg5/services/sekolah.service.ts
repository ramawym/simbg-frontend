import { apiRequest } from '../services/http'
import type { SekolahResponse } from '../types/sekolah'

export const SekolahService = {
    getAllSekolah(): Promise<SekolahResponse[]> {
        return apiRequest<SekolahResponse[]>('/api/sekolah', {
            method: 'GET'
        })
    },

    getSekolahById(id: string): Promise<SekolahResponse> {
        return apiRequest<SekolahResponse>(`/api/sekolah/${encodeURIComponent(id)}`, {
            method: 'GET'
        })
    }
}

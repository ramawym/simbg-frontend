import { apiRequest } from './http'
import type { HomeResponse } from '../types/home'

export const HomeService = {
    getRingkasan(): Promise<HomeResponse> {
        return apiRequest<HomeResponse>('/api/home', { method: 'GET' })
    }
}
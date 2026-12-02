import { apiRequest } from './http'
import type { BahanBakuOption } from '../types/budget-component'

export const BahanBakuService = {
  getAll(): Promise<BahanBakuOption[]> {
    return apiRequest<BahanBakuOption[]>('/api/bahan-baku', { method: 'GET' })
  }
}

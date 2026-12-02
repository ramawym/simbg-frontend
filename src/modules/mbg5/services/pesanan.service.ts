import { apiRequest } from './http'
import type { Mbg4PesananDto } from '../types/pesanan'

export const PesananService = {
  getAll(params?: { dapurId?: string; tanggalMulai?: string; tanggalSelesai?: string }): Promise<Mbg4PesananDto[]> {
    const query = new URLSearchParams()
    if (params?.dapurId) query.set('dapurId', params.dapurId)
    if (params?.tanggalMulai) query.set('tanggalMulai', params.tanggalMulai)
    if (params?.tanggalSelesai) query.set('tanggalSelesai', params.tanggalSelesai)
    const suffix = query.toString() ? `?${query.toString()}` : ''
    return apiRequest<Mbg4PesananDto[]>(`/api/pesanan${suffix}`, { method: 'GET' })
  },
  getById(id: string): Promise<Mbg4PesananDto> {
    return apiRequest<Mbg4PesananDto>(`/api/pesanan/${id}`, { method: 'GET' })
  }
}

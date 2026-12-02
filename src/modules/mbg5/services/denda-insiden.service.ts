import { apiRequest } from './http'
import type {
  CreateDendaInsidenRequest,
  DendaInsidenResponse,
  EligibleInsidenResponse,
  UpdateDendaStatusRequest
} from '../types/denda-insiden'

export const DendaInsidenService = {
  getEligibleInsiden(params?: { status?: string; sekolahId?: string }): Promise<EligibleInsidenResponse[]> {
    const query = new URLSearchParams()
    if (params?.status) query.set('status', params.status)
    if (params?.sekolahId) query.set('sekolahId', params.sekolahId)
    const suffix = query.toString() ? `?${query.toString()}` : ''
    return apiRequest<EligibleInsidenResponse[]>(`/api/insiden${suffix}`, { method: 'GET' })
  },
  getAll(params?: { status?: string; periode?: string; sekolahId?: string }): Promise<DendaInsidenResponse[]> {
    const query = new URLSearchParams()
    if (params?.status) query.set('status', params.status)
    if (params?.periode) query.set('periode', params.periode)
    if (params?.sekolahId) query.set('sekolahId', params.sekolahId)
    const suffix = query.toString() ? `?${query.toString()}` : ''
    return apiRequest<DendaInsidenResponse[]>(`/api/denda-insiden${suffix}`, { method: 'GET' })
  },
  getById(id: string): Promise<DendaInsidenResponse> {
    return apiRequest<DendaInsidenResponse>(`/api/denda-insiden/${id}`, { method: 'GET' })
  },
  create(payload: CreateDendaInsidenRequest): Promise<DendaInsidenResponse> {
    return apiRequest<DendaInsidenResponse>('/api/denda-insiden', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  updateStatus(id: string, payload: UpdateDendaStatusRequest): Promise<DendaInsidenResponse> {
    return apiRequest<DendaInsidenResponse>(`/api/denda-insiden/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    })
  }
}

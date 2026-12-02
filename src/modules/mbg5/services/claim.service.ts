import { apiRequest } from './http'
import type { ClaimResponse, CreateClaimRequest, UpdateClaimRequest, UpdateClaimStatusRequest } from '../types/claim'

export interface ClaimFilterParams {
  status?: string
  anggaranId?: string
  sekolahId?: string
}

export const ClaimService = {
  getAll(params?: ClaimFilterParams): Promise<ClaimResponse[]> {
    const query = new URLSearchParams()
    if (params?.status) query.set('status', params.status)
    if (params?.anggaranId) query.set('anggaranId', params.anggaranId)
    if (params?.sekolahId) query.set('sekolahId', params.sekolahId)
    const suffix = query.toString() ? `?${query.toString()}` : ''
    return apiRequest<ClaimResponse[]>(`/api/claim${suffix}`, { method: 'GET' })
  },
  getById(id: string): Promise<ClaimResponse> {
    return apiRequest<ClaimResponse>(`/api/claim/${id}`, { method: 'GET' })
  },
  create(payload: CreateClaimRequest): Promise<ClaimResponse> {
    return apiRequest<ClaimResponse>('/api/claim', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  update(id: string, payload: UpdateClaimRequest): Promise<ClaimResponse> {
    return apiRequest<ClaimResponse>(`/api/claim/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    })
  },
  updateStatus(id: string, payload: UpdateClaimStatusRequest): Promise<ClaimResponse> {
    return apiRequest<ClaimResponse>(`/api/claim/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    })
  }
}

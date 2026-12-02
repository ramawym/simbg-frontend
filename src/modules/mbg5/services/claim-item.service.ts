import { apiRequest } from './http'
import type { ClaimItemResponse, CreateClaimItemRequest, UpdateClaimItemRequest } from '../types/claim-item'

export const ClaimItemService = {
  getAll(): Promise<ClaimItemResponse[]> {
    return apiRequest<ClaimItemResponse[]>('/api/claim-item', { method: 'GET' })
  },
  getByClaimId(claimId: string): Promise<ClaimItemResponse[]> {
    return apiRequest<ClaimItemResponse[]>(`/api/claim/${claimId}/item`, { method: 'GET' })
  },
  getById(id: string): Promise<ClaimItemResponse> {
    return apiRequest<ClaimItemResponse>(`/api/claim-item/${id}`, { method: 'GET' })
  },
  create(payload: CreateClaimItemRequest): Promise<ClaimItemResponse> {
    const url = payload.claimId ? `/api/claim/${payload.claimId}/item` : '/api/claim-item'
    return apiRequest<ClaimItemResponse>(url, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  update(id: string, payload: UpdateClaimItemRequest, claimId?: string): Promise<ClaimItemResponse> {
    const url = claimId ? `/api/claim/${claimId}/item/${id}` : `/api/claim-item/${id}`
    return apiRequest<ClaimItemResponse>(url, {
      method: 'PUT',
      body: JSON.stringify(payload)
    })
  },
  delete(id: string, claimId?: string): Promise<void> {
    const url = claimId ? `/api/claim/${claimId}/item/${id}` : `/api/claim-item/${id}`
    return apiRequest<void>(url, {
      method: 'DELETE'
    })
  }
}
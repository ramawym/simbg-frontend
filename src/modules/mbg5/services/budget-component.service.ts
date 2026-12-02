import { apiRequest } from './http'
import type { BudgetComponentResponse, CreateBudgetComponentRequest, UpdateBudgetComponentRequest } from '../types/budget-component'

export const BudgetComponentService = {
    getAll(anggaranId?: string): Promise<BudgetComponentResponse[]> {
        const query = anggaranId ? `?anggaranId=${encodeURIComponent(anggaranId)}` : ''
        return apiRequest<BudgetComponentResponse[]>(`/api/budget-component${query}`, { method: 'GET' })
    },
    getByAnggaranId(anggaranId: string): Promise<BudgetComponentResponse[]> {
        return apiRequest<BudgetComponentResponse[]>(`/api/anggaran/${anggaranId}/komponen`, { method: 'GET' })
    },
    getById(id: string): Promise<BudgetComponentResponse> {
        return apiRequest<BudgetComponentResponse>(`/api/budget-component/${id}`, { method: 'GET' })
    },
    create(payload: CreateBudgetComponentRequest): Promise<BudgetComponentResponse> {
        return apiRequest<BudgetComponentResponse>('/api/budget-component', {
            method: 'POST',
            body: JSON.stringify(payload)
        })
    },
    update(id: string, payload: UpdateBudgetComponentRequest): Promise<BudgetComponentResponse> {
        return apiRequest<BudgetComponentResponse>(`/api/budget-component/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload)
        })
    }
}
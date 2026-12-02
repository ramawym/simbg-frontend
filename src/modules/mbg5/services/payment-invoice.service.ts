import { apiRequest } from './http'
import type {
  CreateInvoicePaymentRequest,
  CreatePaymentInvoiceRequest,
  InvoicePaymentResponse,
  PaymentInvoiceResponse,
  StatistikResponse
} from '../types/payment-invoice'

export interface InvoiceFilterParams {
  status?: string
  periode?: string
}

export interface StatistikFilterParams {
  startDate?: string
  endDate?: string
}

export const PaymentInvoiceService = {
  getAll(params?: InvoiceFilterParams): Promise<PaymentInvoiceResponse[]> {
    const query = new URLSearchParams()
    if (params?.status) query.set('status', params.status)
    if (params?.periode) query.set('periode', params.periode)
    const suffix = query.toString() ? `?${query.toString()}` : ''
    return apiRequest<PaymentInvoiceResponse[]>(`/api/invoice${suffix}`, { method: 'GET' })
  },
  getById(id: string): Promise<PaymentInvoiceResponse> {
    return apiRequest<PaymentInvoiceResponse>(`/api/invoice/${id}`, { method: 'GET' })
  },
  create(payload: CreatePaymentInvoiceRequest): Promise<PaymentInvoiceResponse> {
    return apiRequest<PaymentInvoiceResponse>('/api/invoice', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  getPayments(invoiceNumber: string): Promise<InvoicePaymentResponse[]> {
    return apiRequest<InvoicePaymentResponse[]>(`/api/invoice/${invoiceNumber}/payments`, { method: 'GET' })
  },
  recordPayment(invoiceNumber: string, payload: CreateInvoicePaymentRequest): Promise<InvoicePaymentResponse> {
    return apiRequest<InvoicePaymentResponse>(`/api/invoice/${invoiceNumber}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  getStatistik(params?: StatistikFilterParams): Promise<StatistikResponse> {
    const query = new URLSearchParams()
    if (params?.startDate) query.set('startDate', params.startDate)
    if (params?.endDate) query.set('endDate', params.endDate)
    const suffix = query.toString() ? `?${query.toString()}` : ''
    return apiRequest<StatistikResponse>(`/api/invoice/statistik${suffix}`, { method: 'GET' })
  }
}

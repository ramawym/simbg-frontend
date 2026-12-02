import type { ClaimItemResponse } from './claim'

export interface InvoicePaymentResponse {
  id: string;
  invoiceNumber: string;
  nominal: number;
  paymentDate: string;
  referenceNumber: string;
  paymentMethod?: string | null;
  recordedBy: string;
  createdAt?: string;
}

export interface CreateInvoicePaymentRequest {
  nominal: number;
  paymentDate: string;
  referenceNumber: string;
  paymentMethod?: string;
}

export interface PaymentInvoiceResponse {
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  totalAmount: number;
  totalPaid?: number;
  remainingAmount?: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  claimId?: string;
  claimDate?: string;
  claimItems?: ClaimItemResponse[];
  claimIds?: string[];
  payments?: InvoicePaymentResponse[];
}

export interface CreatePaymentInvoiceRequest {
  invoiceDate: string;
  dueDate: string;
  claimId?: string;
  claimIds?: string[];
}

export interface StatistikItem {
  status: string;
  jumlah: number;
  totalNominal: number;
}

export interface StatistikResponse {
  claimStatistics: StatistikItem[];
  invoiceStatistics: StatistikItem[];
}

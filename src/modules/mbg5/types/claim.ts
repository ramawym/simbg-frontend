export interface ClaimItemResponse {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  claimId: string;
  budgetComponentId: string;
  componentName?: string;
  rateBasis?: string;
  maxRate?: number;
}

export interface ClaimResponse {
  id: string;
  claimDate: string;
  totalClaim: number;
  status: string | number;
  statusCode?: number;
  submittedAt?: string | null;
  approvedAt?: string | null;
  approvedBy?: string | null;
  createdBy?: string | null;
  createdByName?: string | null;
  rejectedReason?: string | null;
  rejectionCount?: number;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  anggaranId?: string;
  sekolahId?: string;
  pesananId?: string | null;
  invoiceNumber?: string | null;
  claimItems?: ClaimItemResponse[];
  itemCount?: number;
}

export interface CreateClaimItemPayload {
  budgetComponentId: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateClaimRequest {
  anggaranId: string;
  claimDate: string;
  description?: string;
  pesananId?: string;
  items: CreateClaimItemPayload[];
}

export interface UpdateClaimRequest {
  claimDate: string;
  description?: string;
}

export interface UpdateClaimStatusRequest {
  status: string | number;
  rejectedReason?: string;
}

export interface CreateClaimItemRequest {
  claimId?: string;
  budgetComponentId: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface UpdateClaimItemRequest {
  budgetComponentId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

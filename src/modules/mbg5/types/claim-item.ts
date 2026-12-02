export type { ClaimItemResponse } from './claim'

export interface CreateClaimItemRequest {
  description: string;
  quantity: number;
  unitPrice: number;
  claimId: string;
  budgetComponentId: string;
}

export interface UpdateClaimItemRequest {
  description: string;
  quantity: number;
  unitPrice: number;
  budgetComponentId?: string;
}

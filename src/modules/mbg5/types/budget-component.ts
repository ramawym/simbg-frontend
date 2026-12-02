export interface BahanBakuOption {
    id: string;
    nama: string;
    kategori?: string;
    satuan: string;
    hargaPerSatuan?: number;
    status: string;
    dapurId?: string;
    updatedAt?: string;
}

export interface BudgetComponentResponse {
    id: string;
    bahanBakuId?: string;
    componentName: string;
    satuan?: string;
    allocatedAmount: number;
    maxRate: number;
    rateBasis: string;
    description?: string;
    createdAt: string;
    updatedAt: string;
    anggaranId: string;
    usedAmount?: number;
    remainingAmount?: number;
}

export interface CreateBudgetComponentRequest {
    bahanBakuId?: string;
    componentName: string;
    allocatedAmount: number;
    maxRate: number;
    rateBasis: string;
    description?: string;
    anggaranId: string;
}

export interface UpdateBudgetComponentRequest {
    bahanBakuId?: string;
    componentName: string;
    allocatedAmount: number;
    maxRate: number;
    rateBasis: string;
    description?: string;
}

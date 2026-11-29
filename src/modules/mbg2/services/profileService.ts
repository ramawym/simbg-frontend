import api from "./api";
import type { ApiResponse } from "./api";

export interface OperatorResponse {
    id: string
    nama: string
}

export const profileService = {
    async getOperatorList(): Promise<OperatorResponse[]> {
        const response = await api.get<ApiResponse<OperatorResponse[]>>('/sekolah/opsi-operator')

        return response.data.data
    }
}


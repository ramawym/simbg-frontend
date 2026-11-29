import api from "./api";
import type { ApiResponse } from "./api";

export interface Pengiriman {
    id: string
    sekolahId: string
    status: string
    tanggalDistribusi: Date
    waktuDiterima: Date
    dapurId: string
    namaDapur: string
    menuSiklusId: string
}

export interface MenuSiklus {
    menuSiklusId: string
    namaMenu: string
}

export const externalService = {
    async getPengirimanTersedia(sekolahId: string): Promise<Pengiriman[]> {
        const response = await api.get<ApiResponse<Pengiriman[]>>('/insiden/pengiriman-tersedia', {
            params: {
                sekolahId: sekolahId
            }
        })

        return response.data.data
    },

    async getActiveMenu(menuId: string): Promise<Pengiriman[]> {
        const response = await api.get<ApiResponse<Pengiriman[]>>('/insiden/active-menu', {
            params: {
                menuId: menuId
            }
        })

        return response.data.data
    },
}
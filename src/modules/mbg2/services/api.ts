import axios from 'axios'
import { getActiveToken } from '../utils/auth';
import router from '../../../app/router';

export interface ApiResponse<T> {
    code: string
    message: string
    timestamp: string
    data: T
}

const api = axios.create({
    baseURL: import.meta.env.MODE === 'vercel' ? '/backend/mbg2/api' : import.meta.env.VITE_MBG2_API_URL,
    headers: {
        'Content-Type': 'application/json'
    },
})

// Intercept request to add authorization token
api.interceptors.request.use((config) => {
  const token = getActiveToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
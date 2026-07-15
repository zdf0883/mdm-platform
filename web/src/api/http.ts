import axios, { AxiosInstance, AxiosError } from 'axios';
import { message } from 'antd';

// API base: '' in dev (vite proxy), or VITE_API_BASE in production build.
const baseURL = (import.meta.env.VITE_API_BASE as string) || '';

export const http: AxiosInstance = axios.create({
  baseURL,
  timeout: 30000,
});

// Attach JWT from localStorage.
http.interceptors.request.use((config) => {
  const token = localStorage.getItem('mdm_token');
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Unwrap the { code, message, data } envelope and handle errors.
http.interceptors.response.use(
  (response) => {
    // CSV/blob responses pass through untouched.
    if (response.config.responseType === 'blob') return response;
    const body = response.data;
    if (body && typeof body === 'object' && 'code' in body) {
      if (body.code !== 0) {
        message.error(body.message || 'Request failed');
        return Promise.reject(new Error(body.message));
      }
      return { ...response, data: body.data };
    }
    return response;
  },
  (error: AxiosError<{ message?: string }>) => {
    const status = error.response?.status;
    const msg = error.response?.data?.message || error.message;
    if (status === 401) {
      message.error('Session expired, please log in again');
      localStorage.removeItem('mdm_token');
      localStorage.removeItem('mdm_user');
      if (location.pathname !== '/login') location.href = '/login';
    } else {
      message.error(msg || 'Network error');
    }
    return Promise.reject(error);
  },
);

// Convenience typed GET/POST helpers.
export async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const res = await http.get<T>(url, { params });
  return res.data as T;
}
export async function post<T>(url: string, data?: unknown): Promise<T> {
  const res = await http.post<T>(url, data);
  return res.data as T;
}
export async function put<T>(url: string, data?: unknown): Promise<T> {
  const res = await http.put<T>(url, data);
  return res.data as T;
}
export async function patch<T>(url: string, data?: unknown): Promise<T> {
  const res = await http.patch<T>(url, data);
  return res.data as T;
}
export async function del<T>(url: string): Promise<T> {
  const res = await http.delete<T>(url);
  return res.data as T;
}

// Download a file (CSV export) with auth header.
export async function download(url: string, params: Record<string, unknown>, filename: string): Promise<void> {
  const res = await http.get(url, { params, responseType: 'blob' });
  const blob = new Blob([res.data]);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
